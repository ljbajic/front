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
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthModal } from '../../shared/auth-modal/auth-modal';
import { AuthService } from '../../services/authService';

@Component({
	imports: [ReactiveFormsModule, RouterLink, AuthModal],
	selector: 'app-reset-password',
	styleUrl: './reset-password.scss',
	templateUrl: './reset-password.html',
})
export class ResetPassword {
	private readonly auth = inject(AuthService);
	private readonly route = inject(ActivatedRoute);
	protected readonly token = this.route.snapshot.queryParamMap.get('token');
	private readonly passwordsMatch: ValidatorFn = (
		control: AbstractControl,
	): ValidationErrors | null => {
		const password = control.get('newPassword')?.value;
		const confirmation = control.get('confirmPassword')?.value;
		return confirmation && password !== confirmation ? { passwordMismatch: true } : null;
	};

	protected readonly resetForm = new FormGroup(
		{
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
		if (!this.token) {
			this.errorMessage = 'Link za resetovanje nije ispravan ili je istekao.';
			return;
		}
		if (this.resetForm.invalid) {
			this.resetForm.markAllAsTouched();
			this.shakeSubmit = true;
			return;
		}

		this.auth.resetPassword(this.token, this.resetForm.controls.newPassword.value).subscribe({
			next: () => {
				this.resetForm.reset();
				this.successMessage = 'Lozinka je uspešno promenjena.';
			},
			error: () => {
				this.errorMessage = 'Link za resetovanje nije ispravan ili je istekao.';
			},
		});
	}
}