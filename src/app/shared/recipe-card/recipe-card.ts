import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface Recipe {
  id: number;
  name: string;
  imageUrl?: string | null;
  averageRating?: number | null;
  missingIngredients?: number | null;
  canPrepareNow?: boolean | null;
}

@Component({
  selector: 'app-recipe-card',
  imports: [RouterLink],
  templateUrl: './recipe-card.html',
  styleUrl: './recipe-card.scss',
})
export class RecipeCard {
  readonly recipe = input.required<Recipe>();
  readonly showRating = input(false);
}