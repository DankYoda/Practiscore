import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { relationId } from '../../../core/api/json-ld';
import { Gathering } from '../../../models/gathering';
import { Registration } from '../../../models/registration';
import { buildSquadGroups } from '../gathering-discovery';

@Component({
  selector: 'app-squad-board',
  imports: [RouterLink, MatButtonModule, MatIconModule],
  templateUrl: './squad-board.html',
  styleUrl: './squad-board.css',
})
export class SquadBoard {
  readonly gathering = input.required<Gathering>();
  readonly registrations = input.required<Registration[]>();
  readonly shooterNames = input<Record<string, string>>({});
  readonly currentUserId = input<string | null>(null);
  readonly currentRegistration = input<Registration | null>(null);
  readonly savingSquad = input<boolean>(false);
  readonly canChangeSquad = input<boolean>(true);

  readonly selectSquad = output<number | null>();

  protected readonly groups = computed(() =>
    buildSquadGroups(this.gathering(), this.registrations()),
  );

  protected userIdOf(r: Registration): string {
    return relationId(r.user) ?? '';
  }

  protected shooterLabel(r: Registration): string {
    const id = this.userIdOf(r);
    return this.shooterNames()[id] || id;
  }

  protected isCurrentUser(r: Registration): boolean {
    const me = this.currentUserId();
    return Boolean(me) && this.userIdOf(r) === me;
  }
}
