import { notificationLink } from './notification-links';

describe('notificationLink', () => {
  it('links admin category request notifications to the admin requests page', () => {
    expect(
      notificationLink({
        type: 'CATEGORY_REQUEST_CREATED',
        relatedEntityType: 'INGREDIENT_CATEGORY_REQUEST',
        relatedEntityId: 7,
      }),
    ).toEqual({
      path: '/admin/category-requests',
      queryParams: { requestId: '7' },
    });
  });

  it('links resolved category request notifications to My requests', () => {
    expect(
      notificationLink({
        type: 'CATEGORY_REQUEST_RESOLVED',
        relatedEntityType: 'INGREDIENT_CATEGORY_REQUEST',
        relatedEntityId: 8,
      }),
    ).toEqual({
      path: '/category-requests',
      queryParams: { requestId: '8' },
    });
  });

  it('links recipe notifications directly to the recipe page', () => {
    expect(
      notificationLink({
        type: 'RECIPE_RATED',
        relatedEntityType: 'RECIPE',
        relatedEntityId: 15,
      }),
    ).toEqual({ path: '/recipes/15' });
  });

  it('returns no link for report notifications until report pages exist', () => {
    expect(
      notificationLink({
        type: 'CONTENT_REPORT_CREATED',
        relatedEntityType: 'CONTENT_REPORT',
        relatedEntityId: 3,
      }),
    ).toBeNull();
    expect(
      notificationLink({
        type: 'REPORT_STATUS_CHANGED',
        relatedEntityType: 'CONTENT_REPORT',
        relatedEntityId: 3,
      }),
    ).toBeNull();
  });
});
