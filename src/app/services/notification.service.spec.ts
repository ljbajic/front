import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthService } from './authService';
import {
  NotificationService,
  UserNotification,
} from './notification.service';

class FakeWebSocket {
  static instances: FakeWebSocket[] = [];

  readonly url: string;
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  closed = false;

  constructor(url: string) {
    this.url = url;
    FakeWebSocket.instances.push(this);
  }

  close(): void {
    this.closed = true;
  }
}

describe('NotificationService', () => {
  let service: NotificationService;

  const notification: UserNotification = {
    id: 7,
    type: 'REPORT_STATUS_CHANGED',
    title: 'Report status updated',
    message: 'Your report was accepted.',
    createdAt: '2026-12-17T10:00:00',
    readAt: null,
    relatedEntityType: 'CONTENT_REPORT',
    relatedEntityId: 4,
  };

  beforeEach(() => {
    FakeWebSocket.instances = [];
    vi.stubGlobal('WebSocket', FakeWebSocket);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: { getToken: () => 'jwt-token' },
        },
      ],
    });

    service = TestBed.inject(NotificationService);
  });

  afterEach(() => {
    service.disconnect();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('connects with the auth token and publishes incoming notifications', () => {
    service.connect();

    expect(FakeWebSocket.instances).toHaveLength(1);
    const socket = FakeWebSocket.instances[0];
    expect(socket.url).toBe(
      'ws://localhost:8080/ws/notifications?token=jwt-token',
    );

    socket.onmessage?.({
      data: JSON.stringify(notification),
    } as MessageEvent);

    expect(service.latestNotification()).toEqual(notification);
    expect(service.unreadCount()).toBe(1);
  });

  it('ignores malformed payloads', () => {
    service.connect();
    const socket = FakeWebSocket.instances[0];

    socket.onmessage?.({ data: 'not-json' } as MessageEvent);
    socket.onmessage?.({
      data: JSON.stringify({ id: 'wrong-type' }),
    } as MessageEvent);

    expect(service.latestNotification()).toBeNull();
    expect(service.unreadCount()).toBe(0);
  });

  it('reconnects with backoff after the socket closes', () => {
    vi.useFakeTimers();
    service.connect();

    const first = FakeWebSocket.instances[0];
    first.onclose?.({} as CloseEvent);

    vi.advanceTimersByTime(999);
    expect(FakeWebSocket.instances).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(FakeWebSocket.instances).toHaveLength(2);
  });

  it('stops reconnecting and clears live state on disconnect', () => {
    vi.useFakeTimers();
    service.connect();
    const first = FakeWebSocket.instances[0];

    service.disconnect();

    expect(first.closed).toBe(true);
    first.onclose?.({} as CloseEvent);
    vi.advanceTimersByTime(5000);

    expect(FakeWebSocket.instances).toHaveLength(1);
    expect(service.latestNotification()).toBeNull();
  });
});
