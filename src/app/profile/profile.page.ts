import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonContent,
  IonButton,
  IonSpinner,
  AlertController,
  ToastController,
} from '@ionic/angular/standalone';
import { HeaderComponent } from '@app/components/header/header.component';
import { CheckInCardComponent } from '@app/components/check-in-card/check-in-card.component';
import { CheckInService, MyStats } from '@app/core/services/check-in';
import { FriendsService } from '@app/core/services/friends';
import { ProfileService } from '@app/core/services/profile';
import { CheckInPost } from '@app/models/check-in.model';
import { AvatarComponent } from '@app/components/avatar/avatar.component';
import { StatsCardsComponent } from '@app/components/stats-cards/stats-cards.component';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    IonButton,
    IonSpinner,
    RouterLink,
    HeaderComponent,
    CheckInCardComponent,
    AvatarComponent,
    StatsCardsComponent
],
})
export class ProfilePage {
  username = '';
  stats: MyStats = { total: 0, distinctPlaces: 0, thisMonth: 0, topPlaces: [] };
  checkIns: CheckInPost[] = [];
  friendCount = 0;
  incomingCount = 0;

  loading = true;
  loadingMore = false;
  hasMore = false;
  errorMessage = '';

  private loadedOnce = false;

  constructor(
    private alertController: AlertController,
    private toastController: ToastController,
    private checkInService: CheckInService,
    private friendsService: FriendsService,
    private profileService: ProfileService,
  ) {}

  ionViewWillEnter() {
    this.load();
  }

  private async load() {
    if (!this.loadedOnce) this.loading = true;
    this.errorMessage = '';

    try {
      const [username, stats, checkIns, friendCount, incomingCount] =
        await Promise.all([
          this.profileService.getMyUsername(),
          this.checkInService.getMyStats(),
          this.checkInService.getMyCheckIns(0, PAGE_SIZE),
          this.friendsService.getFriendCount().catch(() => 0),
          this.friendsService.getIncomingCount().catch(() => 0),
        ]);

      this.username = username;
      this.stats = stats;
      this.checkIns = checkIns;
      this.friendCount = friendCount;
      this.incomingCount = incomingCount;
      this.hasMore = checkIns.length === PAGE_SIZE;
      this.loadedOnce = true;
    } catch (err) {
      console.error('Failed to load profile:', err);
      this.errorMessage = 'Profiili laadimine ebaõnnestus';
    } finally {
      this.loading = false;
    }
  }

  async loadMore() {
    if (this.loadingMore) return;
    this.loadingMore = true;

    try {
      // continue after what is already on screen, so deleted posts don't shift the pages
      const next = await this.checkInService.getMyCheckIns(
        this.checkIns.length,
        PAGE_SIZE,
      );
      this.checkIns = [...this.checkIns, ...next];
      this.hasMore = next.length === PAGE_SIZE;
    } catch (err) {
      console.error('Failed to load more check-ins:', err);
    } finally {
      this.loadingMore = false;
    }
  }

  async onDelete(item: CheckInPost) {
    const alert = await this.alertController.create({
      header: 'Kustuta check-in?',
      message: `"${item.placeName}" kustutatakse jäädavalt.`,
      buttons: [
        { text: 'Tühista', role: 'cancel' },
        { text: 'Kustuta', role: 'destructive' },
      ],
    });
    await alert.present();

    const { role } = await alert.onDidDismiss();
    if (role !== 'destructive') return;

    try {
      await this.checkInService.deleteCheckIn(item.id);

      this.checkIns = this.checkIns.filter((c) => c.id !== item.id);
      this.stats = await this.checkInService.getMyStats();

      await this.showToast('Check-in kustutatud');
    } catch (err) {
      console.error('Failed to delete check-in:', err);
      await this.showToast('Kustutamine ebaõnnestus');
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
