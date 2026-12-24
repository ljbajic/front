import { Component, effect, inject, input, signal } from '@angular/core';
import { RecipeCard, type Recipe } from '../../shared/recipe-card/recipe-card';
import { AuthService } from '../../services/authService';
import { ProfileService } from '../../services/profileService';
import { FormsModule } from '@angular/forms';
import { ContentReportService } from '../../services/content-report.service';

@Component({
  imports: [FormsModule, RecipeCard],
  selector: 'app-profile',
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class UserProfile {
  private readonly profileService : ProfileService = inject(ProfileService);
  private readonly auth = inject(AuthService);
  private readonly contentReportService = inject(ContentReportService);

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
  protected reportReason = '';
  protected readonly reportSubmitting = signal(false);
  protected readonly reportError = signal('');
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
    this.reportReason = ''
    this.reportError.set('');
    this.reportSubmitted.set(false);
    this.reportOpen.set(true);
  }

  protected closePhotoReport(): void {
    if (!this.reportSubmitting()) {
      this.reportOpen.set(false);
      this.reportError.set('');
    }
  }

  protected submitPhotoReport(): void {
    const targetId = this.profileId();
    const reason = this.reportReason.trim();

    if (targetId === null || !reason) {
      this.reportError.set('Please enter a reason for the report.');
      return;
    }

    this.reportSubmitting.set(true);
    this.reportError.set('');

    this.contentReportService.createReport({
      targetType: 'PHOTO',
      targetId,
      reason,
    }).subscribe({
      next: () => {
        this.reportSubmitting.set(false);
        this.reportOpen.set(false);
        this.reportSubmitted.set(true);
        this.reportReason = ''
      },
      error: () => {
        this.reportSubmitting.set(false);
        this.reportError.set('Could not submit the report. Please try again.');
      },
    });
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
