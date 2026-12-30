import { DatePipe, TitleCasePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, catchError, distinctUntilChanged, map, switchMap, tap } from 'rxjs';
import { API_URL } from '../../services/api';
import { AuthService } from '../../services/authService';
import { RecipeStepType, RecipeTypeKind } from '../../services/recipe-editor.api';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { ContentReportModal } from '../../shared/content-report-modal/content-report-modal';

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
  id?: number;
  name: string;
  kind: RecipeTypeKind;
};

interface RecipeOrigin {
  country?: string | null;
  city?: string | null;
  region?: string | null;
  longitude?: number | null;
  latitude?: number | null;
}

interface RecipeDetailApiResponse {
  title: string;
  description?: string | null;
  derivedFrom: {
    id: number;
    title: string;
    author: string;
  } | null;
  author: RecipeDetailData['author'];
  rating: number;
  isFavorite?: boolean;
  dinerCount: number | null;
  creationDate: string;
  hasDerivations: boolean;
  types: RecipeDetailType[];
  totalDuration: number;
  origin?: RecipeOrigin | null;
  ingredients: RecipeDetailIngredient[];
  steps: Array<Omit<RecipeDetailStep, 'has_image'> & { hasImage: boolean }>;
}

interface RecipeDetailData {
  title: string;
  description?: string | null;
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
  diner_count: number | null;
  creation_date: string;
  has_derivations: boolean;
  types: RecipeDetailType[];
  total_duration: number;
  origin: RecipeOrigin;
  ingredients: RecipeDetailIngredient[];
  steps: RecipeDetailStep[];
}

@Component({
  imports: [ConfirmDialog, ContentReportModal, DatePipe, RouterLink, TitleCasePipe],
  selector: 'app-recipe-detail',
  templateUrl: './recipe-detail.html',
  styleUrl: './recipe-detail.scss',
})
export class RecipeDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recipeId = signal('1');
  protected readonly auth = inject(AuthService);
  protected readonly recipe = signal<RecipeDetailData | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly ratingStars = [1, 2, 3, 4, 5];
  protected readonly selectedRating = signal(0);
  protected readonly isFavorite = signal(false);
  protected readonly reportOpen = signal(false);
  protected readonly reportSubmitted = signal(false);
  protected readonly deleteDialogOpen = signal(false);
  protected readonly deleting = signal(false);
  protected readonly deleteError = signal(false);
  protected readonly deleteSucceeded = signal(false);
  protected readonly reportTargetId = computed(() => Number(this.recipeId()));
  protected readonly recipeTypeKinds: RecipeTypeKind[] = ['MEAL', 'DISH', 'DIET'];

  constructor() {
    this.route.paramMap.pipe(
      map(params => params.get('id') ?? '1'),
      distinctUntilChanged(),
      tap(id => {
        this.recipeId.set(id);
        this.loading.set(true);
        this.loadError.set(false);
        this.recipe.set(null);
        this.isFavorite.set(false);
        this.reportOpen.set(false);
        this.reportSubmitted.set(false);
      }),
      switchMap(id => this.http.get<RecipeDetailApiResponse>(`${API_URL}/recipes/${id}`).pipe(
        catchError(() => {
          this.loading.set(false);
          this.loadError.set(true);
          return EMPTY;
        }),
      )),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(response => {
      this.recipe.set(this.toRecipeDetailData(response));
      this.isFavorite.set(response.isFavorite ?? false);
      this.loading.set(false);
    });
  }

  private toRecipeDetailData(response: RecipeDetailApiResponse): RecipeDetailData {
    return {
      title: response.title,
      description: response.description ?? null,
      derived_from: response.derivedFrom ?? undefined,
      author: response.author,
      rating: response.rating,
      diner_count: response.dinerCount,
      creation_date: response.creationDate,
      has_derivations: response.hasDerivations,
      types: response.types,
      total_duration: response.totalDuration,
      origin: response.origin ?? {},
      ingredients: response.ingredients,
      steps: response.steps.map(({ hasImage, ...step }) => ({
        ...step,
        has_image: hasImage,
      })),
    };
  }

  protected readonly isAuthor = computed(() => {
    const recipe = this.recipe();
    return recipe !== null && this.auth.username() === recipe.author.username;
  });

  protected profileUrl(username: string): string {
    return `/profile/${encodeURIComponent(username)}`;
  }

  protected profilePictureUrl(username: string): string {
    return `${API_URL}/users/${encodeURIComponent(username)}/profilePicture`;
  }

  protected setRating(rating: number): void {
    this.selectedRating.set(rating);
  }

  protected makeFavorite(): void {
    this.http.put<void>(`${API_URL}/recipes/${this.recipeId()}/favorite`, null)
    .subscribe(
      {
        next: () => {},
        error: () => { 
          this.isFavorite.set(false);
        }
      }
    )
  }

  protected removeFavorite(): void {
    this.http.delete<void>(`${API_URL}/recipes/${this.recipeId()}/favorite`)
    .subscribe(
      {
        next: () => {},
        error: () => {
          this.isFavorite.set(true);
        }
      }
    )
  }

  protected toggleFavorite(): void {
    if (this.isFavorite()) {
      this.removeFavorite()
    } else {
      this.makeFavorite()
    }
    this.isFavorite.update(isFavorite => !isFavorite);
  }

  protected openRecipeReport(): void {
    this.reportSubmitted.set(false);
    this.reportOpen.set(true);
  }

  protected closeRecipeReport(): void {
    this.reportOpen.set(false);
  }

  protected recipeReportSubmitted(): void {
    this.reportOpen.set(false);
    this.reportSubmitted.set(true);
  }

  protected openDeleteDialog(): void {
    this.deleteError.set(false);
    this.deleteSucceeded.set(false);
    this.deleteDialogOpen.set(true);
  }

  protected closeDeleteDialog(): void {
    if (!this.deleting()) {
      this.deleteDialogOpen.set(false);
    }
  }

  protected deleteRecipe(): void {
    if (this.deleting()) {
      return;
    }

    this.deleting.set(true);
    this.deleteError.set(false);
    this.http.delete<void>(`${API_URL}/recipes/${this.recipeId()}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteSucceeded.set(true);
      },
      error: () => {
        this.deleting.set(false);
        this.deleteError.set(true);
      },
      });
  }

  protected goHome(): void {
    this.deleteDialogOpen.set(false);
    void this.router.navigate(['/']);
  }

  protected goEdit(): void {
    void this.router.navigate(['/recipes', this.recipeId(), 'edit']);
  }

  protected headerImageUrl(): string {
    return `${API_URL}/recipes/${this.recipeId()}/headerImage`;
  }

  protected stepImageUrl(stepIndex: number): string {
    return `${API_URL}/recipes/${this.recipeId()}/stepImages/${stepIndex}`;
  }

  protected readonly allergens = computed(() => {
    const recipe = this.recipe();
    return recipe
      ? [...new Set(recipe.ingredients.flatMap(ingredient => ingredient.allergens))].sort()
      : [];
  });
  protected readonly uniqueIngredientCount = computed(() =>
    new Set((this.recipe()?.ingredients ?? []).map(ingredient => ingredient.name)).size,
  );
  protected readonly originLocation = computed(() => {
    const origin = this.recipe()?.origin;
    const parts = [origin?.city, origin?.region, origin?.country]
      .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
      .map(part => part.trim());

    return parts.length > 0 ? parts.join(', ') : null;
  });
  protected readonly recipeTypesByKind = computed<Record<RecipeTypeKind, RecipeDetailType[]>>(() => {
    const types = this.recipe()?.types ?? [];
    return {
      MEAL: types.filter(type => type.kind === 'MEAL'),
      DISH: types.filter(type => type.kind === 'DISH'),
      DIET: types.filter(type => type.kind === 'DIET'),
    };
  });

}