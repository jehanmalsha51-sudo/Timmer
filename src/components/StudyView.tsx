import React from 'react';
import {
  CheckCircle2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  ZapOff,
} from 'lucide-react';
import type { ClassItem, StudyEntry, StudySettings, TimerState } from '../types';
import {
  SUBJECTS,
  calcDurationMin,
  formatClock,
  formatHuman,
  getDayName,
  getGoalForDate,
  getTodayStr,
  isWeekendDate,
} from '../utils/studyLogic';

interface StudyViewProps {
  entries: StudyEntry[];
  classes: ClassItem[];
  settings: StudySettings;
  timer: TimerState;
  elapsedMs: number;
  selectedSubject: string;
  sessionNote: string;
  minimalFocus: boolean;
  onSelectSubject: (subject: string) => void;
  onSessionNoteChange: (note: string) => void;
  onSwitchMode: (mode: 'stopwatch' | 'focus') => void;
  onSetFocusMinutes: (minutes: number) => void;
  onToggleMinimalFocus: () => void;
  onStartPause: () => void;
  onOpenDistraction: () => void;
  onSaveSession: () => void;
  onResetTimer: () => void;
  onLogClass: (item: ClassItem) => void;
  onLoadSample: () => void;
  onGoToLogs: () => void;
  onGoToClasses: () => void;
}

const FOCUS_PRESETS = [25, 50, 90];

export const StudyView: React.FC<StudyViewProps> = ({
  entries,
  classes,
  settings,
  timer,
  elapsedMs,
  selectedSubject,
  sessionNote,
  minimalFocus,
  onSelectSubject,
  onSessionNoteChange,
  onSwitchMode,
  onSetFocusMinutes,
  onToggleMinimalFocus,
  onStartPause,
  onOpenDistraction,
  onSaveSession,
  onResetTimer,
  onLogClass,
  onLoadSample,
  onGoToLogs,
  onGoToClasses,
}) => {
  const today = getTodayStr();
  const isWknd = isWeekendDate(today);
  const goalHrs = getGoalForDate(today, settings);
  const todayName = getDayName(today);
  const todayClasses = classes
    .filter((c) => c.day === todayName)
    .sort((a, b) => a.start.localeCompare(b.start));

  const loggedTodaySec = entries
    .filter((e) => e.date === today)
    .reduce((sum, e) => sum + e.durationSec, 0);
  const liveSec = timer.status === 'running' ? elapsedMs / 1000 : 0;
  const totalTodaySec = loggedTodaySec + liveSec;
  const pct = Math.min(100, Math.round((totalTodaySec / (goalHrs * 3600)) * 100));

  const isFocus = timer.mode === 'focus';
  const displayMs = isFocus
    ? Math.max(0, timer.focusDurationSec * 1000 - elapsedMs)
    : elapsedMs;

  const recentEntries = [...entries]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  let milestoneMsg = '';
  if (pct >= 100) milestoneMsg = 'Daily goal reached';
  else if (pct >= 75) milestoneMsg = 'Almost there';
  else if (pct >= 50) milestoneMsg = 'Halfway done';
  else if (pct >= 25) milestoneMsg = 'Solid start';

  const statusLabel =
    timer.status === 'running'
      ? isFocus
        ? 'Focusing'
        : 'Studying'
      : timer.status === 'paused'
        ? 'Paused'
        : 'Ready';

  const statusTone =
    timer.status === 'running'
      ? minimalFocus
        ? 'text-emerald-300'
        : 'text-emerald-700'
      : timer.status === 'paused'
        ? minimalFocus
          ? 'text-amber-300'
          : 'text-amber-700'
        : minimalFocus
          ? 'text-slate-300'
          : 'text-slate-600';

  const activeFocusMin = Math.round(timer.focusDurationSec / 60);

  return (
    <div className={minimalFocus ? 'max-w-3xl mx-auto py-8 sm:py-16' : 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'}>
      {/* Timer Card */}
      <div
        className={`${minimalFocus ? 'w-full bg-slate-800 border-slate-700 text-slate-50' : 'lg:col-span-8 bg-white border-slate-200 text-slate-900'} rounded-2xl border overflow-hidden transition-colors`}
      >
        <div className="px-4 sm:px-8 pt-4 sm:pt-6 pb-5 sm:pb-8 text-center">
          {/* Top toolbar inside card */}
          <div className="flex items-center justify-between gap-2 mb-4 sm:mb-6 flex-wrap">
            <div
              role="group"
              aria-label="Timer mode"
              className={`inline-flex p-1 rounded-xl ${minimalFocus ? 'bg-slate-900' : 'bg-slate-100'}`}
            >
              <button
                type="button"
                onClick={() => onSwitchMode('stopwatch')}
                className={`px-3 sm:px-3.5 py-2 min-h-[36px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  !isFocus
                    ? minimalFocus
                      ? 'bg-slate-700 text-white'
                      : 'bg-white text-indigo-600 shadow-xs'
                    : minimalFocus
                      ? 'text-slate-400 hover:text-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Stopwatch
              </button>
              <button
                type="button"
                onClick={() => onSwitchMode('focus')}
                className={`px-3 sm:px-3.5 py-2 min-h-[36px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isFocus
                    ? minimalFocus
                      ? 'bg-slate-700 text-white'
                      : 'bg-white text-indigo-600 shadow-xs'
                    : minimalFocus
                      ? 'text-slate-400 hover:text-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Focus Timer
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className={`text-xs font-semibold ${statusTone}`}>{statusLabel}</span>
              <button
                type="button"
                onClick={onToggleMinimalFocus}
                aria-label={minimalFocus ? 'Exit focus view' : 'Enter focus view'}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  minimalFocus
                    ? 'bg-slate-700 text-slate-100 hover:bg-slate-600'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {minimalFocus ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Exit Focus</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Focus View</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Focus Duration Presets */}
          {isFocus && (
            <div className="mb-4 sm:mb-5 flex items-center justify-center gap-2 flex-wrap">
              {FOCUS_PRESETS.map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => onSetFocusMinutes(min)}
                  className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                    activeFocusMin === min
                      ? minimalFocus
                        ? 'border-indigo-400 bg-indigo-500/20 text-indigo-200'
                        : 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : minimalFocus
                        ? 'border-slate-600 bg-slate-900 text-slate-300 hover:border-slate-500'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300'
                  }`}
                >
                  {min} min
                </button>
              ))}
              <label className={`inline-flex items-center gap-1.5 text-xs ${minimalFocus ? 'text-slate-300' : 'text-slate-500'}`}>
                <span className="sr-only">Custom focus minutes</span>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={activeFocusMin}
                  onChange={(e) => {
                    const v = Math.min(240, Math.max(5, parseInt(e.target.value, 10) || 50));
                    onSetFocusMinutes(v);
                  }}
                  className={`w-16 px-2.5 py-1.5 text-center text-xs font-semibold rounded-lg border font-mono-tabular ${
                    minimalFocus
                      ? 'bg-slate-900 border-slate-600 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
                <span>min</span>
              </label>
            </div>
          )}

          {/* Main Clock Display */}
          <div className="my-3 sm:my-6 select-none">
            <div
              data-testid="timer-display"
              className={`tabular-nums tracking-tight text-5xl sm:text-7xl font-extrabold leading-none ${
                minimalFocus ? 'text-white' : 'text-slate-900'
              }`}
            >
              {formatClock(displayMs)}
            </div>
            <div
              className={`mt-2.5 sm:mt-3 flex items-center justify-center gap-2 text-xs tabular-nums flex-wrap ${
                minimalFocus ? 'text-slate-300' : 'text-slate-500'
              }`}
            >
              <span>
                Start:{' '}
                {timer.sessionStartIso
                  ? new Date(timer.sessionStartIso).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '—'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{isWknd ? 'Weekend Plan' : 'Weekday Plan'}</span>
              <span aria-hidden="true">·</span>
              <span
                data-testid="distraction-inline-count"
                className={minimalFocus ? 'text-rose-300 font-semibold' : 'text-rose-600 font-semibold'}
              >
                Distractions: {timer.distractions.length}
              </span>
            </div>
          </div>

          {/* Subject Selector & Topic Note */}
          {!minimalFocus && (
            <div className="max-w-3xl mx-auto mt-4 sm:mt-6 space-y-2.5 sm:space-y-3">
              <div className="flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label="Study subject">
                {SUBJECTS.map((subj) => {
                  const active = selectedSubject === subj;
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => onSelectSubject(subj)}
                      className={`px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs border transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-indigo-50 border-indigo-600 text-indigo-700 font-semibold'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-slate-900'
                      }`}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>
              <label className="block max-w-md mx-auto">
                <span className="sr-only">Topic or chapter note</span>
                <input
                  type="text"
                  value={sessionNote}
                  onChange={(e) => onSessionNoteChange(e.target.value)}
                  placeholder="Topic, chapter, or past paper year (optional)"
                  className="w-full px-3.5 py-2 min-h-[42px] text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-colors"
                />
              </label>
            </div>
          )}

          {/* Primary Action Controls */}
          <div className="mt-5 sm:mt-7 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={onStartPause}
              className={`inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 min-h-[44px] sm:min-h-[48px] rounded-xl text-sm font-semibold text-white transition-colors min-w-[126px] sm:min-w-[140px] ${
                timer.status === 'running'
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {timer.status === 'running' ? (
                <>
                  <Pause className="w-4 h-4" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>{timer.status === 'paused' ? 'Resume' : 'Start'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenDistraction}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2.5 sm:py-3 min-h-[44px] sm:min-h-[48px] rounded-xl text-sm font-semibold border transition-colors ${
                minimalFocus
                  ? 'bg-rose-500/15 text-rose-200 border-rose-400/40 hover:bg-rose-500/25'
                  : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
              }`}
            >
              <ZapOff className="w-4 h-4" aria-hidden="true" />
              <span>I got distracted</span>
            </button>

            <button
              type="button"
              disabled={timer.status === 'idle'}
              onClick={onSaveSession}
              className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 sm:py-3 min-h-[44px] sm:min-h-[48px] rounded-xl text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Save</span>
            </button>

            <button
              type="button"
              disabled={timer.status === 'idle'}
              onClick={onResetTimer}
              aria-label="Reset timer"
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2.5 sm:py-3 min-h-[44px] sm:min-h-[48px] rounded-xl text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors ${
                minimalFocus
                  ? 'text-slate-300 hover:text-white hover:bg-slate-700'
                  : 'text-slate-600 hover:text-rose-700 hover:bg-rose-50'
              }`}
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>

        {/* Today's Progress Bar */}
        {!minimalFocus && (
          <div className="bg-slate-50 border-t border-slate-200 px-5 sm:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-slate-500">Today</span>
              <span className="text-base font-bold text-slate-900 font-mono-tabular">
                {formatHuman(totalTodaySec)}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                / {goalHrs.toFixed(1)}h {isWknd ? 'weekend' : 'weekday'} goal
              </span>
              {milestoneMsg && (
                <>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-xs font-semibold text-indigo-600">{milestoneMsg}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-3 w-full sm:w-56">
              <div className="flex-1 h-2.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    pct >= 100 ? 'bg-emerald-600' : 'bg-indigo-600'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-xs font-bold text-slate-700 font-mono-tabular w-10 text-right">
                {pct}%
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Right Column on Desktop: Today's Classes + Recent Sessions */}
      {!minimalFocus && (
        <div className="lg:col-span-4 space-y-5">
          {todayClasses.length > 0 && (
            <section className="bg-white rounded-2xl border border-amber-200 overflow-hidden">
              <div className="px-5 py-3.5 bg-amber-50 border-b border-amber-100 flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-amber-900">Today&apos;s Classes</h2>
                <button
                  type="button"
                  onClick={onGoToClasses}
                  className="text-xs font-semibold text-amber-800 hover:underline whitespace-nowrap"
                >
                  Manage
                </button>
              </div>
              <div className="divide-y divide-amber-100">
                {todayClasses.map((item) => {
                  const durHrs = (calcDurationMin(item.start, item.end) / 60).toFixed(1);
                  return (
                    <div key={item.id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{item.subject}</p>
                        <p className="text-xs text-slate-500 font-mono-tabular mt-0.5">
                          {item.start} – {item.end} · {durHrs}h
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onLogClass(item)}
                        className="shrink-0 px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold bg-amber-100 text-amber-900 hover:bg-amber-200 transition-colors"
                      >
                        Log
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">Recent Sessions</h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 whitespace-nowrap"
                >
                  Load sample week
                </button>
                <button
                  type="button"
                  onClick={onGoToLogs}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 whitespace-nowrap"
                >
                  View all
                </button>
              </div>
            </div>
            {recentEntries.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-slate-500">
                No study sessions saved yet. Press <strong>Start</strong> to track your first block.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentEntries.map((entry) => (
                  <div key={entry.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 tabular-nums">
                        <span className="font-semibold text-slate-900">{entry.date}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{entry.subject || 'Other'}</span>
                        {entry.distractions.length > 0 && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="text-rose-600 font-semibold">
                              {entry.distractions.length} dist.
                            </span>
                          </>
                        )}
                      </p>
                      <p className="text-xs text-slate-600 truncate mt-0.5">{entry.note || '—'}</p>
                    </div>
                    <div className="text-sm font-bold text-slate-900 font-mono-tabular shrink-0">
                      {formatHuman(entry.durationSec)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
