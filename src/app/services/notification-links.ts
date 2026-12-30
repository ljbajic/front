import type { UserNotification } from './notification.service';

export interface NotificationLink {
  path: string;
  queryParams?: Record<string, string>;
}

/**
 * Maps a notification to the best existing frontend destination for its related content.
 * Returns null when the related content has no page yet (for example content reports).
 */
export function notificationLink(
  notification: Pick<UserNotification, 'type' | 'relatedEntityType' | 'relatedEntityId'>,
): NotificationLink | null {
  const relatedId = notification.relatedEntityId;

  switch (notification.type) {
    case 'CATEGORY_REQUEST_CREATED':
      return {
        path: '/admin/category-requests',
        queryParams:
          relatedId !== null ? { requestId: String(relatedId) } : undefined,
      };
    case 'CATEGORY_REQUEST_RESOLVED':
      return {
        path: '/category-requests',
        queryParams:
          relatedId !== null ? { requestId: String(relatedId) } : undefined,
      };
    case 'CONTENT_REPORT_CREATED':
      if (notification.relatedEntityType === 'CONTENT_REPORT' && relatedId !== null) {
        return {
          path: '/admin/content-reports',
          queryParams: { reportId: String(relatedId) },
        };
      }
      return null;
    default:
      if (notification.relatedEntityType === 'RECIPE' && relatedId !== null) {
        return { path: `/recipes/${relatedId}` };
      }
      return null;
  }
}
