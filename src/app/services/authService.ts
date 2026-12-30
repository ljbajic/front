import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_URL } from './api';
import type { UserRole } from './auth.models';
import { AuthStorage } from './auth-storage';

export interface RegisterRequest {
  email: string;
  password: string;
  username: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface LoginResponse {
  id: number;
  email: string;
  username: string;
  userType: UserRole;
  region?: string;
  biography?: string;
  JWT?: string;
  jwt?: string;
}

export interface FormError {
  message: string;
  errors: Record<string, string>;
}

@Service()
export class AuthService {
  private http: HttpClient = inject(HttpClient);
  private storage: AuthStorage = inject(AuthStorage);
  private readonly apiUrl = `${API_URL}/auth`;

  readonly username = signal<string | null>(this.storage.username);
  readonly role = signal<UserRole | null>(this.storage.role);
  readonly isAdmin = computed(() => this.role() === 'ADMIN');
  readonly isLoggedIn = computed(() => this.username() !== null);

  register(credentials: RegisterRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.apiUrl}/register`, credentials)
      .pipe(tap(response => this.applySession(response)));
  }

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.apiUrl}/login`, credentials)
      .pipe(tap(response => this.applySession(response)));
  }

  changePassword(credentials: ChangePasswordRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/changePassword`, credentials);
  }

  requestPasswordReset(email: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/forgotPassword`, email);
  }

  resetPassword(token: string, newPassword: string): Observable<void> {
    return this.http.post<void>(
      `${this.apiUrl}/resetPassword?token=${encodeURIComponent(token)}`,
      newPassword,
    );
  }

  getToken(): string | null {
    return this.storage.token;
  }

  logOut(): void {
    this.storage.clear();
    this.username.set(null);
    this.role.set(null);
  }

  private applySession(response: LoginResponse): void {
    const token = response.JWT ?? response.jwt;
    if (!token) {
      throw new Error('Authentication response did not include a token.');
    }

    const role: UserRole = response.userType === 'ADMIN' ? 'ADMIN' : 'USER';
    this.storage.save({ token, username: response.username, role });
    this.username.set(response.username);
    this.role.set(role);
  }
}
