import { Service } from '@angular/core';
import type { AuthSession, UserRole } from './auth.models';

const TOKEN_KEY = 'token';
const USERNAME_KEY = 'user';
const ROLE_KEY = 'role';

@Service()
export class AuthStorage {
  private readonly storage = typeof localStorage === 'undefined' ? null : localStorage;

  get token(): string | null {
    return this.storage?.getItem(TOKEN_KEY) ?? null;
  }

  get username(): string | null {
    return this.storage?.getItem(USERNAME_KEY) ?? null;
  }

  get role(): UserRole | null {
    const stored = this.storage?.getItem(ROLE_KEY);
    if (stored === 'ADMIN' || stored === 'USER') {
      return stored;
    }
    return this.roleFromToken();
  }

  save(session: AuthSession): void {
    this.storage?.setItem(TOKEN_KEY, session.token);
    this.storage?.setItem(USERNAME_KEY, session.username);
    this.storage?.setItem(ROLE_KEY, session.role);
  }

  clear(): void {
    this.storage?.removeItem(TOKEN_KEY);
    this.storage?.removeItem(USERNAME_KEY);
    this.storage?.removeItem(ROLE_KEY);
  }

  private roleFromToken(): UserRole | null {
    const token = this.token;
    if (!token) {
      return null;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1])) as { role?: string };
      if (payload.role === 'ADMIN' || payload.role === 'USER') {
        return payload.role;
      }
    } catch {
      // A malformed token is treated as unauthenticated.
    }
    return null;
  }
}
