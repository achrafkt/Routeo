import type { Prisma } from '@prisma/client';
import { Router } from 'express';
import { ApiError } from '../lib/errors.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { prisma } from '../lib/prisma.js';
import { endSession, startSession } from '../lib/session.js';
import { requireAuth } from '../middlewares/auth.js';
import { loginSchema, registerSchema } from '../schemas/auth.js';

// Seuls ces champs sortent de l'API : jamais passwordHash.
const publicUser = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  role: true,
  agency: { select: { id: true, name: true, ice: true } },
  carrier: { select: { id: true, name: true, ice: true, isVerified: true } },
  driver: { select: { id: true, carrierId: true } },
} satisfies Prisma.UserSelect;

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  const input = registerSchema.parse(req.body);
  const { password, ...account } = input.user;
  const passwordHash = await hashPassword(password);

  const user = await prisma.$transaction(async (tx) => {
    const link =
      input.accountType === 'AGENCY'
        ? { agencyId: (await tx.agency.create({ data: input.organization })).id }
        : { carrierId: (await tx.carrier.create({ data: input.organization })).id };

    return tx.user.create({
      data: { ...account, ...link, passwordHash, role: input.accountType },
      select: publicUser,
    });
  });

  startSession(res, user.id);
  res.status(201).json({ user });
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const found = await prisma.user.findUnique({
    where: { email },
    select: { ...publicUser, passwordHash: true },
  });

  const valid = await verifyPassword(found?.passwordHash, password);
  if (!found || !valid) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'E-mail ou mot de passe incorrect');
  }

  const { passwordHash: _passwordHash, ...user } = found;
  startSession(res, user.id);
  res.json({ user });
});

authRouter.post('/logout', (_req, res) => {
  endSession(res);
  res.status(204).end();
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: publicUser });
  res.json({ user });
});
