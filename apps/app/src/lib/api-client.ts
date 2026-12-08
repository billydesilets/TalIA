import type { AccountType, Me, RoleChoice } from "@talai/shared";
import { deleteToken, getToken, setToken } from "./token-storage";

const ACCESS_TOKEN_KEY = "talai.accessToken";
const REFRESH_TOKEN_KEY = "talai.refreshToken";

// Expo injecte les variables EXPO_PUBLIC_* à la compilation.
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function rawFetch(path: string, init: RequestInit = {}, accessToken?: string | null) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> | undefined),
  };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return fetch(`${API_BASE_URL}${path}`, { ...init, headers });
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = await getToken(REFRESH_TOKEN_KEY);
  if (!refreshToken) return null;
  const res = await rawFetch("/auth/refresh", { method: "POST", body: JSON.stringify({ refreshToken }) });
  if (!res.ok) return null;
  const data = (await res.json()) as { accessToken: string };
  await setToken(ACCESS_TOKEN_KEY, data.accessToken);
  return data.accessToken;
}

/** Ajoute le jeton d'accès, et réessaie une fois après rafraîchissement sur un 401. */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  let accessToken = await getToken(ACCESS_TOKEN_KEY);
  let res = await rawFetch(path, init, accessToken);
  if (res.status === 401) {
    accessToken = await refreshAccessToken();
    if (accessToken) res = await rawFetch(path, init, accessToken);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body?.error?.toString?.() ?? "Une erreur est survenue.");
  return body as T;
}

async function saveTokens(accessToken: string, refreshToken: string) {
  await setToken(ACCESS_TOKEN_KEY, accessToken);
  await setToken(REFRESH_TOKEN_KEY, refreshToken);
}

interface AuthResponse {
  user: Me;
  accessToken: string;
  refreshToken: string;
}

export async function login(email: string, password: string): Promise<Me> {
  const data = await apiFetch<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
  await saveTokens(data.accessToken, data.refreshToken);
  return data.user;
}

export interface RegisterParams {
  accountType: AccountType;
  companyName?: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  password: string;
  /** Version des conditions affichées et acceptées (LEGAL_VERSION). */
  acceptedTermsVersion: string;
  /** Nouvelles par courriel : seulement si la personne a coché la case. */
  newsletter: boolean;
}

export async function register(params: RegisterParams): Promise<Me> {
  const data = await apiFetch<AuthResponse>("/auth/register", { method: "POST", body: JSON.stringify(params) });
  await saveTokens(data.accessToken, data.refreshToken);
  return data.user;
}

export async function clearTokens() {
  await deleteToken(ACCESS_TOKEN_KEY);
  await deleteToken(REFRESH_TOKEN_KEY);
}

export async function hasTokens() {
  return (await getToken(ACCESS_TOKEN_KEY)) !== null;
}

export const me = {
  get: () => apiFetch<Me>("/me"),
  setRole: (choice: RoleChoice) => apiFetch<Me>("/me/role", { method: "PUT", body: JSON.stringify({ choice }) }),
  setNewsletter: (newsletter: boolean) =>
    apiFetch<Me>("/me/consentements", { method: "PUT", body: JSON.stringify({ newsletter }) }),
  /** Toutes les données du compte, en JSON (droit à la portabilité). */
  exportData: () => apiFetch<unknown>("/me/export"),
  /** Supprime le compte. L'API répond 204 sans contenu. */
  deleteAccount: async (password: string) => {
    let accessToken = await getToken(ACCESS_TOKEN_KEY);
    let res = await rawFetch("/me", { method: "DELETE", body: JSON.stringify({ password }) }, accessToken);
    if (res.status === 401 && (accessToken = await refreshAccessToken())) {
      res = await rawFetch("/me", { method: "DELETE", body: JSON.stringify({ password }) }, accessToken);
    }
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new ApiError(res.status, body?.error ?? "Impossible de supprimer le compte.");
    }
    await clearTokens();
  },
};
