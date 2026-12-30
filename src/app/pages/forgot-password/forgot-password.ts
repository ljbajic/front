import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthModal } from '../../shared/auth-modal/auth-modal';
import { AuthService } from '../../services/authService';

@Component({
	imports: [ReactiveFormsModule, RouterLink, AuthModal],
	selector: 'app-forgot-password',
	styleUrl: './forgot-password.scss',
	templateUrl: './forgot-password.html',
})
export class ForgotPassword {
	private readonly auth = inject(AuthService);

	protected readonly resetForm = new FormGroup({
		email: new FormControl('', {
			nonNullable: true,
			validators: [Validators.required, Validators.email],
		}),
	});

	protected shakeSubmit = false;
	protected errorMessage = '';
	protected successMessage = '';

	protected clearSubmitShake(): void {
		this.shakeSubmit = false;
	}

	protected submit(): void {
		this.errorMessage = '';
		this.successMessage = '';
		if (this.resetForm.invalid) {
			this.resetForm.markAllAsTouched();
			this.shakeSubmit = true;
			return;
		}

		this.auth.requestPasswordReset(this.resetForm.controls.email.value).subscribe({
			next: () => {
				this.successMessage = 'Ako nalog postoji, poslaćemo vam link za resetovanje lozinke.';
			},
			error: () => {
				this.errorMessage = 'Zahtev nije mogao da se pošalje. Pokušajte ponovo.';
			},
		});
	}
}