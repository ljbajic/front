import { Component, signal } from '@angular/core';
import { CatalogTable } from '../catalog-table/catalog-table';
import type { CatalogConfig, RecipeTypeKind } from '../catalog.models';

interface RecipeTypeTab {
  kind: RecipeTypeKind;
  label: string;
}

@Component({
  imports: [CatalogTable],
  selector: 'app-recipe-types',
  templateUrl: './recipe-types.html',
  styleUrl: './recipe-types.scss',
})
export class RecipeTypes {
  protected readonly kind = signal<RecipeTypeKind>('MEAL');

  protected readonly tabs: RecipeTypeTab[] = [
    { kind: 'MEAL', label: 'Meal types' },
    { kind: 'DISH', label: 'Dish types' },
    { kind: 'DIET', label: 'Diet types' },
  ];

  protected readonly configs: Record<RecipeTypeKind, CatalogConfig> = {
    MEAL: {
      title: 'Meal types',
      subtitle: 'The moments of the day a recipe belongs to, such as breakfast, lunch or dessert.',
      endpoint: 'recipe-types',
      kind: 'MEAL',
      singular: 'meal type',
      searchPlaceholder: 'Search meal types…',
    },
    DISH: {
      title: 'Dish types',
      subtitle: 'The kind of dish a recipe produces, from soups and salads to cakes and sandwiches.',
      endpoint: 'recipe-types',
      kind: 'DISH',
      singular: 'dish type',
      searchPlaceholder: 'Search dish types…',
    },
    DIET: {
      title: 'Diet types',
      subtitle: 'Dietary labels used to filter recipes, such as vegetarian, vegan or pescatarian.',
      endpoint: 'recipe-types',
      kind: 'DIET',
      singular: 'diet type',
      searchPlaceholder: 'Search diet types…',
    },
  };
}
