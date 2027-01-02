import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonBackButton,
  IonContent,
  IonItem,
  IonInput,
  IonButton,
  IonText,
  AlertController,
  ToastController,
} from '@ionic/angular/standalone';
import { Preferences } from '@capacitor/preferences';
import { ProfileService } from '@app/core/services/profile';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.page.html',
  styleUrls: ['./settings.page.scss'],
  standalone: true,
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonContent,
    IonItem,
    IonInput,
    IonButton,
    IonText,
  ],
})
export class SettingsPage {
  username = '';
  newUsername = '';
  saving = false;
  deleting = false;
  errorMessage = '';

  constructor(
    private profileService: ProfileService,
    private router: Router,
    private alertController: AlertController,
    private toastController: ToastController,
  ) {}

  async ionViewWillEnter() {
    this.errorMessage = '';
    const profile = await this.profileService.getMyProfile();
    this.username = profile.username;
    this.newUsername = profile.username;
  }

  async saveUsername() {
    this.errorMessage = '';
    const name = this.newUsername.trim();

    if (name.length < 3 || name.length > 20) {
      this.errorMessage = 'Kasutajanimi peab olema 3–20 tähemärki pikk';
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(name)) {
      this.errorMessage =
        'Kasutajanimi tohib sisaldada ainult tähti, numbreid ja alakriipse';
      return;
    }

    this.saving = true;

    try {
      if ((await this.profileService.changeUsername(name)) === 'taken') {
        this.errorMessage = 'Kasutajanimi on juba kasutusel';
        return;
      }

      this.username = name;
      this.newUsername = name;
      await this.showToast('Kasutajanimi muudetud');
    } catch (err) {
      console.error('Username change failed:', err);
      this.errorMessage = 'Muutmine ebaõnnestus. Proovi uuesti.';
    } finally {
      this.saving = false;
    }
  }

  async deleteAccount() {
    const alert = await this.alertController.create({
      header: 'Kustuta konto?',
      message:
        "Su check-in'id, pildid, bucket list ja sõbrad kustutatakse jäädavalt. Kinnitamiseks kirjuta oma kasutajanimi.",
      inputs: [{ name: 'confirm', type: 'text', placeholder: this.username }],
      buttons: [
        { text: 'Tühista', role: 'cancel' },
        { text: 'Kustuta', role: 'destructive' },
      ],
    });
    await alert.present();

    const { role, data } = await alert.onDidDismiss();
    if (role !== 'destructive') return;

    if (data?.values?.confirm?.trim() !== this.username) {
      await this.showToast('Kasutajanimi ei klapi');
      return;
    }

    this.deleting = true;

    try {
      await this.profileService.deleteMyAccount();
      await Preferences.remove({ key: 'recommendedPlace' });
      this.router.navigateByUrl('/login', { replaceUrl: true });
    } catch (err) {
      console.error('Account deletion failed:', err);
      await this.showToast('Konto kustutamine ebaõnnestus');
    } finally {
      this.deleting = false;
    }
  }

  private async showToast(message: string) {
    const toast = await this.toastController.create({
      message,
      duration: 2000,
      position: 'bottom',
    });
    await toast.present();
  }
}
