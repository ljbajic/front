export type RecipeTypeKind = 'MEAL' | 'DISH' | 'DIET';

export type CatalogEndpoint = 'recipe-types' | 'ingredient-categories' | 'allergens';

export type SortField = 'name' | 'id';
export type SortDirection = 'asc' | 'desc';

export interface CatalogItem {
  id: number;
  name: string;
  kind?: RecipeTypeKind;
}

export interface CatalogPage {
  content: CatalogItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface CatalogConfig {
  title: string;
  subtitle: string;
  endpoint: CatalogEndpoint;
  kind?: RecipeTypeKind;
  singular: string;
  searchPlaceholder: string;
}

export interface CatalogQuery {
  search: string;
  page: number;
  size: number;
  sort: SortField;
  direction: SortDirection;
}

export interface ApiError {
  message?: string;
  errors?: Record<string, string>;
}
