import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Pool } from "pg";
import type { AccountType, Role } from "@talai/shared";
import type { User, UserStore } from "./types";

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  account_type: string;
  company_name: string | null;
  first_name: string;
  last_name: string;
  phone: string;
  roles: string[];
}

function toUser(r: UserRow): User {
  return {
    id: r.id,
    email: r.email,
    passwordHash: r.password_hash,
    accountType: r.account_type as AccountType,
    companyName: r.company_name,
    firstName: r.first_name,
    lastName: r.last_name,
    phone: r.phone,
    roles: r.roles as Role[],
  };
}

export async function createPostgresStore(connectionString: string): Promise<UserStore> {
  const pool = new Pool({ connectionString });
  await pool.query(readFileSync(join(__dirname, "schema.sql"), "utf8"));

  const one = async (sql: string, params: unknown[]) => {
    const { rows } = await pool.query<UserRow>(sql, params);
    return rows[0] ? toUser(rows[0]) : null;
  };

  return {
    findById: (id) => one("SELECT * FROM users WHERE id = $1", [id]),
    findByEmail: (email) => one("SELECT * FROM users WHERE lower(email) = lower($1)", [email]),
    create: (u) =>
      one(
        `INSERT INTO users (email, password_hash, account_type, company_name, first_name, last_name, phone)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT DO NOTHING RETURNING *`,
        [u.email, u.passwordHash, u.accountType, u.companyName, u.firstName, u.lastName, u.phone],
      ),
    setRoles: (userId, roles) => one("UPDATE users SET roles = $2 WHERE id = $1 RETURNING *", [userId, roles]),
  };
}
