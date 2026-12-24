import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from './api';

export type NotificationType =
  | 'REPORT_STATUS_CHANGED'
  | 'CONTENT_REPORT_CREATED'
  | 'CATEGORY_REQUEST_CREATED'
  | 'CATEGORY_REQUEST_RESOLVED'
  | 'COMMENT_REPLY'
  | 'COMMENT_MENTION'
  | 'RECIPE_RATED'
  | 'SYSTEM';

export interface UserNotification {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  readAt: string | null;
  relatedEntityType: string | null;
  relatedEntityId: number | null;
}

export interface NotificationPage {
  content: UserNotification[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface UnreadNotificationCount {
  count: number;
}

@Service()
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly unreadCountState = signal(0);

  readonly unreadCount = this.unreadCountState.asReadonly();

  list(page = 0, size = 20): Observable<NotificationPage> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size);

    return this.http.get<NotificationPage>(`${API_URL}/notifications`, { params });
  }

  markAsRead(notificationId: number): Observable<UserNotification> {
    return this.http.patch<UserNotification>(
      `${API_URL}/notifications/${notificationId}/read`,
      {},
    );
  }

  markAsUnread(notificationId: number): Observable<UserNotification> {
    return this.http.patch<UserNotification>(
      `${API_URL}/notifications/${notificationId}/unread`,
      {},
    );
  }

  refreshUnreadCount(): void {
    this.http
      .get<UnreadNotificationCount>(`${API_URL}/notifications/unread-count`)
      .subscribe({
        next: response => this.unreadCountState.set(response.count),
        error: () => this.unreadCountState.set(0),
      });
  }

  reset(): void {
    this.unreadCountState.set(0);
  }
}
