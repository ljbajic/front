import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from './services/authService';
import { NotificationService, UserNotification } from './services/notification.service';
import { NotificationLink, notificationLink } from './services/notification-links';
import { CategoryRequestModal } from './shared/category-request-modal/category-request-modal';
import { EditProfileModal } from './shared/edit-profile-modal/edit-profile-modal';

interface NotificationToast {
  id: number;
  title: string;
  message: string;
  link: NotificationLink | null;
}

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
  private readonly destroyRef = inject(DestroyRef);
  private readonly toastTimers = new Map<number, ReturnType<typeof setTimeout>>();
  protected readonly toasts = signal<NotificationToast[]>([]);
  protected profileOpen = false;
  protected requestCategoryOpen = false;

  constructor() {
    effect(() => {
      if (this.auth.isLoggedIn()) {
        this.notifications.connect();
        this.notifications.refreshUnreadCount();
      } else {
        this.notifications.disconnect();
        this.notifications.reset();
        this.clearToasts();
      }
    });

    effect(() => {
      const incoming = this.notifications.latestNotification();
      if (incoming && this.auth.isLoggedIn()) {
        this.showToast(incoming);
      }
    });

    this.destroyRef.onDestroy(() => {
      this.notifications.disconnect();
      this.clearToastTimers();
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

  protected dismissToast(toastId: number): void {
    const timer = this.toastTimers.get(toastId);
    if (timer) {
      clearTimeout(timer);
      this.toastTimers.delete(toastId);
    }
    this.toasts.update(items => items.filter(item => item.id !== toastId));
  }

  protected openToast(toast: NotificationToast): void {
    this.dismissToast(toast.id);
    if (toast.link) {
      void this.router.navigate([toast.link.path], {
        queryParams: toast.link.queryParams,
      });
    } else {
      void this.router.navigate(['/notifications']);
    }
  }

  private showToast(notification: UserNotification): void {
    const existingTimer = this.toastTimers.get(notification.id);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    const toast: NotificationToast = {
      id: notification.id,
      title: notification.title,
      message: notification.message,
      link: notificationLink(notification),
    };
    this.toasts.update(items => [
      toast,
      ...items.filter(item => item.id !== toast.id),
    ].slice(0, 4));

    this.toastTimers.set(
      notification.id,
      setTimeout(() => this.dismissToast(notification.id), 6000),
    );
  }

  private clearToasts(): void {
    this.clearToastTimers();
    this.toasts.set([]);
  }

  private clearToastTimers(): void {
    for (const timer of this.toastTimers.values()) {
      clearTimeout(timer);
    }
    this.toastTimers.clear();
  }
}
