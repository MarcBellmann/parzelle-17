import { load, type State } from './sim';
import { readFavorites, type Favorites } from './ui/choice';
const FAVORITES = 'p17-favoriten';
/** Favoriten gelten für alle Partien und bleiben beim Neuanfang erhalten. */
export const loadFavorites = (): Favorites => { try { return readFavorites(localStorage.getItem(FAVORITES)); } catch { return readFavorites(null); } };
export const saveFavorites = (f: Favorites) => { try { localStorage.setItem(FAVORITES, JSON.stringify(f)); } catch { /* ohne Speicher spielbar */ } };
const KEY = 'p17-spielstand';
/** Spielstand im Browser. Ohne Speicher bleibt das Spiel spielbar. */
export const readSave = (): State | null => { try { return load(localStorage.getItem(KEY)); } catch { return null; } };
export const writeSave = (s: State) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ohne Speicher spielbar */ } };
export const clearSave = () => { try { localStorage.removeItem(KEY); } catch { /* ohne Speicher spielbar */ } };
