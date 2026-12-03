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
  protected bio_hidden: boolean = true;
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
    this.bio = "Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo. Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt. Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit, sed quia non numquam eius modi tempora incidunt ut labore et dolore magnam aliquam quaerat voluptatem. Ut enim ad minima veniam, quis nostrum exercitationem ullam corporis suscipit laboriosam, nisi ut aliquid ex ea commodi consequatur? Quis autem vel eum iure reprehenderit qui in ea voluptate velit esse quam nihil molestiae consequatur, vel illum qui dolorem eum fugiat quo voluptas nulla pariatur?";
    this.recipeCount = this.testRecipes.length;

    this.loading = false;
  }
}
