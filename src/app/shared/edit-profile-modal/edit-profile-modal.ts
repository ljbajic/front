import { Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { ProfileService } from '../../services/profileService';

@Component({
  selector: 'app-edit-profile-modal',
  templateUrl: './edit-profile-modal.html',
  styleUrl: './edit-profile-modal.scss',
})
export class EditProfileModal {
	@Input({ required: true }) username = '';
  @Output() closed = new EventEmitter<void>();

	protected profileService: ProfileService = inject(ProfileService);

  protected profilePictureName: string | null = null;
  protected profilePictureError: string | null = null;

  protected close(): void {
    this.profilePictureName = null;
    this.profilePictureError = null;
    this.closed.emit();
  }

  protected save(): void {
		this.profileService.save();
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
      this.profilePictureError = 'Slika mora biti manja od 5MB.';
      return;
    }

    this.profilePictureName = file.name;

  }
}
