import { expect, test } from 'vitest';
import { PLANTS, PLANT_IDS, weeklyProfit, type PlantId } from '../src/sim';

const veg = PLANT_IDS.filter(id => !PLANTS[id].flower), best = (l: PlantId[]) => Math.max(...l.map(weeklyProfit)), least = (l: PlantId[]) => Math.min(...l.map(weeklyProfit));
test('Radieschen sind schnelles Geld, aber nie das beste', () => { expect(least(veg)).toBe(weeklyProfit('radieschen')); });
test('im Frühling lohnt sich Geduld: Lange Kulturen schlagen schnelle', () => { expect(least(['moehre', 'zwiebel', 'erbse', 'kartoffel'])).toBeGreaterThan(best(['radieschen', 'salat', 'spinat'])); });
test('wer Frost riskiert, verdient am meisten', () => { expect(least(['tomate', 'gurke', 'zucchini', 'kuerbis'])).toBeGreaterThan(best(veg.filter(id => !PLANTS[id].frost))); expect(best(veg)).toBe(weeklyProfit('tomate')); });
test('nichts läuft allem davon, und alles bringt Gewinn', () => { for (const id of veg) { expect(weeklyProfit(id), id).toBeGreaterThan(0.4); expect(weeklyProfit(id), id).toBeLessThan(2); } });
