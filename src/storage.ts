import { load, type State } from './sim/sim';
const KEY = 'p17-spielstand';
/** Spielstand im Browser. Ohne Speicher bleibt das Spiel spielbar. */
export const readSave = (): State | null => { try { return load(localStorage.getItem(KEY)); } catch { return null; } };
export const writeSave = (s: State) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ohne Speicher spielbar */ } };
export const clearSave = () => { try { localStorage.removeItem(KEY); } catch { /* ohne Speicher spielbar */ } };
