import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from './api';
import { AuthService } from './authService';

const WS_NOTIFICATIONS_URL = `${API_URL.replace(/^http/, 'ws').replace(/\/api$/, '')}/ws/notifications`;
const RECONNECT_BASE_DELAY_MS = 1000;
const RECONNECT_MAX_DELAY_MS = 30000;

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
  private readonly auth = inject(AuthService);
  private readonly unreadCountState = signal(0);
  private readonly latestNotificationState = signal<UserNotification | null>(null);

  private socket: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private active = false;

  readonly unreadCount = this.unreadCountState.asReadonly();
  readonly latestNotification = this.latestNotificationState.asReadonly();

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

  connect(): void {
    if (this.active || typeof WebSocket === 'undefined' || !this.auth.getToken()) {
      return;
    }

    this.active = true;
    this.reconnectAttempt = 0;
    this.openSocket();
  }

  disconnect(): void {
    this.active = false;
    this.clearReconnectTimer();

    const socket = this.socket;
    this.socket = null;
    if (socket) {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onclose = null;
      socket.onerror = null;
      socket.close();
    }

    this.reconnectAttempt = 0;
    this.latestNotificationState.set(null);
  }

  reset(): void {
    this.unreadCountState.set(0);
  }

  private openSocket(): void {
    const token = this.auth.getToken();
    if (!this.active || !token) {
      return;
    }

    const socket = new WebSocket(
      `${WS_NOTIFICATIONS_URL}?token=${encodeURIComponent(token)}`,
    );
    this.socket = socket;

    socket.onopen = () => {
      if (this.socket !== socket) {
        return;
      }
      this.reconnectAttempt = 0;
      this.refreshUnreadCount();
    };

    socket.onmessage = event => {
      if (this.socket === socket) {
        this.handleMessage(event.data);
      }
    };

    socket.onclose = () => {
      if (this.socket !== socket) {
        return;
      }
      this.socket = null;
      this.scheduleReconnect();
    };

    socket.onerror = () => {
      if (this.socket === socket) {
        socket.close();
      }
    };
  }

  private scheduleReconnect(): void {
    if (!this.active || this.reconnectTimer !== null) {
      return;
    }

    const delay = Math.min(
      RECONNECT_BASE_DELAY_MS * 2 ** this.reconnectAttempt,
      RECONNECT_MAX_DELAY_MS,
    );
    this.reconnectAttempt += 1;

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.openSocket();
    }, delay);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private handleMessage(raw: unknown): void {
    if (typeof raw !== 'string') {
      return;
    }

    let notification: UserNotification;
    try {
      notification = JSON.parse(raw) as UserNotification;
    } catch {
      return;
    }

    if (!this.isUserNotification(notification)) {
      return;
    }

    this.latestNotificationState.set(notification);
    if (notification.readAt === null) {
      this.unreadCountState.update(count => count + 1);
    }
  }

  private isUserNotification(value: unknown): value is UserNotification {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const candidate = value as Partial<UserNotification>;
    return (
      typeof candidate.id === 'number' &&
      typeof candidate.type === 'string' &&
      typeof candidate.title === 'string' &&
      typeof candidate.message === 'string' &&
      typeof candidate.createdAt === 'string'
    );
  }
}
