import type { Role } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      /** Défini par requireAuth. */
      user?: {
        id: string;
        role: Role;
        agencyId: string | null;
        carrierId: string | null;
      };
    }
  }
}
