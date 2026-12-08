/** Les deux rôles de base. « Les deux » = un compte qui a les deux rôles. */
export const ROLES = ["proprietaire", "locataire"] as const;
export type Role = (typeof ROLES)[number];

/** Les 3 choix offerts à l'écran après la création du compte. */
export const ROLE_CHOICES = ["proprietaire", "locataire", "les_deux"] as const;
export type RoleChoice = (typeof ROLE_CHOICES)[number];

export function rolesFromChoice(choice: RoleChoice): Role[] {
  return choice === "les_deux" ? ["proprietaire", "locataire"] : [choice];
}

export const ACCOUNT_TYPES = ["particulier", "entreprise"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export interface Me {
  id: string;
  email: string;
  accountType: AccountType;
  /** Rempli seulement pour un compte entreprise. */
  companyName: string | null;
  firstName: string;
  lastName: string;
  phone: string;
  /** Vide tant que l'utilisateur n'a pas choisi son rôle. */
  roles: Role[];
  consents: Consents;
}

/** Nom à afficher : l'entreprise si c'en est une, sinon le prénom. */
export function greetingName(me: Pick<Me, "accountType" | "companyName" | "firstName">): string {
  return me.accountType === "entreprise" && me.companyName ? me.companyName : me.firstName;
}

/**
 * Version des textes juridiques (conditions d'utilisation et politique de
 * confidentialité). À changer chaque fois qu'un de ces textes change de façon
 * importante : les utilisateurs devront alors les accepter de nouveau.
 */
export const LEGAL_VERSION = "2026-12-08";

/** Ce que l'utilisateur a accepté ou refusé, et quand (preuve du consentement). */
export interface Consents {
  /** Version des conditions acceptées à la création du compte. */
  termsVersion: string;
  termsAcceptedAt: string;
  /** Nouvelles et conseils par courriel. Facultatif, refusé par défaut. */
  newsletter: boolean;
  newsletterUpdatedAt: string | null;
}
