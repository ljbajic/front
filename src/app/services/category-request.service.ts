import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';

import { API_URL } from './api';

export interface IngredientOption {
  id: number;
  name: string;
}

export interface CategoryRequestPayload {
  name: string;
  description: string | null;
  ingredientId: number;
}

export type CategoryRequestStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'ALTERNATIVE';

export interface CategoryRequestResult extends CategoryRequestPayload {
  id: number;
  ingredientName: string;
  requestedBy: string;
  createdAt: string;
  status: CategoryRequestStatus;
  adminNote: string | null;
  resolvedCategoryId: number | null;
  resolvedCategoryName: string | null;
  resolvedAt: string | null;
  resolvedBy: string | null;
}

export interface CategoryRequestFormError {
  message?: string;
  errors?: Record<string, string>;
}

export interface CategoryRequestPage {
  content: CategoryRequestResult[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

interface PageResponse<T> {
  content: T[];
}

@Service()
export class CategoryRequestService {
  private readonly http = inject(HttpClient);

  searchIngredients(search: string): Observable<IngredientOption[]> {
    const params = new HttpParams()
      .set('search', search)
      .set('page', 0)
      .set('size', 25)
      .set('sort', 'name')
      .set('direction', 'asc');

    return this.http
      .get<PageResponse<IngredientOption>>(`${API_URL}/ingredients`, { params })
      .pipe(map(page => page.content));
  }

  create(payload: CategoryRequestPayload): Observable<CategoryRequestResult> {
    return this.http.post<CategoryRequestResult>(
      `${API_URL}/ingredient-category-requests`,
      payload,
    );
  }

  listMine(page = 0, size = 10): Observable<CategoryRequestPage> {
    const params = new HttpParams().set('page', page).set('size', size);

    return this.http.get<CategoryRequestPage>(
      `${API_URL}/ingredient-category-requests/mine`,
      { params },
    );
  }
}
