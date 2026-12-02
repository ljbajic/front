import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from './services/authService';

@Component({
  imports: [RouterOutlet, RouterLink],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('radnicki-recepti');
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected logOut(): void {
    this.auth.logOut();
  }
  protected logIn(): void {
    this.router.navigate(['/login'])
  }
}
