import { Component, computed, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTabsModule } from '@angular/material/tabs';
import { classificationBadgeTone } from '../shooters/classification-card.helpers';
import {
  calculateHitFactor,
  calculatePowerFactor,
  simulateUspsaClassification,
} from './shooter-calculators';

@Component({
  selector: 'app-shooter-tools',
  imports: [
    RouterLink,
    DecimalPipe,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatTabsModule,
  ],
  templateUrl: './shooter-tools.html',
  styleUrl: './shooter-tools.css',
})
export class ShooterTools {
  protected readonly bulletPresets = [115, 124, 147, 180, 230];
  protected readonly badgeTone = classificationBadgeTone;

  // --- Power Factor state ---
  protected readonly bulletWeight = signal<number>(124);
  protected readonly chronoMode = signal<'avg' | 'three'>('avg');
  protected readonly avgFps = signal<number>(1065);
  protected readonly shot1Fps = signal<number>(1058);
  protected readonly shot2Fps = signal<number>(1068);
  protected readonly shot3Fps = signal<number>(1071);

  protected readonly pfResult = computed(() => {
    const velocities =
      this.chronoMode() === 'avg'
        ? [this.avgFps()]
        : [this.shot1Fps(), this.shot2Fps(), this.shot3Fps()];
    return calculatePowerFactor(this.bulletWeight(), velocities);
  });

  // --- Hit Factor / What-If state ---
  protected readonly hfPowerFactor = signal<'MAJOR' | 'MINOR'>('MINOR');
  protected readonly hfTime = signal<number>(14.5);
  protected readonly hfAlpha = signal<number>(18);
  protected readonly hfCharlie = signal<number>(5);
  protected readonly hfDelta = signal<number>(1);
  protected readonly hfMike = signal<number>(0);
  protected readonly hfNoShoot = signal<number>(0);
  protected readonly hfProcedurals = signal<number>(0);
  protected readonly hfHighHitFactor = signal<number | null>(8.25);
  protected readonly hfStageMaxPoints = signal<number | null>(120);

  protected readonly hfResult = computed(() =>
    calculateHitFactor({
      alpha: this.hfAlpha(),
      charlie: this.hfCharlie(),
      delta: this.hfDelta(),
      mike: this.hfMike(),
      noShoot: this.hfNoShoot(),
      procedurals: this.hfProcedurals(),
      timeSeconds: this.hfTime(),
      powerFactor: this.hfPowerFactor(),
      highHitFactor: this.hfHighHitFactor(),
      stageMaxPoints: this.hfStageMaxPoints(),
    }),
  );

  // --- Classifier Simulator state ---
  protected readonly classifierScores = signal<number[]>([74.2, 71.8, 76.5, 68.4, 73.1, 75.0]);
  protected readonly newScoreInput = signal<number | null>(null);
  protected readonly whatIfNextScore = signal<number | null>(82.0);

  protected readonly classifierCurrent = computed(() =>
    simulateUspsaClassification(this.classifierScores()),
  );

  protected readonly classifierProjected = computed(() => {
    const next = this.whatIfNextScore();
    if (next === null || !Number.isFinite(next) || next < 0 || next > 100) {
      return null;
    }
    return simulateUspsaClassification([next, ...this.classifierScores()]);
  });

  protected setBulletPreset(grains: number): void {
    this.bulletWeight.set(grains);
  }

  protected addClassifierScore(): void {
    const val = this.newScoreInput();
    if (val === null || !Number.isFinite(val) || val < 0 || val > 100) {
      return;
    }
    this.classifierScores.update((list) => [Math.round(val * 100) / 100, ...list].slice(0, 8));
    this.newScoreInput.set(null);
  }

  protected removeClassifierScore(index: number): void {
    this.classifierScores.update((list) => list.filter((_, i) => i !== index));
  }

  protected clearClassifierScores(): void {
    this.classifierScores.set([]);
  }

  protected isCountedIndex(index: number): boolean {
    return this.classifierCurrent().countedIndices.includes(index);
  }
}
