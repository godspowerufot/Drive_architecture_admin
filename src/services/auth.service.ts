import { authApi } from "../api/auth.api";
import { onUnauthorized } from "../api/client";
import type { LoginPayload, User } from "../types/auth";
import { storage } from "../utils/storage";

function pickToken(payload: unknown): string | null {
  const keys = ["authorizationToken", "accessToken", "access_token", "token", "jwt", "authToken", "jwtToken"];

  const fromRecord = (record: Record<string, unknown>): string | null => {
    for (const key of keys) {
      const value = record[key];
      if (typeof value === "string" && value) {
        return value;
      }
    }
    for (const nestedKey of ["data", "result", "tokens", "auth", "session", "access"]) {
      const nested = record[nestedKey];
      if (nested && typeof nested === "object") {
        const found = fromRecord(nested as Record<string, unknown>);
        if (found) {
          return found;
        }
      }
    }
    return null;
  };

  if (typeof payload === "string" && payload.length > 0) {
    return payload;
  }
  if (payload && typeof payload === "object") {
    return fromRecord(payload as Record<string, unknown>);
  }
  return null;
}

function pickUser(payload: unknown): User | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }
  const record = payload as Record<string, unknown>;
  const candidate = record.user ?? (record.data as Record<string, unknown> | undefined)?.user;
  if (candidate && typeof candidate === "object") {
    const user = candidate as Record<string, unknown>;
    const first = typeof user.firstName === "string" ? user.firstName : "";
    const last = typeof user.lastName === "string" ? user.lastName : "";
    return {
      ...user,
      id: typeof user._id === "string" ? user._id : undefined,
      email: typeof user.email === "string" ? user.email : undefined,
      name: `${first} ${last}`.trim() || undefined,
      role: typeof user.accountType === "string" ? user.accountType : undefined,
    };
  }
  if (typeof record.email === "string") {
    return { email: record.email, name: typeof record.name === "string" ? record.name : undefined };
  }
  return null;
}

class AuthService {
  private initialized = false;

  init(onExpire: () => void): void {
    if (this.initialized) {
      return;
    }
    this.initialized = true;
    onUnauthorized(() => {
      if (!this.getToken()) {
        return;
      }
      this.clearSession();
      onExpire();
    });
  }

  isAuthenticated(): boolean {
    return Boolean(storage.getToken());
  }

  getToken(): string | null {
    return storage.getToken();
  }

  async login(payload: LoginPayload): Promise<{ user: User | null }> {
    const response = await authApi.login(payload);
    const token = pickToken(response.data);
    if (!token) {
      throw {
        status: response.status,
        message:
          "Login succeeded but no access token was found in the response. Confirm the auth contract.",
        details: response.data,
      };
    }
    storage.setToken(token);
    return { user: pickUser(response.data) };
  }

  logout(): void {
    this.clearSession();
  }

  clearSession(): void {
    storage.clearToken();
  }
}

export const authService = new AuthService();
