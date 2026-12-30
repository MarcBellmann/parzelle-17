/** Der einzige Eingang zu den Spielregeln. Alles außerhalb von src/sim importiert nur von hier. */

// Daten
export { BUILDS, PLANTS, PLANT_IDS, TREE, UPGRADES, nextUpgrades, type Branch, type BuildId, type Ground, type PlantId, type Tool, type UpgradeId, type Weather } from './data';

// Lesen
export { DAYS, FIRE_COST, FIRE_FROM, GOALS, GOALS_NEEDED, VIEW, type Check, type Report, type View } from './state';
export { buildCost, canMax, catchTime, weeklyProfit, checks, cropArea, fixed, goalsMet, has, horstBusy, maxHedge, resting, seedCost, shears, type Shears } from './queries';
export { castRay, hidden } from './sight';
export { action, interaction, houseSpot, target, type What } from './actions';
export { TRAMPLED, cellAt, factors, dryLimit, houseAt, isWet, rainedOn, monthOf, shaded, timing, type Factor } from './garden';
export { type Act, type Card, type Offence } from './cards';
export { type PlanNote } from './building';
export { type Command } from './command';
export { yildizAt } from './yildiz';
export { COLS, GATE_X, PLOTS, HEDGE, HEDGE_MAX, ROWS, cellPos, inBuild, tileAt } from './world';

// Ändern: nur für src/main.ts und src/storage.ts
export { load, newGame, type State } from './state';
export { choose } from './choose';
export { command } from './command';
export { planAt } from './building';
export { step, type Input } from './step';
