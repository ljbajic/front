import { Component, DestroyRef, ElementRef, EventEmitter, inject, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ProfileService } from '../../services/profileService';
import type { FormError } from '../../services/authService';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';

@Component({
  imports: [ReactiveFormsModule, RouterLink, ConfirmDialog],
  selector: 'app-edit-profile-modal',
  templateUrl: './edit-profile-modal.html',
  styleUrl: './edit-profile-modal.scss',
})
export class EditProfileModal implements OnInit {
	@Input({ required: true }) username = '';
  @Output() closed = new EventEmitter<void>();

	protected profileService: ProfileService = inject(ProfileService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly profileForm = new FormGroup({
    username: new FormControl({ value: '', disabled: true }, { nonNullable: true }),
    region: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(64)] }),
    biography: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(1024)] }),
  });

  protected profilePictureName: string | null = null;
  protected profilePictureError: string | null = null;
  protected deleteConfirmationOpen = false;

  @ViewChild('profilePictureInput') private profilePictureInput?: ElementRef<HTMLInputElement>;

  ngOnInit(): void {
    this.profileForm.controls.username.setValue(this.username);
    this.profileService.getProfile(this.username)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(profile => {
        this.profileForm.patchValue({
          region: profile.region,
          biography: profile.biography,
        });
      });
  }

  protected close(): void {
    this.profilePictureName = null;
    this.profilePictureError = null;
    this.closed.emit();
  }

  protected save(): void {
    const { username, region, biography } = this.profileForm.getRawValue();
    this.profileService.save({ username, region, biography })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: err => {
          const body = err.error as FormError | null;
          if (body?.errors['region']) {
            this.profileForm.controls.region.setErrors({ [body.errors['region']]: true });
            this.profileForm.controls.region.markAsTouched();
          }
          if (body?.errors['biography']) {
            this.profileForm.controls.biography.setErrors({ [body.errors['biography']]: true });
            this.profileForm.controls.biography.markAsTouched();
          }
        },
      });
  }

  protected deletePfp(): void {
    this.deleteConfirmationOpen = true;
  }

  protected confirmDeletePfp(): void {
    this.profileService.deleteProfilePicture(this.username)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .pipe(finalize(() => {
        this.deleteConfirmationOpen = false;
      }))
      .subscribe({
        next: () => {
          if (this.profilePictureInput) {
            this.profilePictureInput.nativeElement.value = '';
          }
          this.profilePictureName = null;
          this.profilePictureError = null;
        },
        error: () => {
          this.profilePictureError = 'Profilnu sliku nije moguće obrisati.';
        },
      });
  }

  protected cancelDeletePfp(): void {
    this.deleteConfirmationOpen = false;
  }

  protected onProfilePictureSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.profilePictureError = null;

    if (!file) {
      this.profilePictureName = null;
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      input.value = '';
      this.profilePictureName = null;
      this.profilePictureError = 'Slika mora biti manja od 5 MB.';
      return;
    }

    this.profilePictureName = file.name;
    this.profileService.uploadProfilePicture(this.username, file)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: () => {
          this.profilePictureError = 'Profilnu sliku nije moguće otpremiti.';
        },
      });
  }
}
