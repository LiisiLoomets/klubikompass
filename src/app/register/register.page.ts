import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonItem,
  IonInput,
  IonText,
  IonButton,
  IonCheckbox,
} from '@ionic/angular/standalone';
import { AuthService } from '@app/core/services/auth';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    CommonModule,
    FormsModule,
    IonItem,
    IonInput,
    IonText,
    IonButton,
    IonCheckbox,
    RouterLink,
  ],
})
export class RegisterPage {
  email = '';
  password = '';
  confirmPassword = '';
  username = '';
  errorMessage = '';
  loading = false;
  ageConfirmed = false;
  termsAccepted = false;

  constructor(
    private authService: AuthService,
    private router: Router,
  ) {}

  private isValidUsername(username: string): boolean {
    return /^[a-zA-Z0-9_]+$/.test(username);
  }

  async onRegister() {
    this.errorMessage = '';

    if (
      !this.email ||
      !this.password ||
      !this.confirmPassword ||
      !this.username
    ) {
      this.errorMessage = 'Palun täida kõik väljad';
      return;
    }

    if (this.username.length < 3 || this.username.length > 20) {
      this.errorMessage = 'Kasutajanimi peab olema 3–20 tähemärki pikk';
      return;
    }

    if (!this.isValidUsername(this.username)) {
      this.errorMessage =
        'Kasutajanimi tohib sisaldada ainult tähti, numbreid ja alakriipse';
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Paroolid ei kattu';
      return;
    }

    if (!this.ageConfirmed) {
      this.errorMessage = 'Kasutamiseks pead olema vähemalt 18-aastane';
      return;
    }

    this.loading = true;

    if (!this.ageConfirmed) {
      this.errorMessage = 'Kasutamiseks pead olema vähemalt 18-aastane';
      return;
    }
    
    if (!this.termsAccepted) {
      this.errorMessage = 'Palun nõustu tingimustega';
      return;
    }

    this.loading = true;

    const { data: available } = await this.authService.usernameAvailable(
      this.username,
    );
    if (available === false) {
      this.loading = false;
      this.errorMessage = 'Kasutajanimi on juba kasutusel';
      return;
    }

    const { error } = await this.authService.register(
      this.email,
      this.password,
      this.username,
    );
    this.loading = false;

    if (error) {
      console.error('Signup failed:', error.code, error.message);
      this.errorMessage = 'Registreerimine ebaõnnestus. Proovi uuesti.';
      return;
    }

    this.router.navigate(['/verify-email'], {
      queryParams: { email: this.email },
    });
  }

  goToLogin() {
    this.router.navigateByUrl('/login');
  }
}
