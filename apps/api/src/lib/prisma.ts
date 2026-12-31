import { PrismaClient } from '@prisma/client';

// Instance unique : chaque PrismaClient ouvre son propre pool de connexions.
export const prisma = new PrismaClient();
