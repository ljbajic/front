import { Component, inject } from '@angular/core';
import { ReactiveFormsModule, FormControl, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthModal } from '../../shared/auth-modal/auth-modal';

@Component({
  imports: [ReactiveFormsModule, RouterLink, AuthModal],
  selector: 'app-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login {
  private router = inject(Router);
  protected readonly loginForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(6)],
    }),
  });

  protected submitted = false;
  protected showPassword = false;
  protected loginMessage = '';
  protected shakeSubmit = false;

  protected togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  protected clearSubmitShake(): void {
    this.shakeSubmit = false;
  }

  protected submit(): void {
    this.submitted = true;
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.shakeSubmit = true;
      return;
    }
    // Logovanje
    this.router.navigate(['/']);
  }
}
