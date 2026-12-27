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
  source: 'bucket' | 'nearby' | 'closest' | 'anywhere';
}

interface Coords {
  lat: number;
  lng: number;
}

const UNNAMED = 'Tundmatu koht';

// a saved place further away than this isn't suggested (a Rakvere bar makes no sense in Tallinn)
const BUCKET_MAX_DISTANCE_METERS = 25_000;

// when nothing is within the 2 km search, choose among this many of the closest places
const CLOSEST_COUNT = 5;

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
    const [visited, here, bucketItems] = await Promise.all([
      this.checkInService.getVisitedPlaceKeys().catch(() => new Set<string>()),
      this.getCurrentCoords(),
      this.bucketListService.getBucketList(),
    ]);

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
      .filter((place) => !visited.has(this.key(place)))
      .filter(
        (place) =>
          !here || this.distance(here, place) <= BUCKET_MAX_DISTANCE_METERS,
      );

    if (fromBucket.length) return this.pickForToday(fromBucket);

    if (!here) {
      const anywhere = await this.getAllPlaces('anywhere');
      return anywhere.length ? this.pickForToday(anywhere) : null;
    }

    const nearby = await this.getNearby(here);

    const notVisited = nearby.filter((place) => !visited.has(this.key(place)));
    if (notVisited.length) return this.pickForToday(notVisited);

    if (nearby.length) return this.pickForToday(nearby);

    const all = await this.getAllPlaces('closest');
    const unvisited = all.filter((place) => !visited.has(this.key(place)));
    const pool = unvisited.length ? unvisited : all;

    const closest = pool
      .sort((a, b) => this.distance(here, a) - this.distance(here, b))
      .slice(0, CLOSEST_COUNT);

    return closest.length ? this.pickForToday(closest) : null;
  }

  private async getCurrentCoords(): Promise<Coords | null> {
    try {
      const position = await this.userLocationService.getApproximatePosition();
      return {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
    } catch (err) {
      console.warn('No location for the recommendation:', err);
      return null;
    }
  }

  private async getNearby(here: Coords): Promise<RecommendedPlace[]> {
    const places = await this.placesService.getPlaces(here.lat, here.lng);

    return places
      .filter((place) => place.name !== UNNAMED)
      .map((place) => this.toRecommended(place, 'nearby'));
  }

  private async getAllPlaces(
    source: 'closest' | 'anywhere',
  ): Promise<RecommendedPlace[]> {
    const places = await this.placesService.getAnyPlaces();
    return places.map((place) => this.toRecommended(place, source));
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

  private distance(a: Coords, b: Coords): number {
    return this.placesService.getDistanceMeters(a.lat, a.lng, b.lat, b.lng);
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
