import { Component, computed, effect, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { Gathering } from '../../../models/gathering';

interface BriefingEntry {
  heading: string | null;
  body: string;
}

const GEAR_STORAGE_PREFIX = 'practiscore-gear-';

function splitLines(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function parseBriefings(text: string | null | undefined): BriefingEntry[] {
  return splitLines(text).map((line) => {
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0 && colonIdx <= 72) {
      return {
        heading: line.slice(0, colonIdx).trim(),
        body: line.slice(colonIdx + 1).trim(),
      };
    }
    return { heading: null, body: line };
  });
}

@Component({
  selector: 'app-match-book',
  imports: [MatButtonModule, MatCheckboxModule, MatIconModule],
  templateUrl: './match-book.html',
  styleUrl: './match-book.css',
})
export class MatchBook {
  readonly gathering = input.required<Gathering>();

  protected readonly checkedItems = signal<Set<string>>(new Set());

  protected readonly gearItems = computed(() => splitLines(this.gathering().gearList));
  protected readonly ruleItems = computed(() => splitLines(this.gathering().rangeRules));
  protected readonly briefings = computed(() => parseBriefings(this.gathering().stageBriefings));

  protected readonly packedCount = computed(() => {
    const checked = this.checkedItems();
    return this.gearItems().filter((item) => checked.has(item)).length;
  });

  protected readonly hasAnyContent = computed(() => {
    const g = this.gathering();
    return Boolean(
      g.checkInTime ||
        g.matchBookUrl ||
        this.gearItems().length > 0 ||
        this.ruleItems().length > 0 ||
        this.briefings().length > 0 ||
        g.waiver,
    );
  });

  protected readonly briefingsTitle = computed(() =>
    this.gathering().eventType.toLowerCase() === 'class' ? 'Class Syllabus & Schedule' : 'Stage Briefings',
  );

  constructor() {
    effect(() => {
      const id = this.gathering().id;
      this.checkedItems.set(this.loadChecked(id));
    });
  }

  protected isPacked(item: string): boolean {
    return this.checkedItems().has(item);
  }

  protected togglePacked(item: string): void {
    const next = new Set(this.checkedItems());
    if (next.has(item)) {
      next.delete(item);
    } else {
      next.add(item);
    }
    this.checkedItems.set(next);
    this.saveChecked(this.gathering().id, next);
  }

  protected resetChecklist(): void {
    const empty = new Set<string>();
    this.checkedItems.set(empty);
    this.saveChecked(this.gathering().id, empty);
  }

  private loadChecked(gatheringId: string): Set<string> {
    if (typeof window === 'undefined' || !window.localStorage) {
      return new Set();
    }
    try {
      const raw = window.localStorage.getItem(GEAR_STORAGE_PREFIX + gatheringId);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set(parsed.filter((v) => typeof v === 'string')) : new Set();
    } catch {
      return new Set();
    }
  }

  private saveChecked(gatheringId: string, items: Set<string>): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    try {
      window.localStorage.setItem(GEAR_STORAGE_PREFIX + gatheringId, JSON.stringify([...items]));
    } catch {
      // Ignore storage quota / private mode failures.
    }
  }
}
