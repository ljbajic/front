import { Component } from '@angular/core';
import { CatalogTable } from '../catalog-table/catalog-table';
import type { CatalogConfig } from '../catalog.models';

@Component({
  imports: [CatalogTable],
  selector: 'app-allergens',
  templateUrl: './allergens.html',
  styleUrl: './allergens.scss',
})
export class Allergens {
  protected readonly config: CatalogConfig = {
    title: 'Allergens',
    subtitle: 'Allergens are attached to ingredients and detected automatically on recipes.',
    endpoint: 'allergens',
    singular: 'allergen',
    searchPlaceholder: 'Search allergens…',
  };
}
