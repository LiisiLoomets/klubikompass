import { Component } from '@angular/core';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonBackButton,
  IonContent,
  IonSearchbar,
  IonButton,
  IonSpinner,
  AlertController,
  ToastController,
} from '@ionic/angular/standalone';
import {
  FriendsOverview,
  FriendsService,
  PersonWithRelation,
} from '@app/core/services/friends';
import { AvatarComponent } from '@app/components/avatar/avatar.component';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-friends',
  templateUrl: './friends.page.html',
  styleUrls: ['./friends.page.scss'],
  standalone: true,
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonContent,
    IonSearchbar,
    IonButton,
    IonSpinner,
    AvatarComponent,
    RouterLink
],
})
export class FriendsPage {
  overview: FriendsOverview = { friends: [], incoming: [], outgoing: [] };
  results: PersonWithRelation[] = [];

  query = '';
  loading = true;
  searching = false;
  busy = false;

  private searchSeq = 0;
  private loadedOnce = false;

  constructor(
    private friendsService: FriendsService,
    private alertController: AlertController,
    private toastController: ToastController,
  ) {}

  async ionViewWillEnter() {
    if (!this.loadedOnce) this.loading = true;

    try {
      await this.refresh();
      this.loadedOnce = true;
    } catch (err) {
      console.error('Failed to load friends:', err);
      await this.showToast('Sõprade laadimine ebaõnnestus');
    } finally {
      this.loading = false;
    }
  }

  async onSearch(value: string | null | undefined) {
    this.query = value ?? '';

    if (this.query.trim().length < 2) {
      this.results = [];
      this.searching = false;
      return;
    }

    // an older, slower search must not overwrite a newer one
    const seq = ++this.searchSeq;
    this.searching = true;

    try {
      const results = await this.friendsService.searchUsers(this.query);
      if (seq === this.searchSeq) this.results = results;
    } catch (err) {
      console.error('Search failed:', err);
      if (seq === this.searchSeq) this.results = [];
    } finally {
      if (seq === this.searchSeq) this.searching = false;
    }
  }

  send(person: PersonWithRelation) {
    return this.run(
      () => this.friendsService.sendRequest(person.id),
      'Päringut ei saanud saata',
    );
  }

  accept(friendshipId: string) {
    return this.run(
      () => this.friendsService.acceptRequest(friendshipId),
      'Päringut ei saanud kinnitada',
    );
  }

  // declines an incoming request or cancels one I sent
  remove(friendshipId: string) {
    return this.run(
      () => this.friendsService.removeFriendship(friendshipId),
      'Toiming ebaõnnestus',
    );
  }

  async removeFriend(friend: { friendshipId: string; username: string }) {
    const alert = await this.alertController.create({
      header: 'Eemalda sõber?',
      message: `${friend.username} eemaldatakse su sõprade hulgast.`,
      buttons: [
        { text: 'Tühista', role: 'cancel' },
        { text: 'Eemalda', role: 'destructive' },
      ],
    });
    await alert.present();

    const { role } = await alert.onDidDismiss();
    if (role !== 'destructive') return;

    await this.remove(friend.friendshipId);
  }

  private async run(action: () => Promise<void>, errorText: string) {
    if (this.busy) return;
    this.busy = true;

    try {
      await action();
    } catch (err) {
      console.error(err);
      await this.showToast(errorText);
    }

    // refresh in both cases, since the other person may have acted in the meantime
    try {
      await this.refresh();
    } catch (err) {
      console.error('Refresh failed:', err);
    } finally {
      this.busy = false;
    }
  }

  private async refresh() {
    this.overview = await this.friendsService.getOverview();

    if (this.query.trim().length >= 2) {
      this.results = await this.friendsService.searchUsers(this.query);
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
