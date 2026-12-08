-- Schéma minimal TALAI. Appliqué automatiquement au démarrage (idempotent).
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  password_hash text NOT NULL,
  account_type text NOT NULL DEFAULT 'particulier', -- 'particulier' | 'entreprise'
  company_name text,
  first_name text NOT NULL,
  last_name text NOT NULL,
  phone text NOT NULL,
  -- 'proprietaire' et/ou 'locataire'. Vide = rôle pas encore choisi.
  roles text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower ON users (lower(email));

-- Preuve du consentement (Loi 25) : quelle version des conditions, et quand.
ALTER TABLE users ADD COLUMN IF NOT EXISTS terms_version text NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz NOT NULL DEFAULT now();
-- Nouvelles par courriel : facultatif, refusé par défaut.
ALTER TABLE users ADD COLUMN IF NOT EXISTS newsletter boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS newsletter_updated_at timestamptz;
