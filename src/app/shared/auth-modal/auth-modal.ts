import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-auth-modal',
  styleUrl: './auth-modal.scss',
  templateUrl: './auth-modal.html',
})
export class AuthModal {
  @Input({ required: true }) title = '';
}