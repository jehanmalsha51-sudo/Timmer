export type TabId = 'study' | 'sleep' | 'classes' | 'analysis' | 'logs' | 'android';

export type TimerMode = 'stopwatch' | 'focus';
export type TimerStatus = 'idle' | 'running' | 'paused';

export type SleepType = 'night' | 'nap';

export interface SleepEntry {
  id: string;
  date: string; // YYYY-MM-DD (wake date)
  type: SleepType;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationSec: number;
  note: string;
}

export interface SleepSettings {
  nightTargetHours: number; // e.g., 7
  maxNapMinutes: number; // e.g., 30
  wakeGoalTime: string; // HH:mm e.g. '05:30'
}

export interface SleepTimerState {
  status: 'idle' | 'running';
  type: SleepType;
  startEpoch: number | null;
  napLimitMin: number;
  alertFired: boolean;
}

export type DayOfWeek =
  | 'Saturday'
  | 'Sunday'
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday';

export interface StudyEntry {
  id: string;
  date: string; // YYYY-MM-DD
  durationSec: number;
  subject: string;
  note: string;
  distractions: string[];
}

export interface ClassItem {
  id: string;
  subject: string;
  day: DayOfWeek;
  start: string; // HH:mm
  end: string; // HH:mm
  location: string;
}

export interface StudySettings {
  weekdayGoal: number;
  weekendGoal: number;
  motto: string;
  examDate: string; // YYYY-MM-DD or ''
  soundEnabled: boolean;
}

export interface TimerState {
  mode: TimerMode;
  focusDurationSec: number;
  status: TimerStatus;
  startEpoch: number | null;
  accumulatedMs: number;
  sessionStartIso: string | null;
  distractions: string[];
}

export interface AndroidBuildConfig {
  appName: string;
  shortName: string;
  packageId: string;
  versionName: string;
  versionCode: number;
  themeColor: string;
  orientation: 'portrait' | 'sensor' | 'landscape';
  keepScreenAwake: boolean;
  allowBackup: boolean;
  immersiveFocus: boolean;
  minSdk: number;
  targetSdk: number;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface BackupPayload {
  app: 'al-focustrack';
  version: 1;
  exportedAt: string;
  entries: StudyEntry[];
  classes: ClassItem[];
  settings: StudySettings;
  sleepEntries?: SleepEntry[];
  sleepSettings?: SleepSettings;
}
