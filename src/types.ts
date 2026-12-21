export type TabId = 'study' | 'classes' | 'analysis' | 'logs' | 'android';

export type TimerMode = 'stopwatch' | 'focus';
export type TimerStatus = 'idle' | 'running' | 'paused';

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
}
