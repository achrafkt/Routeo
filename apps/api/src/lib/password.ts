import { hash, verify } from 'argon2';

export const hashPassword = (password: string): Promise<string> => hash(password);

// Sert à vérifier un mot de passe même si l'e-mail est inconnu, pour que le temps de réponse
// ne révèle pas quels comptes existent.
const dummyHash = hash('mot-de-passe-factice');

export async function verifyPassword(
  passwordHash: string | undefined,
  password: string,
): Promise<boolean> {
  const matches = await verify(passwordHash ?? (await dummyHash), password);
  return passwordHash !== undefined && matches;
}
