import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';

import {
  NotificationService,
  NotificationType,
  UserNotification,
} from '../../services/notification.service';

@Component({
  imports: [DatePipe],
  selector: 'app-notifications',
  templateUrl: './notifications.html',
  styleUrl: './notifications.scss',
})
export class Notifications implements OnInit {
  private readonly notificationService = inject(NotificationService);

  protected readonly notifications = signal<UserNotification[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly actionError = signal('');
  protected readonly page = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly totalElements = signal(0);
  protected readonly busyIds = signal<ReadonlySet<number>>(new Set());

  ngOnInit(): void {
    this.loadPage(0);
  }

  protected previousPage(): void {
    if (this.page() > 0) {
      this.loadPage(this.page() - 1);
    }
  }

  protected nextPage(): void {
    if (this.page() + 1 < this.totalPages()) {
      this.loadPage(this.page() + 1);
    }
  }

  protected toggleRead(notification: UserNotification): void {
    if (this.busyIds().has(notification.id)) {
      return;
    }

    this.setBusy(notification.id, true);
    this.actionError.set('');

    const request = notification.readAt
      ? this.notificationService.markAsUnread(notification.id)
      : this.notificationService.markAsRead(notification.id);

    request.subscribe({
      next: updated => {
        this.notifications.update(items =>
          items.map(item => (item.id === updated.id ? updated : item)),
        );
        this.notificationService.refreshUnreadCount();
        this.setBusy(notification.id, false);
      },
      error: () => {
        this.actionError.set('Could not update the notification. Please try again.');
        this.setBusy(notification.id, false);
      },
    });
  }

  protected isBusy(notificationId: number): boolean {
    return this.busyIds().has(notificationId);
  }

  protected typeLabel(type: NotificationType): string {
    return type
      .toLowerCase()
      .split('_')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  private loadPage(page: number): void {
    this.loading.set(true);
    this.error.set('');
    this.actionError.set('');

    this.notificationService.list(page).subscribe({
      next: response => {
        this.notifications.set(response.content);
        this.page.set(response.page);
        this.totalPages.set(response.totalPages);
        this.totalElements.set(response.totalElements);
        this.loading.set(false);
        this.notificationService.refreshUnreadCount();
      },
      error: () => {
        this.error.set('Could not load notifications. Please try again.');
        this.loading.set(false);
      },
    });
  }

  private setBusy(notificationId: number, busy: boolean): void {
    this.busyIds.update(current => {
      const next = new Set(current);

      if (busy) {
        next.add(notificationId);
      } else {
        next.delete(notificationId);
      }

      return next;
    });
  }
}
