import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonSpinner } from '@ionic/angular/standalone';
import { CheckInCardComponent } from '@app/components/check-in-card/check-in-card.component';
import { CheckInService } from '@app/core/services/check-in';
import { FriendsService } from '@app/core/services/friends';
import { CheckInPost } from '@app/models/check-in.model';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-feed',
  templateUrl: './feed.component.html',
  styleUrls: ['./feed.component.scss'],
  standalone: true,
  imports: [RouterLink, IonButton, IonSpinner, CheckInCardComponent],
})
export class FeedComponent implements OnInit {
  posts: CheckInPost[] = [];
  friendCount = 0;

  loading = true;
  loadingMore = false;
  hasMore = false;
  errorMessage = '';

  private refreshing = false;

  constructor(
    private checkInService: CheckInService,
    private friendsService: FriendsService,
  ) {}

  ngOnInit() {
    this.refresh();
  }

  async refresh() {
    if (this.refreshing) return;
    this.refreshing = true;
    this.errorMessage = '';

    try {
      const posts = await this.checkInService.getFeed(0, PAGE_SIZE);
      this.posts = posts;
      this.hasMore = posts.length === PAGE_SIZE;

      if (posts.length === 0) {
        this.friendCount = await this.friendsService
          .getFriendCount()
          .catch(() => 0);
      }
    } catch (err) {
      console.error('Failed to load feed:', err);
      if (!this.posts.length) this.errorMessage = 'Voo laadimine ebaõnnestus';
    } finally {
      this.loading = false;
      this.refreshing = false;
    }
  }

  async loadMore() {
    if (this.loadingMore) return;
    this.loadingMore = true;

    try {
      const next = await this.checkInService.getFeed(
        this.posts.length,
        PAGE_SIZE,
      );
      this.posts = [...this.posts, ...next];
      this.hasMore = next.length === PAGE_SIZE;
    } catch (err) {
      console.error('Failed to load more posts:', err);
    } finally {
      this.loadingMore = false;
    }
  }
}
