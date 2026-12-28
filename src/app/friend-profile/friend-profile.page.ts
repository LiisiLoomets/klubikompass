import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonBackButton,
  IonContent,
  IonButton,
  IonSpinner,
} from '@ionic/angular/standalone';
import { AvatarComponent } from '@app/components/avatar/avatar.component';
import { StatsCardsComponent } from '@app/components/stats-cards/stats-cards.component';
import { CheckInCardComponent } from '@app/components/check-in-card/check-in-card.component';
import { AuthService } from '@app/core/services/auth';
import { CheckInService, MyStats } from '@app/core/services/check-in';
import { FriendsService } from '@app/core/services/friends';
import { ProfileService } from '@app/core/services/profile';
import { CheckInPost } from '@app/models/check-in.model';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-friend-profile',
  templateUrl: './friend-profile.page.html',
  styleUrls: ['./friend-profile.page.scss'],
  standalone: true,
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonContent,
    IonButton,
    IonSpinner,
    AvatarComponent,
    StatsCardsComponent,
    CheckInCardComponent,
  ],
})
export class FriendProfilePage {
  userId = '';
  username = '';
  friendCount = 0;
  stats: MyStats = { total: 0, distinctPlaces: 0, thisMonth: 0, topPlaces: [] };
  posts: CheckInPost[] = [];
  avatarUrl: string | null = null;

  loading = true;
  loadingMore = false;
  hasMore = false;
  notFriend = false;
  errorMessage = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private checkInService: CheckInService,
    private friendsService: FriendsService,
    private profileService: ProfileService,
  ) {}

  ionViewWillEnter() {
    this.load();
  }

  private async load() {
    this.errorMessage = '';
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.router.navigateByUrl('/tabs/home', { replaceUrl: true });
      return;
    }

    try {
      // tapping your own name in the feed leads to your own profile tab
      const { data } = await this.authService.getUser();
      if (data.user?.id === id) {
        this.router.navigateByUrl('/tabs/profile', { replaceUrl: true });
        return;
      }

      this.userId = id;

      // the address can be typed in by hand, so the page checks the friendship itself
      if (!(await this.friendsService.isFriend(id))) {
        this.notFriend = true;
        return;
      }
      this.notFriend = false;

      const [profile, stats, friendCount, posts] = await Promise.all([
        this.profileService.getProfileOf(id),
        this.checkInService.getStatsOf(id),
        this.friendsService.getFriendCountOf(id),
        this.checkInService.getCheckInsOf(id, 0, PAGE_SIZE),
      ]);

      this.username = profile.username;
      this.username = profile.username;
      this.avatarUrl = profile.avatarUrl;
      this.stats = stats;
      this.friendCount = friendCount;
      this.posts = posts;
      this.hasMore = posts.length === PAGE_SIZE;
    } catch (err) {
      console.error('Failed to load friend profile:', err);
      this.errorMessage = 'Profiili laadimine ebaõnnestus';
    } finally {
      this.loading = false;
    }
  }

  async loadMore() {
    if (this.loadingMore) return;
    this.loadingMore = true;

    try {
      const next = await this.checkInService.getCheckInsOf(
        this.userId,
        this.posts.length,
        PAGE_SIZE,
      );
      this.posts = [...this.posts, ...next];
      this.hasMore = next.length === PAGE_SIZE;
    } catch (err) {
      console.error('Failed to load more check-ins:', err);
    } finally {
      this.loadingMore = false;
    }
  }
}
