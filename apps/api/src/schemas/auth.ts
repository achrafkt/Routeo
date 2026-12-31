import { z } from 'zod';

z.config(z.locales.fr());

const name = z.string().trim().min(2).max(120);
const phone = z.string().trim().min(6).max(30);
const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

const organization = z.object({
  name,
  phone: phone.optional(),
  address: z.string().trim().max(250).optional(),
  // Identifiant Commun de l'Entreprise (Maroc) : 15 chiffres
  ice: z
    .string()
    .trim()
    .regex(/^\d{15}$/, "L'ICE doit contenir 15 chiffres")
    .optional(),
});

const user = z.object({
  fullName: name,
  email,
  password: z.string().min(8).max(128),
  phone: phone.optional(),
});

export const registerSchema = z.discriminatedUnion('accountType', [
  z.object({ accountType: z.literal('AGENCY'), organization, user }),
  z.object({
    accountType: z.literal('CARRIER'),
    organization: organization.extend({
      tourismLicenseNumber: z.string().trim().min(1).max(60).optional(),
    }),
    user,
  }),
]);

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(128),
});
