import { prefixedPath, request, type RequestConfig } from "./client";
import type { AuthResponse, LoginPayload, RegisterPayload, VerifyEmailPayload } from "../types/auth";

export const authApi = {
  register(payload: RegisterPayload) {
    return request<AuthResponse>({
      method: "POST",
      url: prefixedPath("/auth/register"),
      data: payload,
      skipAuth: true,
    } as RequestConfig);
  },

  verifyEmail(payload: VerifyEmailPayload) {
    return request<unknown>({
      method: "POST",
      url: prefixedPath("/auth/verify-email"),
      data: payload,
      skipAuth: true,
    } as RequestConfig);
  },

  login(payload: LoginPayload) {
    return request<AuthResponse>({
      method: "POST",
      url: prefixedPath("/account/login"),
      data: payload,
      skipAuth: true,
    } as RequestConfig);
  },
};
