// Données de test. Relancer le seed ne duplique rien et ne modifie pas les données existantes.
import { PrismaClient, type MissionStatus } from '@prisma/client';
import { hash } from 'argon2';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Le seed crée des comptes à mot de passe public : interdit en production.');
}

const prisma = new PrismaClient();

const inDays = (days: number, hour = 9) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hour, 0, 0, 0);
  return date;
};

async function upsertUser(
  email: string,
  password: string,
  data: {
    fullName: string;
    role: 'ADMIN' | 'AGENCY' | 'CARRIER' | 'DRIVER';
    agencyId?: string;
    carrierId?: string;
  },
) {
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, passwordHash: await hash(password), ...data },
  });
}

async function main() {
  await upsertUser('admin@routeo.test', 'Admin-Routeo-2026', {
    fullName: 'Admin Routeo',
    role: 'ADMIN',
  });

  const agency = await prisma.agency.upsert({
    where: { ice: '000000000000001' },
    update: {},
    create: { name: 'Atlas Voyages (test)', ice: '000000000000001', address: 'Guéliz, Marrakech' },
  });
  const agencyUser = await upsertUser('agence@routeo.test', 'Agence-Routeo-2026', {
    fullName: 'Responsable Agence',
    role: 'AGENCY',
    agencyId: agency.id,
  });

  const carrier = await prisma.carrier.upsert({
    where: { ice: '000000000000002' },
    update: {},
    create: {
      name: 'Transport Palmeraie (test)',
      ice: '000000000000002',
      tourismLicenseNumber: 'TEST-0001',
      isVerified: true,
    },
  });
  const carrierUser = await upsertUser('transporteur@routeo.test', 'Transport-Routeo-2026', {
    fullName: 'Responsable Transport',
    role: 'CARRIER',
    carrierId: carrier.id,
  });
  const driverUser = await upsertUser('chauffeur@routeo.test', 'Chauffeur-Routeo-2026', {
    fullName: 'Chauffeur Un',
    role: 'DRIVER',
  });

  const documents = {
    insuranceExpiresAt: inDays(365),
    inspectionExpiresAt: inDays(180),
    permitExpiresAt: inDays(365),
  };
  const van = await prisma.vehicle.upsert({
    where: { plateNumber: 'TEST-A-1' },
    update: {},
    create: {
      carrierId: carrier.id,
      plateNumber: 'TEST-A-1',
      brand: 'Mercedes',
      model: 'Vito',
      type: 'VAN',
      capacity: 7,
      ...documents,
    },
  });
  await prisma.vehicle.upsert({
    where: { plateNumber: 'TEST-A-2' },
    update: {},
    create: {
      carrierId: carrier.id,
      plateNumber: 'TEST-A-2',
      brand: 'Mercedes',
      model: 'Sprinter',
      type: 'MINIBUS',
      capacity: 17,
      ...documents,
    },
  });

  const driver = await prisma.driver.upsert({
    where: { id: 'seed-driver-1' },
    update: {},
    create: {
      id: 'seed-driver-1',
      carrierId: carrier.id,
      userId: driverUser.id,
      fullName: 'Chauffeur Un',
      phone: '+212600000001',
    },
  });
  await prisma.driver.upsert({
    where: { id: 'seed-driver-2' },
    update: {},
    create: {
      id: 'seed-driver-2',
      carrierId: carrier.id,
      fullName: 'Chauffeur Deux',
      phone: '+212600000002',
    },
  });

  // Qui provoque chaque changement de statut
  const actors: Record<MissionStatus, string> = {
    DRAFT: agencyUser.id,
    PUBLISHED: agencyUser.id,
    ACCEPTED: carrierUser.id,
    ASSIGNED: carrierUser.id,
    IN_PROGRESS: driverUser.id,
    DONE: driverUser.id,
    CANCELLED: agencyUser.id,
  };
  const events = (...statuses: MissionStatus[]) => ({
    create: statuses.map((status, index) => ({
      status,
      actorId: actors[status],
      // Horodatages distincts pour conserver l'ordre de l'historique
      createdAt: new Date(Date.now() - (statuses.length - index) * 60_000),
    })),
  });
  const owner = { agencyId: agency.id, createdById: agencyUser.id };
  const assigned = { carrierId: carrier.id, vehicleId: van.id, driverId: driver.id };

  await prisma.mission.upsert({
    where: { id: 'seed-mission-published' },
    update: {},
    create: {
      id: 'seed-mission-published',
      ...owner,
      type: 'TRANSFER',
      status: 'PUBLISHED',
      pickupLocation: 'Aéroport Marrakech-Ménara',
      dropoffLocation: 'Hivernage, Marrakech',
      scheduledAt: inDays(7, 14),
      passengerCount: 4,
      flightNumber: 'AT400',
      price: '200.00',
      events: events('DRAFT', 'PUBLISHED'),
    },
  });
  await prisma.mission.upsert({
    where: { id: 'seed-mission-assigned' },
    update: {},
    create: {
      id: 'seed-mission-assigned',
      ...owner,
      ...assigned,
      type: 'EXCURSION',
      status: 'ASSIGNED',
      pickupLocation: 'Médina, Marrakech',
      dropoffLocation: "Vallée de l'Ourika",
      scheduledAt: inDays(3, 8),
      endAt: inDays(3, 17),
      passengerCount: 6,
      price: '900.00',
      notes: 'Arrêt déjeuner prévu',
      events: events('DRAFT', 'PUBLISHED', 'ACCEPTED', 'ASSIGNED'),
    },
  });
  await prisma.mission.upsert({
    where: { id: 'seed-mission-done' },
    update: {},
    create: {
      id: 'seed-mission-done',
      ...owner,
      ...assigned,
      type: 'TRANSFER',
      status: 'DONE',
      pickupLocation: 'Palmeraie, Marrakech',
      dropoffLocation: 'Aéroport Marrakech-Ménara',
      scheduledAt: inDays(-2, 6),
      passengerCount: 2,
      price: '25.00',
      currency: 'EUR',
      events: events('DRAFT', 'PUBLISHED', 'ACCEPTED', 'ASSIGNED', 'IN_PROGRESS', 'DONE'),
    },
  });

  console.log('Seed terminé.');
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
