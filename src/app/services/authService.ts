import { HttpClient } from "@angular/common/http";
import { inject, Service, signal } from "@angular/core";
import { Observable, tap } from "rxjs";

export interface RegisterRequest { email: string, password: string, username: string}
export interface LoginRequest { email: string, password: string }
export interface LoginResponse { id: number, email: string, username: string, JWT: string }
export interface FormError { message: string, errors: Record<string, string> }

@Service()
export class AuthService {
    private http: HttpClient = inject(HttpClient);
    private readonly apiUrl: String = 'http://localhost:8080/api/auth'
    readonly username = signal<string | null>(typeof localStorage === 'undefined' ? null : localStorage.getItem('user'));

    register(credentials: RegisterRequest): Observable<LoginResponse> {
        return this.http
            .post<LoginResponse>(`${this.apiUrl}/register`, credentials)
            .pipe(tap(res => 
            {
                localStorage.setItem('token', res.JWT);
                localStorage.setItem('user', res.username);
                this.username.set(res.username);
            }
            ));
    }

    login(credentials: LoginRequest): Observable<LoginResponse> {
        return this.http
            .post<LoginResponse>(`${this.apiUrl}/login`, credentials)
            .pipe(tap(res => 
            {
                localStorage.setItem('token', res.JWT);
                localStorage.setItem('user', res.username);
                this.username.set(res.username);
            }));
    }

    getToken(): String | null {
        if (typeof localStorage === 'undefined') {
            return null;
        }
        return localStorage.getItem('token');
    }

    logOut() {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        this.username.set(null);
    }
}