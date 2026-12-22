import type {
  BackupPayload,
  ClassItem,
  SleepEntry,
  SleepSettings,
  SleepTimerState,
  StudyEntry,
  StudySettings,
  TimerState,
} from '../types';

export const ENTRIES_KEY = 'al_focustrack_entries_v1';
export const CLASSES_KEY = 'al_focustrack_classes_v1';
export const SETTINGS_KEY = 'al_focustrack_settings_v1';
export const TIMER_KEY = 'al_focustrack_timer_v1';
export const SLEEP_ENTRIES_KEY = 'al_focustrack_sleep_entries_v1';
export const SLEEP_SETTINGS_KEY = 'al_focustrack_sleep_settings_v1';
export const SLEEP_TIMER_KEY = 'al_focustrack_sleep_timer_v1';

export const DEFAULT_SETTINGS: StudySettings = {
  weekdayGoal: 10,
  weekendGoal: 6,
  motto: 'Stay consistent — 10 focused hours today brings you closer to your A/L dream.',
  examDate: '',
  soundEnabled: true,
};

export const DEFAULT_TIMER: TimerState = {
  mode: 'stopwatch',
  focusDurationSec: 50 * 60,
  status: 'idle',
  startEpoch: null,
  accumulatedMs: 0,
  sessionStartIso: null,
  distractions: [],
};

export const DEFAULT_SLEEP_SETTINGS: SleepSettings = {
  nightTargetHours: 7,
  maxNapMinutes: 30,
  wakeGoalTime: '05:30',
};

export const DEFAULT_SLEEP_TIMER: SleepTimerState = {
  status: 'idle',
  type: 'nap',
  startEpoch: null,
  napLimitMin: 30,
  alertFired: false,
};

function safeGet<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeSet<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or private mode fallback
  }
}

export function loadEntries(): StudyEntry[] {
  const data = safeGet<unknown>(ENTRIES_KEY, []);
  return Array.isArray(data) ? (data as StudyEntry[]) : [];
}

export function saveEntries(entries: StudyEntry[]): void {
  safeSet(ENTRIES_KEY, entries);
}

export function loadClasses(): ClassItem[] {
  const data = safeGet<unknown>(CLASSES_KEY, []);
  return Array.isArray(data) ? (data as ClassItem[]) : [];
}

export function saveClasses(classes: ClassItem[]): void {
  safeSet(CLASSES_KEY, classes);
}

export function loadSettings(): StudySettings {
  const data = safeGet<Partial<StudySettings> | null>(SETTINGS_KEY, null);
  return data && typeof data === 'object' ? { ...DEFAULT_SETTINGS, ...data } : { ...DEFAULT_SETTINGS };
}

export function saveSettings(settings: StudySettings): void {
  safeSet(SETTINGS_KEY, settings);
}

export function loadTimer(): TimerState {
  const data = safeGet<Partial<TimerState> | null>(TIMER_KEY, null);
  if (!data || typeof data !== 'object') return { ...DEFAULT_TIMER };
  return {
    ...DEFAULT_TIMER,
    ...data,
    distractions: Array.isArray(data.distractions) ? data.distractions : [],
  };
}

export function saveTimer(timer: TimerState): void {
  safeSet(TIMER_KEY, timer);
}

export function loadSleepEntries(): SleepEntry[] {
  const data = safeGet<unknown>(SLEEP_ENTRIES_KEY, []);
  return Array.isArray(data) ? (data as SleepEntry[]) : [];
}

export function saveSleepEntries(entries: SleepEntry[]): void {
  safeSet(SLEEP_ENTRIES_KEY, entries);
}

export function loadSleepSettings(): SleepSettings {
  const data = safeGet<Partial<SleepSettings> | null>(SLEEP_SETTINGS_KEY, null);
  return data && typeof data === 'object'
    ? { ...DEFAULT_SLEEP_SETTINGS, ...data }
    : { ...DEFAULT_SLEEP_SETTINGS };
}

export function saveSleepSettings(settings: SleepSettings): void {
  safeSet(SLEEP_SETTINGS_KEY, settings);
}

export function loadSleepTimer(): SleepTimerState {
  const data = safeGet<Partial<SleepTimerState> | null>(SLEEP_TIMER_KEY, null);
  return data && typeof data === 'object'
    ? { ...DEFAULT_SLEEP_TIMER, ...data }
    : { ...DEFAULT_SLEEP_TIMER };
}

export function saveSleepTimer(timer: SleepTimerState): void {
  safeSet(SLEEP_TIMER_KEY, timer);
}

export function createBackupPayload(
  entries: StudyEntry[],
  classes: ClassItem[],
  settings: StudySettings,
  sleepEntries?: SleepEntry[],
  sleepSettings?: SleepSettings,
): BackupPayload {
  return {
    app: 'al-focustrack',
    version: 1,
    exportedAt: new Date().toISOString(),
    entries,
    classes,
    settings,
    sleepEntries,
    sleepSettings,
  };
}

export function parseBackupPayload(jsonText: string): BackupPayload | null {
  try {
    const parsed = JSON.parse(jsonText) as Partial<BackupPayload>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!Array.isArray(parsed.entries) || !Array.isArray(parsed.classes)) return null;
    return {
      app: 'al-focustrack',
      version: 1,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
      entries: parsed.entries as StudyEntry[],
      classes: parsed.classes as ClassItem[],
      settings:
        parsed.settings && typeof parsed.settings === 'object'
          ? { ...DEFAULT_SETTINGS, ...parsed.settings }
          : { ...DEFAULT_SETTINGS },
      sleepEntries: Array.isArray(parsed.sleepEntries)
        ? (parsed.sleepEntries as SleepEntry[])
        : undefined,
      sleepSettings:
        parsed.sleepSettings && typeof parsed.sleepSettings === 'object'
          ? { ...DEFAULT_SLEEP_SETTINGS, ...parsed.sleepSettings }
          : undefined,
    };
  } catch {
    return null;
  }
}

export function playFocusChime(enabled: boolean): void {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // Audio playback blocked or unavailable
  }
}
