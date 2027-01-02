import { AfterViewInit, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  IonContent,
  IonSearchbar,
  IonList,
  IonLabel,
  IonNote,
  IonItem,
} from '@ionic/angular/standalone';
import { HeaderComponent } from '@app/components/header/header.component';
import * as L from 'leaflet';
import { UserLocationService } from '@app/core/services/user-location';
import { PlacesService } from '@app/core/services/places';
import { Place } from '@app/models/places.model';
import { BucketListService } from '@app/core/services/bucket-list';

const DEFAULT_LAT = 59.437;
const DEFAULT_LNG = 24.7536;

interface FocusTarget {
  lat: number;
  lng: number;
  name: string;
}

@Component({
  selector: 'app-discover',
  templateUrl: './discover.page.html',
  styleUrls: ['./discover.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    CommonModule,
    FormsModule,
    HeaderComponent,
    IonSearchbar,
    IonList,
    IonLabel,
    IonNote,
    IonItem,
  ],
})
export class DiscoverPage implements OnInit, AfterViewInit {
  private map!: L.Map;
  private savedPlaceKeys = new Set<string>();

  // a place the map should open on (from the home page card)
  private pendingFocus: FocusTarget | null = null;
  private hasFocusTarget = false;
  private focusMarker?: L.Marker;

  constructor(
    private route: ActivatedRoute,
    private userLocationService: UserLocationService,
    private placesService: PlacesService,
    private bucketListService: BucketListService,
  ) {}

  searchQuery = '';
  showResults = true;
  places: Place[] = [];

  get filteredPlaces(): Place[] {
    if (!this.searchQuery.trim()) {
      return this.places;
    }

    return this.places.filter((place) =>
      place.name.toLowerCase().includes(this.searchQuery.toLowerCase()),
    );
  }

  onSearchChange(value: string | null | undefined) {
    this.searchQuery = value ?? '';
    this.showResults = true;
  }

  centerMap(place: Place) {
    this.map.flyTo([place.lat, place.lng], 16, {
      duration: 1.5,
    });

    this.searchQuery = place.name;
    this.showResults = false;
  }

  ngOnInit() {
    this.route.queryParamMap.subscribe((params) => {
      if (!params.has('lat') || !params.has('lng')) return;

      const lat = Number(params.get('lat'));
      const lng = Number(params.get('lng'));
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      this.focusOn({ lat, lng, name: params.get('name') ?? '' });
    });
  }

  async ionViewWillEnter() {
    this.savedPlaceKeys = await this.bucketListService.getSavedPlaceKeys();
  }

  async ngAfterViewInit() {
    delete (L.Icon.Default.prototype as any)._getIconUrl;

    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'assets/leaflet/marker-icon-2x.png',
      iconUrl: 'assets/leaflet/marker-icon.png',
      shadowUrl: 'assets/leaflet/marker-shadow.png',
    });

    // open straight on the requested place if there is one
    const start = this.pendingFocus
      ? { lat: this.pendingFocus.lat, lng: this.pendingFocus.lng, zoom: 17 }
      : { lat: DEFAULT_LAT, lng: DEFAULT_LNG, zoom: 14 };

    this.map = L.map('map').setView([start.lat, start.lng], start.zoom);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors',
    }).addTo(this.map);

    setTimeout(() => {
      this.map.invalidateSize();

      if (this.pendingFocus) {
        this.showFocus(this.pendingFocus, false);
        this.pendingFocus = null;
      }
    }, 100);

    this.loadUserLocation();
  }

  private focusOn(target: FocusTarget) {
    this.hasFocusTarget = true;

    if (!this.map) {
      // the map isn't created yet, ngAfterViewInit will pick this up
      this.pendingFocus = target;
      return;
    }

    this.showFocus(target, true);
  }

  private showFocus(target: FocusTarget, animate: boolean) {
    this.focusMarker?.remove();

    this.focusMarker = L.marker([target.lat, target.lng]).addTo(this.map);

    if (target.name) {
      // a DOM element, not an HTML string, so the name can't inject markup
      const label = document.createElement('strong');
      label.textContent = target.name;
      this.focusMarker.bindPopup(label);
    }

    if (animate) {
      this.map.once('moveend', () => this.focusMarker?.openPopup());
      this.map.flyTo([target.lat, target.lng], 17, { duration: 1.5 });
    } else {
      this.map.setView([target.lat, target.lng], 17);
      this.focusMarker.openPopup();
    }
  }

  private async loadUserLocation() {
    try {
      const position = await this.userLocationService.getCurrentPosition();
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;

      // don't pull the map away from a place the user asked to see
      if (!this.hasFocusTarget) {
        this.map.setView([lat, lng], 14);
      }
      this.map.invalidateSize();

      const userIcon = L.icon({
        iconUrl: 'assets/leaflet/marker-icon-red.png',
        shadowUrl: 'assets/leaflet/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
      });

      L.marker([lat, lng], { icon: userIcon })
        .addTo(this.map)
        .bindPopup('Sinu asukoht');

      L.circle([lat, lng], {
        radius: 2000,
      }).addTo(this.map);

      this.loadPlaces(lat, lng);
    } catch (err) {
      console.error('Location error:', err);
      this.loadPlaces(DEFAULT_LAT, DEFAULT_LNG);
    }
  }

  private async loadPlaces(lat: number, lng: number) {
    try {
      this.places = await this.placesService.getPlaces(lat, lng);

      // load which places are already saved, once, up front
      this.savedPlaceKeys = await this.bucketListService.getSavedPlaceKeys();

      this.places.forEach((place) => {
        const marker = L.marker([place.lat, place.lng]).addTo(this.map);

        marker.bindPopup(this.buildPopupHtml(place, this.isSaved(place)));

        marker.on('popupopen', () => {
          const saved = this.isSaved(place);
          marker.setPopupContent(this.buildPopupHtml(place, saved));

          if (!saved) {
            const btn = document.getElementById(`bucket-btn-${place.id}`);
            if (btn) {
              btn.addEventListener('click', () =>
                this.onAddToBucketList(place, marker),
              );
            }
          }
        });
      });
    } catch (err) {
      console.error('Failed to load places:', err);
    }
  }

  private placeKey(place: Place): string {
    return `${place.lat},${place.lng}`;
  }

  private isSaved(place: Place): boolean {
    return this.savedPlaceKeys.has(this.placeKey(place));
  }

  private buildPopupHtml(place: Place, isSaved: boolean): string {
    return `
      <div style="display:flex;flex-direction:column;gap:4px;min-width:180px;">
        <strong>${this.escapeHtml(place.name)}</strong>
        <small>${this.escapeHtml(place.type)}</small>
        <button id="bucket-btn-${place.id}" ${isSaved ? 'disabled' : ''} style="margin-top:4px;padding:6px;border:none;border-radius:6px;background:var(--ion-color-primary);color:white;font-weight:600;">
          ${isSaved ? 'Lisatud ✓' : 'Lisa bucket listi'}
        </button>
      </div>
    `;
  }

  private async onAddToBucketList(place: Place, marker: L.Marker) {
    try {
      await this.bucketListService.addToBucketList({
        name: place.name,
        address: place.address,
        lat: place.lat,
        lng: place.lng,
      });

      this.savedPlaceKeys.add(this.placeKey(place));
      marker.setPopupContent(this.buildPopupHtml(place, true));
    } catch (err) {
      console.error('Failed to add to bucket list:', err);
    }
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}
