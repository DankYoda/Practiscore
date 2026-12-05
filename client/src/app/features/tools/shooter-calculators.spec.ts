import {
  calculateHitFactor,
  calculatePowerFactor,
  simulateUspsaClassification,
} from './shooter-calculators';

describe('shooter-calculators helpers', () => {
  it('calculates Power Factor, ratings, extreme spread, and minimum FPS', () => {
    const minor = calculatePowerFactor(124, [1060, 1070, 1080]);
    expect(minor).not.toBeNull();
    expect(minor!.avgVelocityFps).toBe(1070);
    expect(minor!.extremeSpreadFps).toBe(20);
    expect(minor!.powerFactor).toBe(132.7);
    expect(minor!.rating).toBe('MINOR');
    expect(minor!.minFpsForMinor).toBe(1009);
    expect(minor!.minFpsForMajor).toBe(1331);

    const major = calculatePowerFactor(180, [940]);
    expect(major!.powerFactor).toBe(169.2);
    expect(major!.rating).toBe('MAJOR');

    const sub = calculatePowerFactor(115, [1000]);
    expect(sub!.rating).toBe('SUB_MINOR');
  });

  it('calculates Comstock Hit Factor, stage %, and What-If time costs', () => {
    const res = calculateHitFactor({
      alpha: 20,
      charlie: 4,
      delta: 0,
      mike: 1,
      noShoot: 0,
      procedurals: 0,
      timeSeconds: 15,
      powerFactor: 'MINOR',
      highHitFactor: 8.0,
      stageMaxPoints: 125,
    });

    expect(res).not.toBeNull();
    // Raw: 20*5 + 4*3 = 112, Penalty: 10, Net: 102
    expect(res!.rawPoints).toBe(112);
    expect(res!.netPoints).toBe(102);
    expect(res!.hitFactor).toBe(6.8);
    expect(res!.stagePercent).toBe(85);
    expect(res!.stagePoints).toBe(106.25);
    expect(res!.charlieTimeCost).toBe(0.29); // 2 / 6.8
    expect(res!.mikeTimeCost).toBe(2.21); // 15 / 6.8
    expect(res!.cleanRunHitFactor).toBe(7.8); // 117 / 15
    expect(res!.cleanRunTimeBudget).toBe(2.21);
  });

  it('simulates USPSA classification best-6-of-8 and required next score', () => {
    const scores = [76, 74, 78, 72, 60, 75, 77, 50];
    const sim = simulateUspsaClassification(scores);

    expect(sim.validCount).toBe(8);
    expect(sim.countedCount).toBe(6);
    // Best 6: 78, 77, 76, 75, 74, 72 => avg 75.33 -> A-Class
    expect(sim.averagePercent).toBe(75.33);
    expect(sim.classification).toBe('A');
    expect(sim.nextClassification).toBe('M');
    expect(sim.nextThreshold).toBe(85);
    // Dropping oldest (50), best 5 of remaining 7 are 78+77+76+75+74 = 380; need 85*6 - 380 = 130 > 100 => null
    expect(sim.requiredNextScore).toBeNull();

    const nearA = simulateUspsaClassification([74, 74, 74, 74, 74, 70]);
    expect(nearA.classification).toBe('B');
    // Next total = 7 -> best 5 count; existing best 4 = 296; need 75*5 - 296 = 79
    expect(nearA.requiredNextScore).toBe(79);
  });
});
