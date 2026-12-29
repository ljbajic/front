import { Component, effect, inject, input, signal } from '@angular/core';
import { RecipeCard, type Recipe } from '../../shared/recipe-card/recipe-card';
import { ContentReportModal } from '../../shared/content-report-modal/content-report-modal';
import { AuthService } from '../../services/authService';
import { ProfileService } from '../../services/profileService';

@Component({
  imports: [ContentReportModal, RecipeCard],
  selector: 'app-profile',
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class UserProfile {
  private readonly profileService : ProfileService = inject(ProfileService);
  private readonly auth = inject(AuthService);

  protected readonly loggedInUsername = this.auth.username;

  protected readonly username = input.required<string>();
  protected readonly region = signal<string | null>(null);
  protected readonly bio = signal<string | null>(null);
  protected hideBio: boolean = true;
  protected readonly recipeCount = signal<number | null>(null);

  protected readonly popularRecipes = signal<Recipe[]>([]);
  protected readonly newestRecipes = signal<Recipe[]>([]);
  protected readonly favoriteRecipes = signal<Recipe[]>([]);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal('');

  protected readonly profileId = signal<number | null>(null);
  protected readonly reportOpen = signal(false);
  protected readonly reportSubmitted = signal(false);

  protected canReportProfilePhoto(): boolean {
    const loggedInUsername = this.loggedInUsername();

    return Boolean(
      loggedInUsername &&
      loggedInUsername !== this.username() &&
      this.profileId() !== null
    );
  }

  protected openPhotoReport(): void {
    this.reportSubmitted.set(false);
    this.reportOpen.set(true);
  }

  protected closePhotoReport(): void {
    this.reportOpen.set(false);
  }

  protected photoReportSubmitted(): void {
    this.reportOpen.set(false);
    this.reportSubmitted.set(true);
  }

  constructor() {
    effect(onCleanup => {
      const username = this.username();
      this.loading.set(true);
      this.errorMessage.set('');
      this.region.set(null);
      this.bio.set(null);
      this.recipeCount.set(null);
      this.popularRecipes.set([]);
      this.newestRecipes.set([]);
      this.favoriteRecipes.set([]);
      this.profileId.set(null);

      const subscription = this.profileService.getProfile(username)
        .subscribe({
        next: profile => {
          this.profileId.set(profile.id ?? null);
          this.region.set(profile.region);
          this.bio.set(profile.biography);
          this.recipeCount.set(profile.recipeCount ?? null)
          this.popularRecipes.set(profile.popular ?? []);
          this.newestRecipes.set(profile.recent ?? []);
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
