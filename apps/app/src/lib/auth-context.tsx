import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Me, RoleChoice } from "@talai/shared";
import * as api from "./api-client";

interface AuthState {
  isLoading: boolean;
  user: Me | null;
  login: (email: string, password: string) => Promise<void>;
  register: (params: api.RegisterParams) => Promise<void>;
  chooseRole: (choice: RoleChoice) => Promise<void>;
  setNewsletter: (value: boolean) => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<Me | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setUser((await api.hasTokens()) ? await api.me.get() : null);
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const value: AuthState = {
    isLoading,
    user,
    async login(email, password) {
      setUser(await api.login(email, password));
    },
    async register(params) {
      setUser(await api.register(params));
    },
    async chooseRole(choice) {
      setUser(await api.me.setRole(choice));
    },
    async setNewsletter(value) {
      setUser(await api.me.setNewsletter(value));
    },
    async deleteAccount(password) {
      await api.me.deleteAccount(password);
      setUser(null);
    },
    async logout() {
      await api.clearTokens();
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans AuthProvider");
  return ctx;
}

/** Où envoyer l'utilisateur selon son état : connexion, choix du rôle, ou accueil. */
export function homeRouteFor(user: Me | null) {
  if (!user) return "/connexion" as const;
  if (user.roles.length === 0) return "/choix-du-role" as const;
  return "/accueil" as const;
}
