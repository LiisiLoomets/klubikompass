import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-avatar',
  standalone: true,
  host: {
    '[style.width.px]': 'size',
    '[style.height.px]': 'size',
    '[style.font-size.px]': 'size * 0.45',
  },
  template: `
    @if (imageUrl) {
      <img [src]="imageUrl" [alt]="name" />
    } @else {
      {{ initial }}
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      border-radius: 50%;
      background: var(--ion-color-primary);
      color: white;
      font-weight: var(--app-font-weight-bold);
    }

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  `,
})
export class AvatarComponent {
  @Input() name = '';
  @Input() size = 36;
  @Input() imageUrl: string | null = null;

  get initial(): string {
    return this.name.trim().charAt(0).toUpperCase() || '?';
  }
}
