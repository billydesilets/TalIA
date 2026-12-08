import { Platform } from "react-native";

/**
 * Cross-platform token storage. Native uses SecureStore (encrypted); web
 * falls back to localStorage since httpOnly cookies would require the API
 * to issue Set-Cookie instead of returning tokens in the JSON body.
 * À revoir avant d'accueillir de vrais utilisateurs.
 */
async function getSecureStore() {
  const mod = await import("expo-secure-store");
  return mod;
}

export async function setToken(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    window.localStorage.setItem(key, value);
    return;
  }
  const SecureStore = await getSecureStore();
  await SecureStore.setItemAsync(key, value);
}

export async function getToken(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return window.localStorage.getItem(key);
  }
  const SecureStore = await getSecureStore();
  return SecureStore.getItemAsync(key);
}

export async function deleteToken(key: string): Promise<void> {
  if (Platform.OS === "web") {
    window.localStorage.removeItem(key);
    return;
  }
  const SecureStore = await getSecureStore();
  await SecureStore.deleteItemAsync(key);
}
