import { DatePipe } from '@angular/common';
import { Component, effect, inject, OnInit, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  NotificationService,
  NotificationType,
  UserNotification,
} from '../../services/notification.service';
import { NotificationLink, notificationLink } from '../../services/notification-links';

@Component({
  imports: [DatePipe, RouterLink],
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
  protected readonly pageSize = signal(20);
  protected readonly busyIds = signal<ReadonlySet<number>>(new Set());
  private lastAppliedNotificationId =
    this.notificationService.latestNotification()?.id ?? null;

  constructor() {
    effect(() => {
      const incoming = this.notificationService.latestNotification();
      if (incoming && incoming.id !== this.lastAppliedNotificationId) {
        this.lastAppliedNotificationId = incoming.id;
        untracked(() => this.applyIncomingNotification(incoming));
      }
    });
  }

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

  protected relatedLink(notification: UserNotification): NotificationLink | null {
    return notificationLink(notification);
  }

  protected relatedLinkLabel(notification: UserNotification): string {
    const label = notification.relatedEntityType
      ? notification.relatedEntityType.toLowerCase().replaceAll('_', ' ')
      : 'content';
    return notification.relatedEntityId !== null
      ? `View related ${label} #${notification.relatedEntityId}`
      : `View related ${label}`;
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
        this.pageSize.set(response.size);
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

  private applyIncomingNotification(notification: UserNotification): void {
    if (this.loading()) {
      return;
    }

    if (this.page() === 0) {
      if (this.notifications().some(item => item.id === notification.id)) {
        return;
      }
      this.notifications.update(items => [notification, ...items]);
    }

    this.totalElements.update(total => total + 1);
    this.totalPages.set(
      Math.max(1, Math.ceil(this.totalElements() / Math.max(this.pageSize(), 1))),
    );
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
