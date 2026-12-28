import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { CheckInPost } from '@app/models/check-in.model';
import { AvatarComponent } from '@app/components/avatar/avatar.component';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-check-in-card',
  templateUrl: './check-in-card.component.html',
  styleUrls: ['./check-in-card.component.scss'],
  standalone: true,
  imports: [DatePipe, AvatarComponent, RouterLink],
})
export class CheckInCardComponent {
  @Input({ required: true }) checkIn!: CheckInPost;

  @Input() deletable = false;
  @Output() deleteRequested = new EventEmitter<CheckInPost>();
}
