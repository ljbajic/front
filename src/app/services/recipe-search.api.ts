import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';

import { AuthService } from './authService';

export type RecipeTypeKind = 'DISH' | 'DIET' | 'MEAL';
export type IngredientSource = 'NONE' | 'MANUAL' | 'PANTRY';
export type TimeUnit = 'MINUTES' | 'HOURS';

export interface CatalogItem {
  id: number;
  name: string;
  kind?: RecipeTypeKind;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface TimeFilter {
  value: number;
  unit: TimeUnit;
}

export interface RecipeSearchRequest {
  title: string | null;
  dishTypeIds: number[];
  dietTypeIds: number[];
  mealTypeIds: number[];
  minPreparationTime: TimeFilter | null;
  maxPreparationTime: TimeFilter | null;
  excludedAllergenIds: number[];
  ingredientSource: IngredientSource;
  manualIngredientIds: number[];
  maxMissingIngredients: number | null;
}

export interface RecipeSearchResult {
  id: number;
  name: string;
  imageUrl: string | null;
  averageRating: number | null;
  missingIngredients: number | null;
  canPrepareNow: boolean | null;
}

@Service()
export class RecipeSearchApi {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiUrl = 'http://localhost:8080/api';

  search(
    request: RecipeSearchRequest,
    page: number,
    size: number,
  ): Observable<PageResponse<RecipeSearchResult>> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size);

    return this.http.post<PageResponse<RecipeSearchResult>>(
      `${this.apiUrl}/recipes/search`,
      request,
      {
        params,
        headers: this.authHeaders(),
      },
    );
  }

  getRecipeTypes(
    kind: RecipeTypeKind,
  ): Observable<PageResponse<CatalogItem>> {
    const params = new HttpParams()
      .set('kind', kind)
      .set('search', '')
      .set('page', 0)
      .set('size', 100)
      .set('sort', 'name')
      .set('direction', 'asc');

    return this.http.get<PageResponse<CatalogItem>>(
      `${this.apiUrl}/recipe-types`,
      { params, headers: this.authHeaders() },
    );
  }

  getAllergens(): Observable<PageResponse<CatalogItem>> {
    const params = new HttpParams()
      .set('search', '')
      .set('page', 0)
      .set('size', 100)
      .set('sort', 'name')
      .set('direction', 'asc');

    return this.http.get<PageResponse<CatalogItem>>(
      `${this.apiUrl}/allergens`,
      { params, headers: this.authHeaders() },
    );
  }

  searchIngredients(
    search: string,
  ): Observable<PageResponse<CatalogItem>> {
    const params = new HttpParams()
      .set('search', search)
      .set('page', 0)
      .set('size', 25)
      .set('sort', 'name')
      .set('direction', 'asc');

    return this.http.get<PageResponse<CatalogItem>>(
      `${this.apiUrl}/ingredients`,
      { params, headers: this.authHeaders() },
    );
  }

  getPantry(): Observable<PageResponse<CatalogItem>> {
    const params = new HttpParams()
      .set('page', 0)
      .set('size', 100);

    return this.http.get<PageResponse<CatalogItem>>(
      `${this.apiUrl}/pantry`,
      { params, headers: this.authHeaders() },
    );
  }

  addToPantry(ingredientId: number): Observable<CatalogItem> {
    return this.http.post<CatalogItem>(
      `${this.apiUrl}/pantry/${ingredientId}`,
      {},
      { headers: this.authHeaders() },
    );
  }

  removeFromPantry(ingredientId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/pantry/${ingredientId}`,
      { headers: this.authHeaders() },
    );
  }

  private authHeaders(): HttpHeaders {
    const token = this.auth.getToken();

    return new HttpHeaders(
      token ? { Authorization: `Bearer ${String(token)}` } : {},
    );
  }

  getPopularRecipes(): Observable<RecipeSearchResult[]> {
    return this.http.get<RecipeSearchResult[]>(
        `${this.apiUrl}/recipes/popular`,
        { headers: this.authHeaders() },
    );
    }

    getNewestRecipes(): Observable<RecipeSearchResult[]> {
    return this.http.get<RecipeSearchResult[]>(
        `${this.apiUrl}/recipes/newest`,
        { headers: this.authHeaders() },
    );
    }

    getMakeableRecipes(): Observable<RecipeSearchResult[]> {
    return this.http.get<RecipeSearchResult[]>(
        `${this.apiUrl}/recipes/can-make`,
        { headers: this.authHeaders() },
    );
    }
}