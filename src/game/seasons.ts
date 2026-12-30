import type { PlantId, View } from '../sim';
import { monthOf } from '../sim';
import { ramp } from './pix';

/** Farben von März bis Oktober, jeweils dunkel nach hell. */
export const GRASS = [ramp('#66703f', '#7d8849', '#929c55', '#a9ae67'), ramp('#558b3c', '#6ca448', '#84ba55', '#a0cf69'), ramp('#4d8638', '#639d43', '#7ab351', '#96c765'), ramp('#4a7d36', '#5f9341', '#75a84d', '#8dba5e'), ramp('#527e37', '#698f41', '#80a24c', '#99b45d'), ramp('#6b8038', '#849345', '#9da452', '#b6b465'), ramp('#687a38', '#808b43', '#97994e', '#afa85e'), ramp('#666e35', '#7d7f3f', '#949049', '#ada057')];
export const LEAF = [ramp('#2b4428', '#3d5a34', '#557443', '#728e56'), ramp('#24502a', '#357038', '#4e9146', '#78b65c'), ramp('#224d29', '#336c36', '#4c8c45', '#74b05a'), ramp('#1f4426', '#2f6033', '#467f41', '#6ba254'), ramp('#1f4426', '#2f6033', '#467f41', '#6ba254'), ramp('#2a4726', '#3d6231', '#577f3f', '#7c9f52'), ramp('#374724', '#55612d', '#7b8038', '#a59a48'), ramp('#4a3a1f', '#7a5226', '#ab6e2b', '#d69a3e')];
export const seasonOf = (s: View) => monthOf(s.day);

/** Was gerade bei den Nachbarn wächst: gelegt im April, geerntet im September. Horst baut nur Kartoffeln an. */
export function neighbourCrop(day: number, plot: 'horst' | 'yildiz', i: number): { plant: PlantId; stage: number } | null {
  const potato = plot === 'horst' || i % 2 === 1, [from, ripe, end] = potato ? [5, 14, 25] : [2, 13, 23];
  if (day < from) return null;
  if (day >= end) return plot === 'yildiz' && day < 31 ? { plant: 'spinat', stage: Math.min(4, Math.floor((day - end) * 0.7)) } : null;
  return { plant: potato ? 'kartoffel' : 'moehre', stage: Math.min(4, Math.floor(((day - from) / ripe) * 4)) };
}
