import { DatePipe, TitleCasePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { API_URL } from '../../services/api';
import { AuthService } from '../../services/authService';
import { RecipeStepType, RecipeTypeKind } from '../../services/recipe-editor.api';

interface RecipeDetailIngredient {
  name: string;
  allergens: string[];
  amount: number;
  unit: string;
}

interface RecipeDetailStep {
  title: string;
  content: string;
  type: RecipeStepType;
  has_image: boolean;
  duration?: number;
}

type RecipeDetailType = {
  name: string;
  kind: RecipeTypeKind;
};

interface RecipeDetailData {
  title: string;
  derived_from?: {
    id: number;
    title: string;
    author: string;
  };
  author: {
    username: string;
    bio: string;
    region: string;
  };
  rating: number;
  diner_count: number;
  creation_date: string;
  has_header: boolean;
  types: RecipeDetailType[];
  total_duration: number;
  origin: {
    country: string;
    city: string;
    region: string;
    longitude: number | null;
    latitude: number | null;
  };
  ingredients: RecipeDetailIngredient[];
  steps: RecipeDetailStep[];
}

@Component({
  imports: [DatePipe, RouterLink, TitleCasePipe],
  selector: 'app-recipe-detail',
  templateUrl: './recipe-detail.html',
  styleUrl: './recipe-detail.scss',
})
export class RecipeDetail {
  private readonly recipeId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '1';
  private readonly unavailableStepImages = signal<Set<number>>(new Set());
  protected readonly auth = inject(AuthService);
  protected readonly ratingStars = [1, 2, 3, 4, 5];
  protected readonly selectedRating = signal(0);
  protected readonly recipeTypeKinds: RecipeTypeKind[] = ['MEAL', 'DISH', 'DIET'];
  protected readonly coverImage =
    'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?auto=format&fit=crop&w=1800&q=85';

  protected readonly recipe: RecipeDetailData = {
    title: 'Slow-roasted tomato and butter bean stew',
    derived_from: {
      id: 122,
      title: 'Classic butter bean stew',
      author: 'mila.cooks',
    },
    author: {
      username: 'mila.cooks',
      bio: 'Home cook, market regular, and keeper of family recipes.',
      region: 'Vojvodina, Serbia',
    },
    rating: 4.5,
    diner_count: 4,
    creation_date: '2026-12-23',
    has_header: true,
    types: [
      { name: 'Main course', kind: 'MEAL' },
      { name: 'Stew', kind: 'DISH' },
      { name: 'Vegetarian', kind: 'DIET' },
      { name: 'Keto', kind: 'DIET' },
    ],
    total_duration: 50,
    origin: {
      country: 'Serbia',
      city: 'Novi Sad',
      region: 'Vojvodina',
      longitude: 19.8335,
      latitude: 45.2671,
    },
    ingredients: [
      { name: 'Ripe tomatoes', allergens: [], amount: 700, unit: 'G' },
      { name: 'Cooked butter beans', allergens: [], amount: 400, unit: 'G' },
      { name: 'Red onion', allergens: [], amount: 1, unit: 'PIECE' },
      { name: 'Olive oil', allergens: [], amount: 2, unit: 'TBSP' },
      { name: 'Smoked paprika', allergens: [], amount: 1, unit: 'TSP' },
      { name: 'Sour cream', allergens: ['MILK'], amount: 3, unit: 'TBSP' },
      { name: 'Seeded bread', allergens: ['GLUTEN', 'SESAME'], amount: 120, unit: 'G' },
      { name: 'Fresh parsley', allergens: [], amount: 15, unit: 'G' },
    ],
    steps: [
      {
        title: 'Get the vegetables ready',
        content: 'Heat the oven to 200°C. Cut the tomatoes into wedges and slice the onion into thin half-moons.',
        type: 'COOKING',
        has_image: true,
        duration: 10,
      },
      {
        title: 'Roast until sweet and jammy',
        content: 'Toss the tomatoes and onion with olive oil, smoked paprika, salt, and pepper. Roast in a wide dish until the edges are caramelised.',
        type: 'BAKING',
        has_image: true,
        duration: 30,
      },
      {
        title: 'Finish the stew',
        content: 'Fold in the butter beans and a splash of water. Return to the oven until hot, then finish with parsley and sour cream.',
        type: 'COOKING',
        has_image: false,
        duration: 10,
      },
    ],
  };

  protected readonly profilePictureUrl =
    `${API_URL}/users/${encodeURIComponent(this.recipe.author.username)}/profilePicture`;
  protected readonly isAuthor = computed(() => this.auth.username() === this.recipe.author.username);

  protected setRating(rating: number): void {
    this.selectedRating.set(rating);
  }

  protected stepImageUrl(stepIndex: number): string {
    if (this.unavailableStepImages().has(stepIndex)) {
      const sampleImages = [
        'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1200&q=80',
      ];

      return sampleImages[stepIndex] ?? this.coverImage;
    }

    return `${API_URL}/recipes/${this.recipeId}/stepImages/${stepIndex}`;
  }

  protected onStepImageError(stepIndex: number): void {
    this.unavailableStepImages.update(indices => new Set([...indices, stepIndex]));
  }

  protected readonly allergens = computed(() =>
    [...new Set(this.recipe.ingredients.flatMap(ingredient => ingredient.allergens))].sort(),
  );
  protected readonly uniqueIngredientCount = computed(() =>
    new Set(this.recipe.ingredients.map(ingredient => ingredient.name)).size,
  );
  protected readonly recipeTypesByKind = computed<Record<RecipeTypeKind, RecipeDetailType[]>>(() => ({
    MEAL: this.recipe.types.filter(type => type.kind === 'MEAL'),
    DISH: this.recipe.types.filter(type => type.kind === 'DISH'),
    DIET: this.recipe.types.filter(type => type.kind === 'DIET'),
  }));

}