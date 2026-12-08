import type { AccountType, Consents, Role } from "@talai/shared";

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  accountType: AccountType;
  companyName: string | null;
  firstName: string;
  lastName: string;
  phone: string;
  roles: Role[];
  consents: Consents;
}

export type NewUser = Omit<User, "id" | "roles">;

/**
 * Accès aux utilisateurs. Deux implémentations : Postgres (DATABASE_URL
 * défini) et mémoire (développement local et tests).
 */
export interface UserStore {
  findById(id: string): Promise<User | null>;
  /** Le courriel est comparé sans tenir compte des majuscules. */
  findByEmail(email: string): Promise<User | null>;
  /** Retourne null si le courriel est déjà utilisé. */
  create(user: NewUser): Promise<User | null>;
  setRoles(userId: string, roles: Role[]): Promise<User | null>;
  /** Accepte ou retire le consentement aux nouvelles par courriel. */
  setNewsletter(userId: string, value: boolean): Promise<User | null>;
  /** Supprime le compte et tout ce qui y est rattaché (droit à l'effacement). */
  delete(userId: string): Promise<boolean>;
}
