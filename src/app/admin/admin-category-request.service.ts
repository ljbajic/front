import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, map } from 'rxjs';

import { API_URL } from '../services/api';
import type {
  CategoryRequestPage,
  CategoryRequestResult,
  CategoryRequestStatus,
} from '../services/category-request.service';
import type { CatalogItem, SortDirection } from './catalog.models';

export type CategoryDecision = 'ACCEPTED' | 'REJECTED' | 'ALTERNATIVE';

export interface CategoryRequestDecisionPayload {
  decision: CategoryDecision;
  note: string | null;
  alternativeCategoryId?: number | null;
}

export interface CategoryRequestQuery {
  status: CategoryRequestStatus | null;
  search: string;
  page: number;
  size: number;
  sort: 'createdAt' | 'proposedName';
  direction: SortDirection;
}

interface CatalogItemPage {
  content: CatalogItem[];
}

@Service()
export class AdminCategoryRequestService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/ingredient-category-requests`;

  list(query: CategoryRequestQuery): Observable<CategoryRequestPage> {
    let params = new HttpParams()
      .set('search', query.search)
      .set('page', query.page)
      .set('size', query.size)
      .set('sort', query.sort)
      .set('direction', query.direction);

    if (query.status) {
      params = params.set('status', query.status);
    }

    return this.http.get<CategoryRequestPage>(this.apiUrl, { params });
  }

  decide(
    requestId: number,
    payload: CategoryRequestDecisionPayload,
  ): Observable<CategoryRequestResult> {
    return this.http.patch<CategoryRequestResult>(
      `${this.apiUrl}/${requestId}/decision`,
      payload,
    );
  }

  listCategories(): Observable<CatalogItem[]> {
    const params = new HttpParams()
      .set('search', '')
      .set('page', 0)
      .set('size', 100)
      .set('sort', 'name')
      .set('direction', 'asc');

    return this.http
      .get<CatalogItemPage>(`${API_URL}/admin/ingredient-categories`, { params })
      .pipe(map(page => page.content));
  }
}
