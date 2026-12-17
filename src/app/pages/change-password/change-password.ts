import { Component, inject } from '@angular/core';
import {
	AbstractControl,
	FormControl,
	FormGroup,
	ReactiveFormsModule,
	ValidationErrors,
	ValidatorFn,
	Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthModal } from '../../shared/auth-modal/auth-modal';
import { AuthService, FormError } from '../../services/authService';

@Component({
	imports: [ReactiveFormsModule, RouterLink, AuthModal],
	selector: 'app-change-password',
	styleUrl: './change-password.scss',
	templateUrl: './change-password.html',
})
export class ChangePassword {
	private readonly auth = inject(AuthService);
	private readonly passwordsMatch: ValidatorFn = (
		control: AbstractControl,
	): ValidationErrors | null => {
		const newPassword = control.get('newPassword')?.value;
		const confirmation = control.get('confirmPassword')?.value;
		return confirmation && newPassword !== confirmation ? { passwordMismatch: true } : null;
	};

	protected readonly passwordForm = new FormGroup(
		{
			currentPassword: new FormControl('', {
				nonNullable: true,
				validators: [Validators.required, Validators.minLength(6)],
			}),
			newPassword: new FormControl('', {
				nonNullable: true,
				validators: [Validators.required, Validators.minLength(6)],
			}),
			confirmPassword: new FormControl('', {
				nonNullable: true,
				validators: [Validators.required],
			}),
			},
			{ validators: this.passwordsMatch },
		);

	protected showPasswords = false;
	protected shakeSubmit = false;
	protected errorMessage = '';
	protected successMessage = '';

	protected togglePasswordVisibility(): void {
		this.showPasswords = !this.showPasswords;
	}

	protected clearSubmitShake(): void {
		this.shakeSubmit = false;
	}

	protected submit(): void {
		this.errorMessage = '';
		this.successMessage = '';
		if (this.passwordForm.invalid) {
			this.passwordForm.markAllAsTouched();
			this.shakeSubmit = true;
			return;
		}

		const { currentPassword, newPassword } = this.passwordForm.getRawValue();
		this.auth.changePassword({ currentPassword, newPassword }).subscribe({
			next: () => {
				this.passwordForm.reset();
				this.successMessage = 'Lozinka je uspešno promenjena.';
			},
			error: err => {
				this.shakeSubmit = true;
				const body = err.error as FormError | null;
				if (body?.errors['currentPassword']) {
					this.passwordForm.controls.currentPassword.setErrors({ [body.errors['currentPassword']]: true });
				}
				if (body?.errors['newPassword']) {
					this.passwordForm.controls.newPassword.setErrors({ [body.errors['newPassword']]: true });
				}
				if (err.status === 401) {
					this.passwordForm.controls.currentPassword.setErrors({ incorrect: true });
				}
				this.passwordForm.markAllAsTouched();
				this.errorMessage = 'Lozinku nije moguće promeniti.';
			},
		});
	}
}