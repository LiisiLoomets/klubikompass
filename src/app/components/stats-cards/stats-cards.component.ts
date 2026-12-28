import { Component, Input } from '@angular/core';
import { MyStats } from '@app/core/services/check-in';

@Component({
  selector: 'app-stats-cards',
  templateUrl: './stats-cards.component.html',
  styleUrls: ['./stats-cards.component.scss'],
  standalone: true,
})
export class StatsCardsComponent {
  @Input({ required: true }) stats!: MyStats;
}
