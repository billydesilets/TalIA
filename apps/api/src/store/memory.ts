import { randomUUID } from "node:crypto";
import type { User, UserStore } from "./types";

export function createMemoryStore(): UserStore {
  const users = new Map<string, User>();
  const byEmail = (email: string) => [...users.values()].find((u) => u.email.toLowerCase() === email.toLowerCase());

  return {
    async findById(id) {
      return users.get(id) ?? null;
    },
    async findByEmail(email) {
      return byEmail(email) ?? null;
    },
    async create(data) {
      if (byEmail(data.email)) return null;
      const user: User = { ...data, id: randomUUID(), roles: [] };
      users.set(user.id, user);
      return user;
    },
    async setRoles(userId, roles) {
      const user = users.get(userId);
      if (!user) return null;
      user.roles = roles;
      return user;
    },
    async setNewsletter(userId, value) {
      const user = users.get(userId);
      if (!user) return null;
      user.consents = { ...user.consents, newsletter: value, newsletterUpdatedAt: new Date().toISOString() };
      return user;
    },
    async delete(userId) {
      return users.delete(userId);
    },
  };
}
