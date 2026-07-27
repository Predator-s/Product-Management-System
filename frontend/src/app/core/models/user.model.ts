export interface AuthUser {
  id: number;
  email: string;
  name?: string | null;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export interface User {
  id: number;
  email: string;
  name: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SaveUserPayload {
  email: string;
  password?: string;
  name?: string | null;
}
