import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from './services/authService';
import { EditProfileModal } from './shared/edit-profile-modal/edit-profile-modal';

@Component({
  imports: [RouterOutlet, RouterLink, EditProfileModal],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('radnicki-recepti');
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected profileOpen = false;
  protected requestCategoryOpen = false;
  protected ingredientPickerOpen = false;
  protected ingredientSearch = '';
  protected selectedIngredients: string[] = [];
  protected readonly ingredients = [
    'Freshly ground black pepper',
    'Extra-virgin olive oil',
    'Salt',
  ];

  protected get filteredIngredients(): string[] {
    const search = this.ingredientSearch.trim().toLocaleLowerCase();
    return this.ingredients.filter(ingredient =>
      ingredient.toLocaleLowerCase().includes(search),
    );
  }

  protected logOut(): void {
    this.auth.logOut();
    void this.router.navigate(['/']);
  }

  protected logIn(): void {
    this.router.navigate(['/login']);
  }

  protected openProfile(): void {
    this.profileOpen = true;
  }

  protected closeProfile(): void {
    this.profileOpen = false;
  }

  protected openCategoryRequest(): void {
    this.requestCategoryOpen = true;
  }

  protected closeCategoryRequest(): void {
    this.requestCategoryOpen = false;
    this.ingredientPickerOpen = false;
    this.ingredientSearch = '';
    this.selectedIngredients = [];
  }

  protected toggleIngredientPicker(): void {
    this.ingredientPickerOpen = !this.ingredientPickerOpen;
  }

  protected updateIngredientSearch(event: Event): void {
    this.ingredientSearch = (event.target as HTMLInputElement).value;
  }

  protected toggleIngredient(ingredient: string): void {
    this.selectedIngredients = this.selectedIngredients.includes(ingredient)
      ? this.selectedIngredients.filter(selected => selected !== ingredient)
      : [...this.selectedIngredients, ingredient];
  }
}
