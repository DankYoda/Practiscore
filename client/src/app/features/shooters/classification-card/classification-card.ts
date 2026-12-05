import { Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ShooterClassification } from '../../../models/user';
import {
  classificationBadgeTone,
  groupClassificationsByMatchType,
} from '../classification-card.helpers';

@Component({
  selector: 'app-classification-card',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './classification-card.html',
  styleUrl: './classification-card.css',
})
export class ClassificationCard {
  readonly classifications = input<readonly ShooterClassification[]>([]);
  readonly removable = input(false);
  readonly busy = input(false);
  readonly remove = output<ShooterClassification>();

  protected readonly groups = computed(() =>
    groupClassificationsByMatchType(this.classifications()),
  );

  protected badgeTone = classificationBadgeTone;
}
