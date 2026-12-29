/** Einstellungen, die von der Oberfläche kommen. */
import type { BuildId, PlantId, Tool } from './data';
import type { Shears } from './queries';
import type { State } from './state';

/** Alles, was die Oberfläche am Spiel einstellen darf. Sie schreibt nie selbst in den Zustand. */
export type Command = { do: 'werkzeug'; tool: Tool } | { do: 'saatgut'; plant: PlantId } | { do: 'bauteil'; build: BuildId } | { do: 'schere'; shears: Shears } | { do: 'tempo'; minutes: number };
export function command(s: State, c: Command) {
  if (c.do === 'werkzeug') s.tool = c.tool;
  else if (c.do === 'saatgut') s.seedKind = c.plant;
  else if (c.do === 'bauteil') s.build = c.build;
  else if (c.do === 'schere') { s.motor = c.shears === 'motor'; s.akku = c.shears === 'akku'; }
  else s.tempo = c.minutes;
}
