import express from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { requireAuth, requireRole } from '../src/middlewares/auth.js';
import { errorHandler } from '../src/middlewares/errors.js';

const password = 'MotDePasse-123';

const agency = {
  accountType: 'AGENCY',
  organization: { name: 'Agence Test', ice: '111111111111111' },
  user: { fullName: 'Amina Test', email: 'amina@test.ma', password },
};

const carrier = {
  accountType: 'CARRIER',
  organization: { name: 'Transport Test', tourismLicenseNumber: 'LIC-1', isVerified: true },
  user: { fullName: 'Karim Test', email: 'karim@test.ma', password },
};

function sessionCookie(response: request.Response): string {
  const cookie = response.get('Set-Cookie')?.find((c) => c.startsWith('routeo_token='));
  if (!cookie) throw new Error('Cookie de session absent');
  return cookie;
}

async function emptyDatabase() {
  await prisma.$transaction([
    prisma.missionEvent.deleteMany(),
    prisma.mission.deleteMany(),
    prisma.vehicle.deleteMany(),
    prisma.driver.deleteMany(),
    prisma.user.deleteMany(),
    prisma.agency.deleteMany(),
    prisma.carrier.deleteMany(),
  ]);
}

beforeEach(emptyDatabase);
afterAll(async () => {
  await emptyDatabase();
  await prisma.$disconnect();
});

describe('POST /auth/register', () => {
  it('crée une agence, son utilisateur et la session', async () => {
    const res = await request(app).post('/auth/register').send(agency).expect(201);

    expect(res.body.user).toMatchObject({
      email: 'amina@test.ma',
      role: 'AGENCY',
      agency: { name: 'Agence Test', ice: '111111111111111' },
    });
    expect(res.body.user).not.toHaveProperty('passwordHash');
    const cookie = sessionCookie(res);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');

    const stored = await prisma.user.findUniqueOrThrow({ where: { email: 'amina@test.ma' } });
    expect(stored.passwordHash).toMatch(/^\$argon2id\$/);
  });

  it("crée un transporteur non vérifié, même si le client demande l'inverse", async () => {
    const res = await request(app).post('/auth/register').send(carrier).expect(201);

    expect(res.body.user).toMatchObject({ role: 'CARRIER', carrier: { isVerified: false } });
  });

  it('refuse un e-mail déjà utilisé sans laisser d’agence orpheline', async () => {
    await request(app).post('/auth/register').send(agency).expect(201);

    const res = await request(app)
      .post('/auth/register')
      .send({
        ...agency,
        organization: { name: 'Autre Agence' },
        user: { ...agency.user, email: 'AMINA@test.ma' },
      })
      .expect(409);

    expect(res.body.error.code).toBe('EMAIL_TAKEN');
    expect(await prisma.agency.count()).toBe(1);
  });

  it('refuse un ICE déjà enregistré', async () => {
    await request(app).post('/auth/register').send(agency).expect(201);

    const res = await request(app)
      .post('/auth/register')
      .send({ ...agency, user: { ...agency.user, email: 'autre@test.ma' } })
      .expect(409);

    expect(res.body.error.code).toBe('ICE_TAKEN');
  });

  it.each([
    ['rôle administrateur', { ...agency, accountType: 'ADMIN' }],
    ['mot de passe court', { ...agency, user: { ...agency.user, password: 'court' } }],
    ['e-mail invalide', { ...agency, user: { ...agency.user, email: 'pas-un-email' } }],
    ['corps vide', {}],
  ])('rejette : %s', async (_cas, body) => {
    const res = await request(app).post('/auth/register').send(body).expect(400);

    expect(res.body).toEqual({
      error: { code: 'VALIDATION_ERROR', message: expect.any(String) },
    });
    expect(await prisma.user.count()).toBe(0);
  });

  it('rejette un JSON mal formé', async () => {
    const res = await request(app)
      .post('/auth/register')
      .set('Content-Type', 'application/json')
      .send('{')
      .expect(400);

    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

describe('POST /auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/auth/register').send(agency).expect(201);
  });

  it('ouvre une session avec les bons identifiants', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: ' Amina@Test.ma ', password })
      .expect(200);

    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(sessionCookie(res)).toContain('HttpOnly');
  });

  it.each([
    ['mot de passe faux', { email: 'amina@test.ma', password: 'mauvais-mot-de-passe' }],
    ['e-mail inconnu', { email: 'inconnu@test.ma', password }],
  ])('répond la même erreur : %s', async (_cas, body) => {
    const res = await request(app).post('/auth/login').send(body).expect(401);

    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(res.get('Set-Cookie')).toBeUndefined();
  });
});

describe('GET /auth/me et POST /auth/logout', () => {
  it('retourne l’utilisateur connecté, puis plus après déconnexion', async () => {
    const agent = request.agent(app);
    await agent.post('/auth/register').send(agency).expect(201);

    const me = await agent.get('/auth/me').expect(200);
    expect(me.body.user.email).toBe('amina@test.ma');
    expect(me.body.user).not.toHaveProperty('passwordHash');

    await agent.post('/auth/logout').expect(204);
    await agent.get('/auth/me').expect(401);
  });

  it.each([
    ['sans cookie', ''],
    ['jeton falsifié', 'routeo_token=abc.def.ghi'],
  ])('refuse : %s', async (_cas, cookie) => {
    const res = await request(app).get('/auth/me').set('Cookie', cookie).expect(401);

    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });
});

describe('requireRole', () => {
  const protectedApp = express();
  protectedApp.use(cookieParser());
  protectedApp.get('/agences', requireAuth, requireRole('AGENCY'), (_req, res) => {
    res.sendStatus(204);
  });
  protectedApp.use(errorHandler);

  it.each([
    [agency, 204],
    [carrier, 403],
  ])('filtre selon le rôle ($accountType)', async (account, status) => {
    const registered = await request(app).post('/auth/register').send(account).expect(201);

    await request(protectedApp)
      .get('/agences')
      .set('Cookie', sessionCookie(registered))
      .expect(status);
  });
});

describe('CORS', () => {
  it('n’autorise que l’origine du web', async () => {
    const res = await request(app).get('/health').set('Origin', 'http://pirate.example');

    expect(res.get('Access-Control-Allow-Origin')).toBe('http://localhost:3000');
    expect(res.get('Access-Control-Allow-Credentials')).toBe('true');
  });
});
