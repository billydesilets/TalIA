/**
 * Expo inlines EXPO_PUBLIC_* variables into `process.env` at build time via
 * its Babel plugin — there's no Node runtime here, so this is a minimal
 * ambient shim rather than pulling in @types/node.
 */
declare const process: {
  env: {
    EXPO_PUBLIC_API_URL?: string;
    [key: string]: string | undefined;
  };
};
