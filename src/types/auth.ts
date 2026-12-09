export interface User {
  id?: string;
  email?: string;
  name?: string;
  role?: string;
  [key: string]: unknown;
}

export interface AuthResponse {
  isSuccess?: boolean;
  status?: string;
  statusCode?: number;
  message?: string;
  data?: {
    user?: User;
    authorizationToken?: string;
    accessToken?: string;
    token?: string;
    [key: string]: unknown;
  };
  accessToken?: string;
  token?: string;
  refreshToken?: string;
  user?: User;
  [key: string]: unknown;
}

export interface LoginPayload {
  emailOrPhone: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  name?: string;
  [key: string]: unknown;
}

export interface VerifyEmailPayload {
  email?: string;
  token?: string;
  code?: string;
  [key: string]: unknown;
}
