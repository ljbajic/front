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
import { Router, RouterLink } from '@angular/router';
import { AuthModal } from '../../shared/auth-modal/auth-modal';
import { AuthService, FormError } from '../../services/authService';

@Component({
	imports: [ReactiveFormsModule, RouterLink, AuthModal],
	selector: 'app-register',
	styleUrl: './register.scss',
	templateUrl: './register.html',
})
export class Register {
	private auth: AuthService = inject(AuthService);
	private readonly router: Router = inject(Router);
	private readonly passwordsMatch: ValidatorFn = (
		control: AbstractControl,
	): ValidationErrors | null => {
		const password = control.get('password')?.value;
		const confirmation = control.get('confirmPassword')?.value;
		return confirmation && password !== confirmation ? { passwordMismatch: true } : null;
	};

	protected readonly registerForm: FormGroup = new FormGroup(
		{
			username: new FormControl('', {
				nonNullable: true,
				validators: [Validators.required, Validators.minLength(3), Validators.maxLength(30), Validators.pattern("[a-zA-Z_0-9]*")],
			}),
			email: new FormControl('', {
				nonNullable: true,
				validators: [Validators.required, Validators.email],
			}),
			password: new FormControl('', {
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

	protected showPassword: Boolean = false;
	protected shakeSubmit: Boolean = false;

	protected togglePasswordVisibility(): void {
		this.showPassword = !this.showPassword;
	}

	protected clearSubmitShake(): void {
		this.shakeSubmit = false;
	}

	protected submit(): void {
		if (this.registerForm.invalid) {
			this.registerForm.markAllAsTouched();
			this.shakeSubmit = true;
			return;
		}

		this.auth.register(this.registerForm.getRawValue())
			.subscribe({
				next: () => this.router.navigate(['/']),
				error: err => {
					this.shakeSubmit = true;
					const body = err.error as FormError | null;
					if (body != null) {
						if (body.errors['email']) {
							this.registerForm.get('email')?.setErrors({ [body.errors['email']]: true })
						}
						if (body.errors['password']) {
							this.registerForm.get('password')?.setErrors({ [body.errors['password']]: true })
						}
					}
					if (err.status === 401) {
						this.registerForm.get('password')?.setErrors({ "bad": true })
					}
				}
			})
	}
}