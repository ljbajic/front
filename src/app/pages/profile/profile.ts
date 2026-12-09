import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { RecipeCard, type Recipe } from '../../shared/recipe-card/recipe-card';
import { AuthService } from '../../services/authService';
import { ProfileService } from '../../services/profileService';

@Component({
  imports: [RecipeCard],
  selector: 'app-profile',
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class UserProfile {
  private readonly profileService : ProfileService = inject(ProfileService);
  private readonly auth = inject(AuthService);

  protected readonly loggedInUsername = this.auth.username;

  protected readonly username = input.required<string>();
  protected readonly profilePictureUrl = signal<string | null>(null);
  protected readonly region = signal<string | null>(null);
  protected readonly bio = signal<string | null>(null);
  protected hideBio: boolean = true;
  protected readonly recipeCount: number | null = null;

  protected readonly popularRecipes = signal<Recipe[]>([]);
  protected readonly newestRecipes = signal<Recipe[]>([]);
  protected readonly favoriteRecipes = signal<Recipe[]>([]);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal('');

  constructor() {
    effect(onCleanup => {
      const username = this.username();
      this.loading.set(true);
      this.errorMessage.set('');
      this.region.set(null);
      this.bio.set(null);
      this.popularRecipes.set([]);
      this.newestRecipes.set([]);
      this.favoriteRecipes.set([]);

      const subscription = this.profileService.getProfile(username)
        .subscribe({
        next: profile => {
          this.profilePictureUrl.set(profile.image);
          this.region.set(profile.region);
          this.bio.set(profile.biography);
          this.popularRecipes.set(profile.popular);
          this.newestRecipes.set(profile.recent);
          this.favoriteRecipes.set(profile.favorite ?? []);
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set('Profil nije moguće učitati.');
          this.loading.set(false);
          // TODO: Preusmeriti na stranicu za grešku ?
        }
      });
      onCleanup(() => subscription.unsubscribe());
    });
  }
}
