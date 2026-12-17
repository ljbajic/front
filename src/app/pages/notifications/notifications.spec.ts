import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import {
  NotificationPage,
  NotificationService,
  UserNotification,
} from '../../services/notification.service';
import { Notifications } from './notifications';

describe('Notifications', () => {
  let fixture: ComponentFixture<Notifications>;

  const unread: UserNotification = {
    id: 1,
    type: 'CONTENT_REPORT_CREATED',
    title: 'New content report',
    message: 'A user reported a photo.',
    createdAt: '2026-12-17T10:00:00',
    readAt: null,
    relatedEntityType: 'CONTENT_REPORT',
    relatedEntityId: 12,
  };

  const read: UserNotification = {
    id: 2,
    type: 'REPORT_STATUS_CHANGED',
    title: 'Report status updated',
    message: 'Your report was accepted.',
    createdAt: '2026-12-16T09:00:00',
    readAt: '2026-12-16T10:00:00',
    relatedEntityType: 'CONTENT_REPORT',
    relatedEntityId: 11,
  };

  const pageResponse: NotificationPage = {
    content: [unread, read],
    page: 0,
    size: 20,
    totalElements: 2,
    totalPages: 1,
  };

  let markedAsRead = false;

  beforeEach(async () => {
    markedAsRead = false;

    await TestBed.configureTestingModule({
      imports: [Notifications],
      providers: [
        {
          provide: NotificationService,
          useValue: {
            list: () => of(pageResponse),
            markAsRead: (notificationId: number) => {
              markedAsRead = true;
              return of({
                ...unread,
                id: notificationId,
                readAt: '2026-12-17T11:00:00',
              });
            },
            markAsUnread: () => of(read),
            refreshUnreadCount: () => {},
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('renders notifications with their read state', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const text = compiled.textContent ?? '';

    expect(text).toContain('Notifications');
    expect(text).toContain('New content report');
    expect(text).toContain('Report status updated');
    expect(text).toContain('Unread');
    expect(text).toContain('Page 1 of 1');
  });

  it('marks an unread notification as read', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const button = compiled.querySelector<HTMLButtonElement>('.read-toggle')!;

    expect(button.textContent).toContain('Mark as read');

    button.click();
    fixture.detectChanges();

    expect(markedAsRead).toBe(true);
    expect(compiled.querySelector('.unread-label')).toBeNull();
    expect(compiled.querySelector<HTMLButtonElement>('.read-toggle')?.textContent)
      .toContain('Mark as unread');
  });
});
