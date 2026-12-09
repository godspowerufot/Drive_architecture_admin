const TOKEN_KEY = "ryde.admin.accessToken";
const BASE_URL_KEY = "ryde.admin.apiBaseUrl";
const AUTH_MODE_KEY = "ryde.admin.authMode";

export type AuthStorageMode = "session" | "memory";

let memoryToken: string | null = null;

export const storage = {
  getToken(): string | null {
    if (memoryToken) {
      return memoryToken;
    }
    try {
      return sessionStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },

  setToken(token: string): void {
    memoryToken = token;
    try {
      sessionStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* private mode */
    }
  },

  clearToken(): void {
    memoryToken = null;
    try {
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },

  getBaseUrlOverride(): string | null {
    try {
      return sessionStorage.getItem(BASE_URL_KEY);
    } catch {
      return null;
    }
  },

  setBaseUrlOverride(url: string): void {
    try {
      sessionStorage.setItem(BASE_URL_KEY, url.trim());
    } catch {
      /* ignore */
    }
  },

  clearBaseUrlOverride(): void {
    try {
      sessionStorage.removeItem(BASE_URL_KEY);
    } catch {
      /* ignore */
    }
  },

  getAuthMode(): AuthStorageMode {
    try {
      const mode = sessionStorage.getItem(AUTH_MODE_KEY);
      return mode === "memory" ? "memory" : "session";
    } catch {
      return "session";
    }
  },
};
