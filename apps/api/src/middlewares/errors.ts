import { Prisma } from '@prisma/client';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { ApiError } from '../lib/errors.js';

export const notFound: RequestHandler = () => {
  throw new ApiError(404, 'NOT_FOUND', 'Ressource introuvable');
};

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (error instanceof ZodError) {
    const message = error.issues
      .map((issue) => `${issue.path.join('.') || 'corps'} : ${issue.message}`)
      .join(' ; ');
    return new ApiError(400, 'VALIDATION_ERROR', message);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    const target = String(error.meta?.target);
    if (target.includes('email')) {
      return new ApiError(409, 'EMAIL_TAKEN', 'Cette adresse e-mail est déjà utilisée');
    }
    if (target.includes('ice')) {
      return new ApiError(409, 'ICE_TAKEN', 'Cet ICE est déjà enregistré');
    }
    return new ApiError(409, 'CONFLICT', 'Cette valeur existe déjà');
  }

  // Erreurs de lecture du corps levées par express.json()
  const type = (error as { type?: unknown } | null)?.type;
  if (type === 'entity.parse.failed') return new ApiError(400, 'INVALID_JSON', 'JSON invalide');
  if (type === 'entity.too.large') {
    return new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Requête trop volumineuse');
  }

  console.error(error);
  return new ApiError(500, 'INTERNAL_ERROR', 'Erreur interne du serveur');
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const { status, code, message } = toApiError(error);
  res.status(status).json({ error: { code, message } });
};
