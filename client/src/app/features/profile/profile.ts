import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { AuthService } from '../../core/auth/auth.service';
import { ProfileDetails } from './profile-details/profile-details';
import { MyClassifications } from './my-classifications/my-classifications';
import { MyRegistrations } from './my-registrations/my-registrations';
import { MyScores } from './my-scores/my-scores';
import { MyVideos } from './my-videos/my-videos';

@Component({
  selector: 'app-profile',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatTabsModule, ProfileDetails, MyClassifications, MyRegistrations, MyScores, MyVideos],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile {
  protected readonly auth = inject(AuthService);

  protected readonly initials = computed(() => {
    const user = this.auth.currentUser();
    if (!user) return '';
    const first = user.firstName?.trim()?.[0] ?? '';
    const last = user.lastName?.trim()?.[0] ?? '';
    return (first + last || user.username.slice(0, 2)).toUpperCase();
  });
}
