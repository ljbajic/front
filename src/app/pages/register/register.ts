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

@Component({
  imports: [ReactiveFormsModule, RouterLink, AuthModal],
  selector: 'app-register',
  styleUrl: './register.scss',
  templateUrl: './register.html',
})
export class Register {
  private readonly router = inject(Router);

  private readonly passwordsMatch: ValidatorFn = (
    control: AbstractControl,
  ): ValidationErrors | null => {
    const password = control.get('password')?.value;
    const confirmation = control.get('confirmPassword')?.value;
    return confirmation && password !== confirmation ? { passwordMismatch: true } : null;
  };

  protected readonly registerForm = new FormGroup(
    {
      username: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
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

  protected showPassword = false;
  protected shakeSubmit = false;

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

    this.router.navigate(['/']);
  }
}