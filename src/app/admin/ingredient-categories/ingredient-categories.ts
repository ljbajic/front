import { Component } from '@angular/core';
import { CatalogTable } from '../catalog-table/catalog-table';
import type { CatalogConfig } from '../catalog.models';

@Component({
  imports: [CatalogTable],
  selector: 'app-ingredient-categories',
  templateUrl: './ingredient-categories.html',
  styleUrl: './ingredient-categories.scss',
})
export class IngredientCategories {
  protected readonly config: CatalogConfig = {
    title: 'Ingredient categories',
    subtitle: 'Group ingredients for organisation and filtering, such as vegetables, dairy or grains.',
    endpoint: 'ingredient-categories',
    singular: 'ingredient category',
    searchPlaceholder: 'Search ingredient categories…',
  };
}
