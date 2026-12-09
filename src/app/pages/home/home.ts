import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { AuthService } from '../../services/authService';
import {
  CatalogItem,
  IngredientSource,
  PageResponse,
  RecipeSearchApi,
  RecipeSearchRequest,
  RecipeSearchResult,
  TimeFilter,
  TimeUnit,
} from '../../services/recipe-search.api';
import { RecipeCard } from '../../shared/recipe-card/recipe-card';

@Component({
  imports: [FormsModule, RecipeCard],
  selector: 'app-home',
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home implements OnInit {
  private readonly api = inject(RecipeSearchApi);
  private readonly auth = inject(AuthService);

  protected readonly username = this.auth.username;

  protected title = '';

  protected dishTypes: CatalogItem[] = [];
  protected dietTypes: CatalogItem[] = [];
  protected mealTypes: CatalogItem[] = [];
  protected allergens: CatalogItem[] = [];
  protected ingredients: CatalogItem[] = [];
  protected pantryItems: CatalogItem[] = [];

  protected selectedDishTypeIds: number[] = [];
  protected selectedDietTypeIds: number[] = [];
  protected selectedMealTypeIds: number[] = [];
  protected excludedAllergenIds: number[] = [];
  protected selectedIngredientIds: number[] = [];

  protected minTime: number | null = null;
  protected maxTime: number | null = null;
  protected minTimeUnit: TimeUnit = 'MINUTES';
  protected maxTimeUnit: TimeUnit = 'MINUTES';

  protected ingredientSource: IngredientSource = 'NONE';
  protected maxMissingIngredients = 0;
  protected ingredientSearch = '';

  protected results: RecipeSearchResult[] = [];
  protected currentPage = 0;
  protected totalPages = 0;
  protected totalElements = 0;
  protected readonly pageSize = 12;

  protected loadingCatalogs = true;
  protected loadingIngredients = false;
  protected loadingPantry = false;
  protected searching = false;
  protected catalogError = '';
  protected ingredientError = '';
  protected pantryError = '';
  protected errorMessage = '';
  protected timeError = '';

  protected popularRecipes: RecipeSearchResult[] = [];
  protected newestRecipes: RecipeSearchResult[] = [];
  protected makeableRecipes: RecipeSearchResult[] = [];

  protected loadingPopular = true;
  protected loadingNewest = true;
  protected loadingMakeable = true;

  protected popularError = '';
  protected newestError = '';
  protected makeableError = '';

  ngOnInit(): void {
    this.loadCatalogs();
    this.search(0);
    this.loadHomeSections();
  }

  protected loadCatalogs(): void {
    this.loadingCatalogs = true;
    this.catalogError = '';

    forkJoin({
      dishes: this.api.getRecipeTypes('DISH'),
      diets: this.api.getRecipeTypes('DIET'),
      meals: this.api.getRecipeTypes('MEAL'),
      allergens: this.api.getAllergens(),
    }).subscribe({
      next: ({ dishes, diets, meals, allergens }) => {
        this.dishTypes = dishes.content;
        this.dietTypes = diets.content;
        this.mealTypes = meals.content;
        this.allergens = allergens.content;
        this.loadingCatalogs = false;
      },
      error: () => {
        this.catalogError = 'Could not load the search filters.';
        this.loadingCatalogs = false;
      },
    });
  }

  protected onIngredientSourceChanged(source: IngredientSource): void {
    this.ingredientSource = source;

    if (source === 'PANTRY' && this.username()) {
      this.loadPantry();
    }

    if (source === 'MANUAL' || source === 'PANTRY') {
      this.loadIngredients();
    }
  }

  protected loadIngredients(): void {
    this.loadingIngredients = true;
    this.ingredientError = '';

    this.api.searchIngredients(this.ingredientSearch.trim()).subscribe({
      next: page => {
        this.ingredients = page.content;
        this.loadingIngredients = false;
      },
      error: () => {
        this.ingredientError = 'Could not load ingredients.';
        this.loadingIngredients = false;
      },
    });
  }

  protected loadPantry(): void {
    if (!this.username()) {
      this.pantryItems = [];
      this.pantryError = 'Log in to view and edit your pantry.';
      return;
    }

    this.loadingPantry = true;
    this.pantryError = '';

    this.api.getPantry().subscribe({
      next: page => {
        this.pantryItems = page.content;
        this.loadingPantry = false;
      },
      error: () => {
        this.pantryError = 'Could not load your pantry.';
        this.loadingPantry = false;
      },
    });
  }

  protected addIngredientToPantry(ingredientId: number): void {
    this.pantryError = '';

    this.api.addToPantry(ingredientId).subscribe({
      next: () => {
        this.loadPantry();
        if (this.ingredientSource === 'PANTRY') {
          this.search(0);
        }
      },
      error: () => {
        this.pantryError = 'Could not add this ingredient to your pantry.';
      },
    });
  }

  protected removeIngredientFromPantry(ingredientId: number): void {
    this.pantryError = '';

    this.api.removeFromPantry(ingredientId).subscribe({
      next: () => {
        this.loadPantry();
        if (this.ingredientSource === 'PANTRY') {
          this.search(0);
        }
      },
      error: () => {
        this.pantryError = 'Could not remove this ingredient from your pantry.';
      },
    });
  }

  protected search(page = 0): void {
    this.timeError = '';
    this.errorMessage = '';

    const minPreparationTime = this.toTimeFilter(
      this.minTime,
      this.minTimeUnit,
    );
    const maxPreparationTime = this.toTimeFilter(
      this.maxTime,
      this.maxTimeUnit,
    );

    if (this.minTime !== null && minPreparationTime === null) {
      this.timeError = 'Enter a valid minimum preparation time.';
      return;
    }

    if (this.maxTime !== null && maxPreparationTime === null) {
      this.timeError = 'Enter a valid maximum preparation time.';
      return;
    }

    if (
      minPreparationTime &&
      maxPreparationTime &&
      this.toMinutes(minPreparationTime) >
        this.toMinutes(maxPreparationTime)
    ) {
      this.timeError = 'Minimum preparation time cannot exceed maximum.';
      return;
    }

    if (this.ingredientSource === 'PANTRY' && !this.auth.getToken()) {
      this.errorMessage = 'Log in to search using your pantry.';
      return;
    }

    if (
      this.ingredientSource === 'MANUAL' &&
      this.selectedIngredientIds.length === 0
    ) {
      this.errorMessage = 'Select at least one ingredient.';
      return;
    }

    if (
      this.ingredientSource !== 'NONE' &&
      (!Number.isInteger(this.maxMissingIngredients) ||
        this.maxMissingIngredients < 0)
    ) {
      this.errorMessage = 'Maximum missing ingredients must be zero or more.';
      return;
    }

    const request: RecipeSearchRequest = {
      title: this.title.trim() || null,
      dishTypeIds: this.selectedDishTypeIds,
      dietTypeIds: this.selectedDietTypeIds,
      mealTypeIds: this.selectedMealTypeIds,
      minPreparationTime,
      maxPreparationTime,
      excludedAllergenIds: this.excludedAllergenIds,
      ingredientSource: this.ingredientSource,
      manualIngredientIds:
        this.ingredientSource === 'MANUAL'
          ? this.selectedIngredientIds
          : [],
      maxMissingIngredients:
        this.ingredientSource === 'NONE'
          ? null
          : this.maxMissingIngredients,
    };

    this.searching = true;

    this.api.search(request, page, this.pageSize).subscribe({
      next: (response: PageResponse<RecipeSearchResult>) => {
        this.results = response.content;
        this.currentPage = response.page;
        this.totalPages = response.totalPages;
        this.totalElements = response.totalElements;
        this.searching = false;
      },
      error: () => {
        this.errorMessage = 'Recipe search is currently unavailable.';
        this.searching = false;
      },
    });
  }

  protected toggleDishType(id: number): void {
    this.selectedDishTypeIds = this.toggleId(this.selectedDishTypeIds, id);
  }

  protected toggleDietType(id: number): void {
    this.selectedDietTypeIds = this.toggleId(this.selectedDietTypeIds, id);
  }

  protected toggleMealType(id: number): void {
    this.selectedMealTypeIds = this.toggleId(this.selectedMealTypeIds, id);
  }

  protected toggleAllergen(id: number): void {
    this.excludedAllergenIds = this.toggleId(this.excludedAllergenIds, id);
  }

  protected toggleIngredient(id: number): void {
    this.selectedIngredientIds = this.toggleId(
      this.selectedIngredientIds,
      id,
    );
  }

  protected changePage(page: number): void {
    if (page >= 0 && page < this.totalPages && !this.searching) {
      this.search(page);
    }
  }

  private toggleId(values: number[], id: number): number[] {
    return values.includes(id)
      ? values.filter(value => value !== id)
      : [...values, id];
  }

  private toTimeFilter(
    value: number | null,
    unit: TimeUnit,
  ): TimeFilter | null {
    if (value === null) {
      return null;
    }

    if (!Number.isInteger(value) || value < 0) {
      return null;
    }

    return { value, unit };
  }

  protected isInPantry(ingredientId: number): boolean {
    return this.pantryItems.some(item => item.id === ingredientId);
  }

  private toMinutes(time: TimeFilter): number {
    return time.unit === 'HOURS' ? time.value * 60 : time.value;
  }

  protected loadHomeSections(): void {
  this.api.getPopularRecipes().subscribe({
    next: recipes => {
      this.popularRecipes = recipes;
      this.loadingPopular = false;
    },
    error: () => {
      this.popularError = 'Could not load popular recipes.';
      this.loadingPopular = false;
    },
  });

  this.api.getNewestRecipes().subscribe({
      next: recipes => {
        this.newestRecipes = recipes;
        this.loadingNewest = false;
      },
      error: () => {
        this.newestError = 'Could not load newest recipes.';
        this.loadingNewest = false;
      },
    });

    if (this.username()) {
      this.api.getMakeableRecipes().subscribe({
        next: recipes => {
          this.makeableRecipes = recipes;
          this.loadingMakeable = false;
        },
        error: () => {
          this.makeableError = 'Could not load recipes you can make.';
          this.loadingMakeable = false;
        },
      });
    } else {
      this.loadingMakeable = false;
    }
  }
}
