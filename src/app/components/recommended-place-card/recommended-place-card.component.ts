import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton } from '@ionic/angular/standalone';
import {
  RecommendationService,
  RecommendedPlace,
} from '@app/core/services/recommendation';

@Component({
  selector: 'app-recommended-place-card',
  templateUrl: './recommended-place-card.component.html',
  styleUrls: ['./recommended-place-card.component.scss'],
  standalone: true,
  imports: [IonButton],
})
export class RecommendedPlaceCardComponent implements OnInit {
  place: RecommendedPlace | null = null;

  private refreshing = false;

  constructor(
    private recommendationService: RecommendationService,
    private router: Router,
  ) {}

  ngOnInit() {
    this.refresh();
  }

  async refresh() {
    if (this.refreshing) return;
    this.refreshing = true;

    try {
      this.place = await this.recommendationService.getPlaceOfTheDay();
    } catch (err) {
      console.error('Failed to load recommended place:', err);
    } finally {
      this.refreshing = false;
    }
  }

  showOnMap() {
    if (!this.place) return;

    this.router.navigate(['/tabs/discover'], {
      queryParams: {
        lat: this.place.lat,
        lng: this.place.lng,
        name: this.place.name,
        t: Date.now(), // makes every tap a new navigation, so the cached map page always reacts
      },
    });
  }
}
