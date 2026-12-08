export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  username: string;
}

export interface MeResponse {
  username: string;
  authenticated: boolean;
}
