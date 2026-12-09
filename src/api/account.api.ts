import { prefixedPath, request } from "./client";

export const accountApi = {
  passwordResetRequest(data: Record<string, unknown>) {
    return request<unknown>({ method: "POST", url: prefixedPath("/account/password-reset-request"), data });
  },
  resetPassword(data: Record<string, unknown>) {
    return request<unknown>({ method: "POST", url: prefixedPath("/account/reset-password"), data });
  },
  updateAccount(data: Record<string, unknown>) {
    return request<unknown>({ method: "POST", url: prefixedPath("/account/update"), data });
  },
  passwordResetRequestOtp(data: Record<string, unknown>) {
    return request<unknown>({
      method: "POST",
      url: prefixedPath("/account/password-reset-otp/request"),
      data,
    });
  },
  verifyPasswordResetOtp(data: Record<string, unknown>) {
    return request<unknown>({
      method: "POST",
      url: prefixedPath("/account/password-reset-otp/verify"),
      data,
    });
  },
  resetPasswordOtp(data: Record<string, unknown>) {
    return request<unknown>({
      method: "POST",
      url: prefixedPath("/account/password-reset-otp/reset"),
      data,
    });
  },
};
