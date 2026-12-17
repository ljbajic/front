import { Component, inject } from '@angular/core';
import { ReactiveFormsModule, FormControl, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthModal } from '../../shared/auth-modal/auth-modal';
import { AuthService, FormError } from '../../services/authService';

@Component({
	imports: [ReactiveFormsModule, RouterLink, AuthModal],
	selector: 'app-login',
	styleUrl: './login.scss',
	templateUrl: './login.html',
})
export class Login {
	private auth: AuthService = inject(AuthService);
	private router: Router = inject(Router);
	protected readonly loginForm: FormGroup = new FormGroup({
		email: new FormControl('', {
			nonNullable: true,
			validators: [Validators.required, Validators.email],
		}),
		password: new FormControl('', {
			nonNullable: true,
			validators: [Validators.required, Validators.minLength(6)],
		}),
	});

	protected showPassword: Boolean = false;
	protected shakeSubmit: Boolean = false;

	protected togglePasswordVisibility(): void {
		this.showPassword = !this.showPassword;
	}

	protected clearSubmitShake(): void {
		this.shakeSubmit = false;
	}

	protected submit(): void {
		if (this.loginForm.invalid) {
			this.loginForm.markAllAsTouched();
			this.shakeSubmit = true;
			return;
		}

		this.auth.login(this.loginForm.getRawValue())
			.subscribe({
				next: () => this.router.navigate(['/']),
				error: err => {
					this.shakeSubmit = true;
					const body = err.error as FormError | null;
					if (body != null) {
						if (body.errors['email']) {
							this.loginForm.get('email')?.setErrors({ [body.errors['email']]: true })
						}
						if (body.errors['password']) {
							this.loginForm.get('password')?.setErrors({ [body.errors['password']]: true })
						}
					}
					if (err.status === 401) {
						this.loginForm.get('password')?.setErrors({ "wrong": true })
					}
					this.loginForm.markAllAsTouched();
				}
			})

	}
}
