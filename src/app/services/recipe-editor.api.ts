import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { forkJoin, map, Observable, switchMap } from 'rxjs';

import { API_URL } from './api';

export const RECIPE_STEP_TYPES = [
  'COOKING',
  'BAKING',
  'FRYING',
  'SIMMERING',
  'GRILLING',
  'DEEPFRYING',
  'STEAMING',
  'RAW',
  'OTHER',
] as const;

export type RecipeStepType = (typeof RECIPE_STEP_TYPES)[number];

export interface RecipeIngredientOption {
  id: number;
  name: string;
}

export const RECIPE_AMOUNT_UNITS = [
  { value: 'MG', label: 'mg' },
  { value: 'G', label: 'g' },
  { value: 'KG', label: 'kg' },
  { value: 'ML', label: 'ml' },
  { value: 'L', label: 'l' },
  { value: 'TSP', label: 'tsp' },
  { value: 'TBSP', label: 'tbsp' },
  { value: 'CUP', label: 'cup' },
  { value: 'PIECE', label: 'piece' },
  { value: 'PINCH', label: 'pinch' },
] as const;

export type RecipeAmountUnit = (typeof RECIPE_AMOUNT_UNITS)[number]['value'];

export interface RecipeEditorIngredient {
  ingredientId: number;
  amount: number;
  unit: RecipeAmountUnit;
}

export interface RecipeEditorIngredientValue {
  ingredientId: number;
  amount: number | null;
  unit: RecipeAmountUnit | '';
}

export interface RecipeEditorStep {
  id?: string;
  title: string;
  content: string;
  hasImage: boolean;
  duration: number | null;
  type: RecipeStepType;
}

export interface RecipeEditorLoadedIngredient {
  ingredientId?: number;
  id?: number;
  name?: string;
  amount: number | null;
  unit: RecipeAmountUnit | string;
}

export interface RecipeEditorLoadedStep {
  id: string;
  title: string;
  content: string;
  hasImage: boolean;
  duration?: number | null;
  type: RecipeStepType;
}

export interface RecipeEditorLoadedType {
  id?: number;
  typeId?: number;
  name?: string;
  kind?: RecipeTypeKind;
}

export interface RecipeEditorData {
  id: number;
  title: string;
  hasImage: boolean;
  author?: { username: string } | null;
  description?: string | null;
  dinerCount?: number | null;
  country?: string | null;
  region?: string | null;
  city?: string | null;
  origin?: {
    country?: string | null;
    region?: string | null;
    city?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  } | null;
  latitude?: number | null;
  longitude?: number | null;
  ingredients?: RecipeEditorLoadedIngredient[];
  ingredientIds?: number[];
  types: Array<number | RecipeEditorLoadedType>;
  steps: RecipeEditorLoadedStep[];
}

export interface RecipeEditorPayload {
  title: string;
  hasImage: boolean;
  description: string | null;
  dinerCount: number | null;
  country: string | null;
  region: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  types: number[];
  ingredients: RecipeEditorIngredient[];
  steps: RecipeEditorStep[];
  stepImageIndexes: number[];
}

interface IngredientPage {
  content: RecipeIngredientOption[];
  totalPages: number;
}

interface RecipeTypePage {
  content: RecipeTypeOption[];
  totalPages: number;
}

export type RecipeTypeKind = 'MEAL' | 'DISH' | 'DIET';

export interface RecipeTypeOption {
  id: number;
  name: string;
  kind?: RecipeTypeKind;
}

@Service()
export class RecipeEditorApi {
  private readonly http = inject(HttpClient);
  private readonly pageSize = 100;

  getAllIngredients(): Observable<RecipeIngredientOption[]> {
    return this.getIngredientPage(0).pipe(
      switchMap(firstPage => {
        const remainingPages = Array.from(
          { length: Math.max(0, firstPage.totalPages - 1) },
          (_, index) => this.getIngredientPage(index + 1),
        );

        if (remainingPages.length === 0) {
          return [firstPage.content];
        }

        return forkJoin(remainingPages).pipe(
          map(pages => [firstPage.content, ...pages.map(page => page.content)].flat()),
        );
      }),
    );
  }

  getRecipe(id: number): Observable<RecipeEditorData> {
    return this.http.get<RecipeEditorData>(`${API_URL}/recipes/${id}`);
  }

  save(
    payload: RecipeEditorPayload,
    coverImage: File | null,
    stepImages: Array<File | null>,
    id: number | null,
  ): Observable<number | RecipeEditorData> {
    const formData = new FormData();
    formData.append('recipe', new Blob([JSON.stringify(payload)], { type: 'application/json' }));

    if (coverImage) {
      formData.append('image', coverImage);
    }

    stepImages.forEach(image => {
      if (image) {
        formData.append('stepImages', image);
      }
    });

    return id === null
      ? this.http.post<number>(`${API_URL}/recipes`, formData)
      : this.http.put<RecipeEditorData>(`${API_URL}/recipes/${id}`, formData);
  }

  private getIngredientPage(page: number): Observable<IngredientPage> {
    const params = new HttpParams()
      .set('search', '')
      .set('page', page)
      .set('size', this.pageSize)
      .set('sort', 'name')
      .set('direction', 'asc');

    return this.http.get<IngredientPage>(`${API_URL}/ingredients`, { params });
  }

  getAllRecipeTypes(kind: RecipeTypeKind): Observable<RecipeTypeOption[]> {
    return this.getRecipeTypePage(kind, 0).pipe(
      switchMap(firstPage => {
        const remainingPages = Array.from(
          { length: Math.max(0, firstPage.totalPages - 1) },
          (_, index) => this.getRecipeTypePage(kind, index + 1),
        );

        if (remainingPages.length === 0) {
          return [firstPage.content];
        }

        return forkJoin(remainingPages).pipe(
          map(pages => [firstPage.content, ...pages.map(page => page.content)].flat()),
        );
      }),
    );
  }

  private getRecipeTypePage(kind: RecipeTypeKind, page: number): Observable<RecipeTypePage> {
    const params = new HttpParams()
      .set('kind', kind)
      .set('search', '')
      .set('page', page)
      .set('size', this.pageSize)
      .set('sort', 'name')
      .set('direction', 'asc');

    return this.http.get<RecipeTypePage>(`${API_URL}/recipe-types`, { params });
  }
}