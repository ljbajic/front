export type UserRole = 'USER' | 'ADMIN';

export interface AuthSession {
  token: string;
  username: string;
  role: UserRole;
}
