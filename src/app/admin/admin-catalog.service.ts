import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../services/api';
import type {
  CatalogConfig,
  CatalogItem,
  CatalogPage,
  CatalogQuery,
  RecipeTypeKind,
} from './catalog.models';

interface CatalogNameRequest {
  name: string;
  kind?: RecipeTypeKind;
}

@Service()
export class AdminCatalogService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin`;

  list(config: CatalogConfig, query: CatalogQuery): Observable<CatalogPage> {
    let params = new HttpParams()
      .set('search', query.search)
      .set('page', query.page)
      .set('size', query.size)
      .set('sort', query.sort)
      .set('direction', query.direction);

    if (config.kind) {
      params = params.set('kind', config.kind);
    }

    return this.http.get<CatalogPage>(`${this.apiUrl}/${config.endpoint}`, { params });
  }

  create(config: CatalogConfig, name: string): Observable<CatalogItem> {
    const body: CatalogNameRequest = { name };
    if (config.kind) {
      body.kind = config.kind;
    }
    return this.http.post<CatalogItem>(`${this.apiUrl}/${config.endpoint}`, body);
  }

  update(config: CatalogConfig, id: number, name: string): Observable<CatalogItem> {
    return this.http.put<CatalogItem>(`${this.apiUrl}/${config.endpoint}/${id}`, { name });
  }

  delete(config: CatalogConfig, id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${config.endpoint}/${id}`);
  }
}
