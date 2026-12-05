import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ApiError, toApiError } from '../../core/api/http-error';
import { ErrorMessage } from '../../core/ui/error-message/error-message';
import { LoadingSpinner } from '../../core/ui/loading-spinner/loading-spinner';
import { MatchType } from '../../models/match-reference';
import { MatchReferenceService } from '../gatherings/match-reference.service';
import { decodeCategories } from '../scores/leaderboard';

interface DivisionMeta {
  summary: string;
  powerFactor: string;
}

const DIVISION_NOTES: Record<string, DivisionMeta> = {
  'Carry Optics': {
    summary: 'Factory-style striker or DA/SA pistol with a slide-mounted red dot and 140mm magazines.',
    powerFactor: 'Minor only (125+ PF)',
  },
  'Limited Optics': {
    summary: 'Single-action or 2011-style pistols with a slide-mounted optic and magwell, no compensators.',
    powerFactor: 'Minor only (125+ PF)',
  },
  Production: {
    summary: 'Iron-sighted DA/SA or striker pistols on the approved list with a 15-round magazine cap.',
    powerFactor: 'Minor only (125+ PF)',
  },
  Limited: {
    summary: 'Iron-sighted high-capacity pistols (140mm mags) allowing magwells and heavier modifications.',
    powerFactor: 'Major (165+) or Minor (125+)',
  },
  Open: {
    summary: 'Frame-mounted optics, compensators, ports, and 170mm "big stick" magazines.',
    powerFactor: 'Major (165+) or Minor (125+)',
  },
  'Single Stack': {
    summary: 'Classic iron-sighted 1911 pistols (8 rounds Major, 10 rounds Minor).',
    powerFactor: 'Major (165+) or Minor (125+)',
  },
  PCC: {
    summary: 'Pistol Caliber Carbine (9mm, .40, .45) with optics or iron sights, starting from low ready.',
    powerFactor: 'Minor only (125+ PF)',
  },
  Revolver: {
    summary: 'Iron-sighted wheelguns (6 rounds Major, up to 8 rounds Minor).',
    powerFactor: 'Major (165+) or Minor (125+)',
  },
  'Rimfire Pistol Open': {
    summary: '.22 LR pistol with red dot optic; starts from low ready (no holster required).',
    powerFactor: 'Rimfire (.22 LR)',
  },
  'Rimfire Pistol Iron': {
    summary: '.22 LR pistol with iron sights; starts from low ready (no holster required).',
    powerFactor: 'Rimfire (.22 LR)',
  },
  'Rimfire Rifle Open': {
    summary: '.22 LR rifle with optical sight; starts from low ready with chamber flag between stages.',
    powerFactor: 'Rimfire (.22 LR)',
  },
  'PCC Optics': {
    summary: 'Pistol Caliber Carbine with optical sight for Steel Challenge stages.',
    powerFactor: 'Centerfire pistol caliber',
  },
  SSP: {
    summary: 'Stock Service Pistol — factory DA/SA or striker-fired iron-sighted pistols, 10-round mag limit.',
    powerFactor: '125+ PF',
  },
  ESP: {
    summary: 'Enhanced Service Pistol — single-action or lightly modified iron-sighted pistols, 10-round limit.',
    powerFactor: '125+ PF',
  },
  CDP: {
    summary: 'Custom Defensive Pistol — .45 ACP semi-autos (typically 1911s), 8-round mag limit.',
    powerFactor: '165+ PF',
  },
  CCP: {
    summary: 'Compact Carry Pistol — compact concealed-carry pistols (4.375" max barrel), 8-round limit.',
    powerFactor: '105+ PF',
  },
  CO: {
    summary: 'Carry Optics (IDPA) — concealed-carry compatible pistol with slide-mounted red dot, 10-round limit.',
    powerFactor: '125+ PF',
  },
  BUG: {
    summary: 'Back-Up Gun — subcompact pistols and snub-nose revolvers, 6-round limit.',
    powerFactor: '95+ PF',
  },
};

const CLASSIFICATION_NOTES: Record<string, { title: string; band: string }> = {
  GM: { title: 'Grand Master', band: '95% – 100%' },
  M: { title: 'Master', band: '85% – 94.9%' },
  A: { title: 'A Class', band: '75% – 84.9%' },
  B: { title: 'B Class', band: '60% – 74.9%' },
  C: { title: 'C Class', band: '40% – 59.9%' },
  D: { title: 'D Class', band: '2% – 39.9%' },
  U: { title: 'Unclassified', band: 'New / no official class yet' },
  'SC-GM': { title: 'Grand Master', band: '95% – 100% of peak time' },
  'SC-M': { title: 'Master', band: '85% – 94.9% of peak time' },
  'SC-A': { title: 'A Class', band: '75% – 84.9% of peak time' },
  'SC-B': { title: 'B Class', band: '60% – 74.9% of peak time' },
  'SC-C': { title: 'C Class', band: '40% – 59.9% of peak time' },
  'SC-D': { title: 'D Class', band: 'Under 40% of peak time' },
  'SC-U': { title: 'Unclassified', band: 'New / fewer than 4 stages' },
  DM: { title: 'Distinguished Master', band: 'Top national tier' },
  MA: { title: 'Master', band: 'Top classifier benchmark' },
  EX: { title: 'Expert', band: 'Advanced defensive tier' },
  SS: { title: 'Sharpshooter', band: 'Intermediate–advanced tier' },
  MM: { title: 'Marksman', band: 'Developing competitor tier' },
  NV: { title: 'Novice', band: 'Entry classified tier' },
  UN: { title: 'Unclassified', band: 'New / first-time shooter' },
};

@Component({
  selector: 'app-reference-guide',
  imports: [
    RouterLink,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    ErrorMessage,
    LoadingSpinner,
  ],
  templateUrl: './reference-guide.html',
  styleUrl: './reference-guide.css',
})
export class ReferenceGuide implements OnInit {
  private readonly matchReferenceService = inject(MatchReferenceService);

  protected readonly matchTypes = signal<MatchType[]>([]);
  protected readonly selectedName = signal<string | null>(null);
  protected readonly search = signal('');
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly selectedType = computed<MatchType | null>(() => {
    const all = this.matchTypes();
    if (all.length === 0) return null;
    const chosen = this.selectedName();
    return all.find((mt) => mt.name === chosen) ?? all[0];
  });

  protected readonly filteredDivisions = computed(() => {
    const mt = this.selectedType();
    if (!mt) return [];
    const q = this.search().trim().toLowerCase();
    return [...mt.divisions]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((d) => ({
        name: d.name,
        summary: DIVISION_NOTES[d.name]?.summary ?? 'Standard division recognized for this discipline.',
        powerFactor: DIVISION_NOTES[d.name]?.powerFactor ?? 'Per discipline rules',
      }))
      .filter(
        (d) =>
          !q ||
          d.name.toLowerCase().includes(q) ||
          d.summary.toLowerCase().includes(q) ||
          d.powerFactor.toLowerCase().includes(q),
      );
  });

  protected readonly sortedClassifications = computed(() => {
    const mt = this.selectedType();
    if (!mt) return [];
    return [...mt.classifications]
      .sort((a, b) => a.ordinal - b.ordinal)
      .map((c) => ({
        name: c.name,
        ordinal: c.ordinal,
        title: CLASSIFICATION_NOTES[c.name]?.title ?? c.name,
        band: CLASSIFICATION_NOTES[c.name]?.band ?? `Tier ${c.ordinal}`,
      }));
  });

  protected readonly categories = computed(() => {
    const mt = this.selectedType();
    return mt ? decodeCategories(mt.category) : [];
  });

  ngOnInit(): void {
    this.matchReferenceService.listMatchTypes().subscribe({
      next: (types) => {
        this.matchTypes.set(types);
        if (types.length > 0 && !this.selectedName()) {
          this.selectedName.set(types[0].name);
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(toApiError(err));
        this.loading.set(false);
      },
    });
  }
}
