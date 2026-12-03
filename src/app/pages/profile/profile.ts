import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { RecipeCard, type Recipe } from '../../shared/recipe-card/recipe-card';
import { AuthService } from '../../services/authService';

@Component({
  imports: [RecipeCard],
  selector: 'app-profile',
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class UserProfile {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  protected readonly loggedInUsername = this.auth.username;

  protected readonly username = input.required<string>();
  protected readonly profilePictureUrl: string | null = null;
  protected readonly region: string | null = null;
  protected readonly bio: string | null = null;
  protected readonly recipeCount: number | null = null;

  protected popularRecipes: Recipe[] = [];
  protected newestRecipes: Recipe[] = [];
  protected favoriteRecipes: Recipe[] = [];
  protected loading = true;
  protected errorMessage = '';

  private readonly testRecipes: Recipe[] = [
    { id: 1, name: 'Brzinski cimbur', averageRating: 5.0 },
    { id: 2, name: 'Djulbastija s teletinom', averageRating: 4.5 },
  ];

  constructor() {
    this.popularRecipes = this.testRecipes;
    this.newestRecipes = this.testRecipes;
    this.favoriteRecipes = this.testRecipes;
    this.profilePictureUrl = "https://i.pinimg.com/736x/f6/6e/b8/f66eb8ad6b45ee22886bb259bfb2c707.jpg";
    this.region = "Srbija";
    this.bio = "Neka biografija";
    this.recipeCount = this.testRecipes.length;

    this.loading = false;
  }
}
