import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from './api';

export interface OriginRecipe {
  id: number;
  name: string;
  imageUrl: string | null;
  averageRating: number | null;
}

export interface OriginRegionGroup {
  region: string;
  recipes: OriginRecipe[];
}

export interface OriginCountryGroup {
  country: string;
  regions: OriginRegionGroup[];
}

@Service()
export class RecipeOriginApi {
  private readonly http = inject(HttpClient);

  getGrouped(country?: string, region?: string): Observable<OriginCountryGroup[]> {
    let params = new HttpParams();

    if (country) {
      params = params.set('country', country);
    }

    if (region) {
      params = params.set('region', region);
    }

    return this.http.get<OriginCountryGroup[]>(
      `${API_URL}/recipes/by-origin`,
      { params },
    );
  }
}
