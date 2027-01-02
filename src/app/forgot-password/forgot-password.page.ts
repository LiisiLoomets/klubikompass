import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonContent,
  IonItem,
  IonInput,
  IonButton,
  IonText,
} from '@ionic/angular/standalone';
import { AuthService } from '@app/core/services/auth';
import { isValidPassword } from '@app/core/utils/validation';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.page.html',
  styleUrls: ['../login/login.page.scss'],
  imports: [
    FormsModule,
    RouterLink,
    IonContent,
    IonItem,
    IonInput,
    IonButton,
    IonText,
  ],
})
export class ForgotPasswordPage {
  email = '';
  code = '';
  password = '';
  sent = false;
  loading = false;
  message = '';

  private verified = false;

  constructor(
    private auth: AuthService,
    private router: Router,
  ) {}

  async sendCode() {
    this.loading = true;
    const { error } = await this.auth.sendPasswordReset(this.email.trim());
    this.loading = false;

    this.message = error ? 'Saatmine ebaõnnestus. Proovi veidi hiljem.' : '';
    this.sent = !error;
  }

  async save() {
    if (!isValidPassword(this.password)) {
      this.message = 'Vähemalt 8 märki, suur- ja väiketäht ning number';
      return;
    }
    this.loading = true;

    if (!this.verified) {
      const { error } = await this.auth.verifyRecovery(
        this.email.trim(),
        this.code.trim(),
      );
      if (error) {
        this.loading = false;
        this.message = 'Vale või aegunud kood';
        return;
      }
      this.verified = true;
    }

    const { error } = await this.auth.updatePassword(this.password);
    this.loading = false;

    if (error) {
      this.message = 'Parooli ei saanud muuta. Vali teine parool.';
      return;
    }
    this.verified = false;
    this.router.navigateByUrl('/', { replaceUrl: true });
  }

  async ionViewWillLeave() {
    if (this.verified) {
      this.verified = false;
      await this.auth.logout();
    }
    this.sent = false;
    this.code = this.password = this.message = '';
  }
}
