import { GameState } from '../types/game';

const SAVE_KEY_PREFIX = 'rajneeti_mh_save_';
const AUTOSAVE_KEY = 'rajneeti_mh_autosave_v2';
export const CURRENT_SAVE_SCHEMA_VERSION = 2;

export interface SaveSlotSummary {
  slotId: string;
  label: string;
  savedAt: string;
  partyShortName: string;
  phase: string;
  electionMode: string;
  schemaVersion: number;
}

export function isValidGameState(candidate: unknown): candidate is GameState {
  if (!candidate || typeof candidate !== 'object') return false;
  const s = candidate as Partial<GameState>;
  return (
    typeof s.playerPartyId === 'string' &&
    Array.isArray(s.parties) &&
    Array.isArray(s.politicians) &&
    Boolean(s.elections?.assembly) &&
    Boolean(s.elections?.lok_sabha) &&
    Boolean(s.elections?.bmc) &&
    Boolean(s.elections?.municipal_corp) &&
    Boolean(s.elections?.municipal_council) &&
    Boolean(s.campaignFinance) &&
    Boolean(s.personalFinance) &&
    Boolean(s.stateGov) &&
    Boolean(s.municipalGov)
  );
}

export function saveGameToSlot(slotId: string, label: string, state: GameState): void {
  try {
    const playerParty = state.parties.find((p) => p.id === state.playerPartyId);
    const payload = {
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      slotId,
      label,
      savedAt: new Date().toISOString(),
      partyShortName: playerParty?.shortName || 'Party',
      phase: state.phase,
      electionMode: state.electionMode,
      state: { ...state, version: CURRENT_SAVE_SCHEMA_VERSION },
    };
    localStorage.setItem(`${SAVE_KEY_PREFIX}${slotId}`, JSON.stringify(payload));
  } catch (e) {
    console.warn('Failed to save game:', e);
  }
}

export function autoSaveGame(state: GameState): void {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({ ...state, version: CURRENT_SAVE_SCHEMA_VERSION }));
  } catch {
    // ignore quota limits
  }
}

export function loadAutoSavedGame(): GameState | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isValidGameState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function loadGameFromSlot(slotId: string): GameState | null {
  try {
    const raw = localStorage.getItem(`${SAVE_KEY_PREFIX}${slotId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const state = parsed?.state;
    return isValidGameState(state) ? state : null;
  } catch {
    return null;
  }
}

export function listSaveSlots(): SaveSlotSummary[] {
  const slots: SaveSlotSummary[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(SAVE_KEY_PREFIX)) {
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (!isValidGameState(parsed?.state)) continue;
        slots.push({
          slotId: parsed.slotId,
          label: parsed.label,
          savedAt: parsed.savedAt,
          partyShortName: parsed.partyShortName,
          phase: parsed.phase,
          electionMode: parsed.electionMode,
          schemaVersion: parsed.schemaVersion || 1,
        });
      }
    }
  } catch {
    // ignore
  }
  return slots.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

export function deleteSaveSlot(slotId: string): void {
  try {
    localStorage.removeItem(`${SAVE_KEY_PREFIX}${slotId}`);
  } catch {
    // ignore
  }
}

export function exportSaveBackup(state: GameState): string {
  return JSON.stringify(
    {
      app: 'MAHARASHTRA_RAJNITI_3D',
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      state: { ...state, version: CURRENT_SAVE_SCHEMA_VERSION },
    },
    null,
    2
  );
}

export function importSaveBackup(jsonText: string): { state: GameState | null; error?: string } {
  try {
    const parsed = JSON.parse(jsonText);
    const candidate = parsed?.state || parsed;
    if (!isValidGameState(candidate)) {
      return { state: null, error: 'Invalid or incompatible save backup schema.' };
    }
    return { state: candidate };
  } catch {
    return { state: null, error: 'Could not parse JSON backup file.' };
  }
}
