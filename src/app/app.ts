import { Component, effect, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from './services/authService';
import { NotificationService } from './services/notification.service';
import { CategoryRequestModal } from './shared/category-request-modal/category-request-modal';
import { EditProfileModal } from './shared/edit-profile-modal/edit-profile-modal';

@Component({
  imports: [RouterOutlet, RouterLink, EditProfileModal, CategoryRequestModal],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('radnicki-recepti');
  protected readonly auth = inject(AuthService);
  protected readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  protected profileOpen = false;
  protected requestCategoryOpen = false;

  constructor() {
    effect(() => {
      if (this.auth.isLoggedIn()) {
        this.notifications.refreshUnreadCount();
      } else {
        this.notifications.reset();
      }
    });
  }

  protected logOut(): void {
    this.auth.logOut();
    void this.router.navigate(['/']);
  }

  protected logIn(): void {
    this.router.navigate(['/login']);
  }

  protected openProfile(): void {
    this.profileOpen = true;
  }

  protected closeProfile(): void {
    this.profileOpen = false;
  }

  protected openCategoryRequest(): void {
    this.requestCategoryOpen = true;
  }

  protected closeCategoryRequest(): void {
    this.requestCategoryOpen = false;
  }
}
