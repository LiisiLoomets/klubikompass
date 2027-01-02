import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonContent,
  IonItem,
  IonInput,
  IonButton,
  IonText,
} from '@ionic/angular/standalone';
import { AuthService } from '@app/core/services/auth';

@Component({
  selector: 'app-verify-email',
  templateUrl: './verify-email.page.html',
  styleUrls: ['../login/login.page.scss'],
  imports: [FormsModule, IonContent, IonItem, IonInput, IonButton, IonText],
})
export class VerifyEmailPage {
  email = '';
  code = '';
  message = '';
  loading = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private auth: AuthService,
  ) {}

  ionViewWillEnter() {
    this.email = this.route.snapshot.queryParamMap.get('email') ?? '';
    this.code = '';
    this.message = '';
  }

  async verify() {
    this.loading = true;
    const { error } = await this.auth.verifyEmail(this.email, this.code.trim());
    this.loading = false;

    if (error) {
      this.message = 'Vale või aegunud kood';
      return;
    }
    this.router.navigateByUrl('/', { replaceUrl: true });
  }

  async resend() {
    const { error } = await this.auth.resendCode(this.email);
    this.message = error ? 'Oota veidi ja proovi uuesti' : 'Uus kood saadetud';
  }
}
