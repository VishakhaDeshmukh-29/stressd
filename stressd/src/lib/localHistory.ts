const HISTORY_KEY = 'neurostress_history';

export interface HistoryEntry {
  id: string;
  created_at: string;
  prediction: string;
  stress_percentage: number;
  confidence_score: number;
  sdnn: number;
  rmssd: number;
  mean_rr: number;
  sleep_hours: number;
  caffeine_mg: number;
  exercise_min: number;
  screen_hours: number;
  water_liters: number;
  social_score: number;
}

export function saveToHistory(entry: Omit<HistoryEntry, 'id' | 'created_at'>) {
  try {
    const existing: HistoryEntry[] = JSON.parse(
      localStorage.getItem(HISTORY_KEY) || '[]'
    );
    const newEntry: HistoryEntry = {
      ...entry,
      id:         'local_' + Date.now(),
      created_at: new Date().toISOString(),
    };
    const updated = [newEntry, ...existing].slice(0, 50);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch { /* ignore */ }
}

export function loadHistory(): HistoryEntry[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  } catch { return []; }
}

export function deleteHistoryEntry(id: string) {
  try {
    const existing = loadHistory().filter(h => h.id !== id);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(existing));
  } catch { /* ignore */ }
}

export function clearHistory() {
  localStorage.removeItem(HISTORY_KEY);
}


// Aliases for all possible import names Lovable might use
export const addHistoryEntry  = saveToHistory;
export const getHistory       = loadHistory;
export const removeHistoryEntry = deleteHistoryEntry;