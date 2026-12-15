import { Injectable } from '@angular/core';
import { Place } from '@app/models/places.model';
import { BucketListService } from './bucket-list';
import { CheckInService } from './check-in';
import { PlacesService } from './places';
import { UserLocationService } from './user-location';

export interface RecommendedPlace {
  name: string;
  address?: string;
  lat: number;
  lng: number;
  source: 'bucket' | 'nearby' | 'anywhere';
}

const UNNAMED = 'Tundmatu koht';

@Injectable({
  providedIn: 'root',
})
export class RecommendationService {
  constructor(
    private bucketListService: BucketListService,
    private checkInService: CheckInService,
    private placesService: PlacesService,
    private userLocationService: UserLocationService,
  ) {}

  async getPlaceOfTheDay(): Promise<RecommendedPlace | null> {
    // if this fails we just can't skip visited places, which beats showing nothing
    const visited = await this.checkInService
      .getVisitedPlaceKeys()
      .catch(() => new Set<string>());

    // 1. saved in the bucket list but not visited yet
    const bucketItems = await this.bucketListService.getBucketList();

    const fromBucket = bucketItems
      .filter((item: any) => item.latitude != null && item.longitude != null)
      .map(
        (item: any): RecommendedPlace => ({
          name: item.place_name,
          address: item.address ?? undefined,
          lat: Number(item.latitude),
          lng: Number(item.longitude),
          source: 'bucket',
        }),
      )
      .filter((place) => !visited.has(this.key(place)));

    if (fromBucket.length) return this.pickForToday(fromBucket);

    // 2. near the user and not visited yet
    const nearby = await this.getNearby();

    const notVisited = nearby.filter((place) => !visited.has(this.key(place)));
    if (notVisited.length) return this.pickForToday(notVisited);

    // 3. nothing new nearby: any nearby spot, even one already visited
    if (nearby.length) return this.pickForToday(nearby);

    // 4. no location or nothing nearby: any place from the table
    const anywhere = (await this.placesService.getAnyPlaces()).map((place) =>
      this.toRecommended(place, 'anywhere'),
    );
    if (anywhere.length) return this.pickForToday(anywhere);

    return null;
  }

  private async getNearby(): Promise<RecommendedPlace[]> {
    try {
      const position = await this.userLocationService.getCurrentPosition();
      const places = await this.placesService.getPlaces(
        position.coords.latitude,
        position.coords.longitude,
      );

      return places
        .filter((place) => place.name !== UNNAMED)
        .map((place) => this.toRecommended(place, 'nearby'));
    } catch (err) {
      console.warn('No nearby recommendation:', err);
      return [];
    }
  }

  private toRecommended(
    place: Place,
    source: RecommendedPlace['source'],
  ): RecommendedPlace {
    return {
      name: place.name,
      address: place.address,
      lat: place.lat,
      lng: place.lng,
      source,
    };
  }

  // same place all day, a different one tomorrow
  private pickForToday(places: RecommendedPlace[]): RecommendedPlace {
    // sorted so the pick doesn't depend on the order the database returned the rows in
    const sorted = [...places].sort((a, b) =>
      this.key(a).localeCompare(this.key(b)),
    );

    const today = Number(
      new Date().toLocaleDateString('sv-SE').replace(/-/g, ''),
    );

    return sorted[today % sorted.length];
  }

  private key(place: { lat: number; lng: number }): string {
    return `${place.lat},${place.lng}`;
  }
}
