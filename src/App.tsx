import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  List,
  Moon,
  Settings,
  Smartphone,
  Target,
  Timer,
} from 'lucide-react';
import type {
  ClassItem,
  SleepEntry,
  SleepSettings,
  SleepTimerState,
  StudyEntry,
  StudySettings,
  TabId,
  TimerState,
  ToastMessage,
} from './types';
import {
  buildCsvContent,
  buildSampleMonth,
  calcDurationMin,
  computeExamCountdownDays,
  computeStreak,
  formatHours,
  formatHuman,
  formatMonthLabel,
  getDailyQuote,
  getTodayMonthKey,
  getTodayStr,
  makeId,
  toDateStr,
} from './utils/studyLogic';
import {
  loadClasses,
  loadEntries,
  loadSettings,
  loadSleepEntries,
  loadSleepSettings,
  loadSleepTimer,
  loadTimer,
  playFocusChime,
  saveClasses,
  saveEntries,
  saveSettings,
  saveSleepEntries,
  saveSleepSettings,
  saveSleepTimer,
  saveTimer,
} from './utils/storage';
import {
  buildSampleSleepWeek,
  buildSleepCsvContent,
  formatTimeHHMM,
} from './utils/sleepLogic';
import { useWakeLock } from './hooks/useWakeLock';
import { StudyView } from './components/StudyView';
import { SleepView } from './components/SleepView';
import { ClassesView } from './components/ClassesView';
import { AnalysisView } from './components/AnalysisView';
import { LogsView } from './components/LogsView';
import { AndroidView } from './components/AndroidView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import {
  ClassModal,
  ConfirmModal,
  DistractionModal,
  EntryModal,
  SettingsModal,
} from './components/Modals';

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'study', label: 'Study', icon: Timer },
  { id: 'sleep', label: 'Sleep', icon: Moon },
  { id: 'classes', label: 'Classes', icon: CalendarClock },
  { id: 'analysis', label: 'Analysis', icon: BarChart3 },
  { id: 'logs', label: 'Logs', icon: List },
  { id: 'android', label: 'Android', icon: Smartphone },
];

export default function App() {
  const [entries, setEntries] = useState<StudyEntry[]>(() => loadEntries());
  const [classes, setClasses] = useState<ClassItem[]>(() => loadClasses());
  const [settings, setSettings] = useState<StudySettings>(() => loadSettings());
  const [timer, setTimer] = useState<TimerState>(() => loadTimer());
  const [sleepEntries, setSleepEntries] = useState<SleepEntry[]>(() => loadSleepEntries());
  const [sleepSettings, setSleepSettings] = useState<SleepSettings>(() => loadSleepSettings());
  const [sleepTimer, setSleepTimer] = useState<SleepTimerState>(() => loadSleepTimer());

  const [activeTab, setActiveTab] = useState<TabId>('study');
  const [selectedSubject, setSelectedSubject] = useState<string>('Combined Maths');
  const [sessionNote, setSessionNote] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getTodayMonthKey());
  const [minimalFocus, setMinimalFocus] = useState<boolean>(false);
  const [nowEpoch, setNowEpoch] = useState<number>(() => Date.now());

  const [showDistractionModal, setShowDistractionModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState<StudyEntry | null | undefined>(undefined);
  const [editingClass, setEditingClass] = useState<ClassItem | null | undefined>(undefined);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = makeId('t');
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  // Persist changes to localStorage
  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  useEffect(() => {
    saveClasses(classes);
  }, [classes]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveTimer(timer);
  }, [timer]);

  useEffect(() => {
    saveSleepEntries(sleepEntries);
  }, [sleepEntries]);

  useEffect(() => {
    saveSleepSettings(sleepSettings);
  }, [sleepSettings]);

  useEffect(() => {
    saveSleepTimer(sleepTimer);
  }, [sleepTimer]);

  // Keep Android/mobile screen awake while study timer is actively running
  useWakeLock(timer.status === 'running');

  // Tick study/sleep timer loop cleanly
  useEffect(() => {
    if (timer.status !== 'running' && sleepTimer.status !== 'running') return;
    const id = window.setInterval(() => {
      const current = Date.now();
      setNowEpoch(current);

      if (timer.status === 'running' && timer.mode === 'focus' && timer.startEpoch !== null) {
        const elapsed = timer.accumulatedMs + (current - timer.startEpoch);
        if (elapsed >= timer.focusDurationSec * 1000) {
          setTimer((prev) => ({
            ...prev,
            accumulatedMs: prev.focusDurationSec * 1000,
            startEpoch: null,
            status: 'paused',
          }));
          playFocusChime(settings.soundEnabled);
          notify('Focus block complete. Save your session and take a short break.');
        }
      }

      if (
        sleepTimer.status === 'running' &&
        sleepTimer.type === 'nap' &&
        sleepTimer.startEpoch !== null &&
        !sleepTimer.alertFired
      ) {
        const napElapsed = current - sleepTimer.startEpoch;
        if (napElapsed >= sleepTimer.napLimitMin * 60 * 1000) {
          setSleepTimer((prev) => ({ ...prev, alertFired: true }));
          playFocusChime(settings.soundEnabled);
          notify(`Nap limit reached (${sleepTimer.napLimitMin}m). Time to wake up!`, 'info');
        }
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [
    timer.status,
    timer.mode,
    timer.startEpoch,
    timer.accumulatedMs,
    timer.focusDurationSec,
    sleepTimer.status,
    sleepTimer.type,
    sleepTimer.startEpoch,
    sleepTimer.napLimitMin,
    sleepTimer.alertFired,
    settings.soundEnabled,
    notify,
  ]);

  const elapsedMs =
    timer.status === 'running' && timer.startEpoch !== null
      ? timer.accumulatedMs + Math.max(0, nowEpoch - timer.startEpoch)
      : timer.accumulatedMs;

  const sleepElapsedMs =
    sleepTimer.status === 'running' && sleepTimer.startEpoch !== null
      ? Math.max(0, nowEpoch - sleepTimer.startEpoch)
      : 0;

  const streak = useMemo(() => computeStreak(entries), [entries]);
  const examCountdown = useMemo(() => computeExamCountdownDays(settings.examDate), [settings.examDate]);
  const dailyQuote = useMemo(() => getDailyQuote(), []);

  const handleStartPause = () => {
    const now = Date.now();
    setNowEpoch(now);
    setTimer((prev) => {
      if (prev.status === 'running' && prev.startEpoch !== null) {
        return {
          ...prev,
          accumulatedMs: prev.accumulatedMs + Math.max(0, now - prev.startEpoch),
          startEpoch: null,
          status: 'paused',
        };
      }
      return {
        ...prev,
        sessionStartIso: prev.status === 'idle' ? new Date(now).toISOString() : prev.sessionStartIso,
        startEpoch: now,
        status: 'running',
      };
    });
  };

  const resetTimer = () => {
    setTimer((prev) => ({
      ...prev,
      status: 'idle',
      startEpoch: null,
      accumulatedMs: 0,
      sessionStartIso: null,
      distractions: [],
    }));
  };

  const handleRequestReset = () => {
    if (elapsedMs > 5000) {
      setConfirmState({
        title: 'Reset Timer',
        message: 'Discard this unsaved study session?',
        confirmLabel: 'Reset',
        onConfirm: () => {
          resetTimer();
          setConfirmState(null);
          notify('Timer reset', 'info');
        },
      });
    } else {
      resetTimer();
    }
  };

  const handleSaveSession = () => {
    const durationSec = Math.round(elapsedMs / 1000);
    if (durationSec < 1) {
      notify('Run the timer for at least 1 second before saving.', 'error');
      return;
    }
    const startObj = timer.sessionStartIso
      ? new Date(timer.sessionStartIso)
      : new Date(Date.now() - elapsedMs);
    const newEntry: StudyEntry = {
      id: makeId('s'),
      date: toDateStr(startObj),
      durationSec,
      subject: selectedSubject,
      note: sessionNote.trim() || `${selectedSubject} study session`,
      distractions: [...timer.distractions],
    };
    setEntries((prev) => [newEntry, ...prev]);
    setSessionNote('');
    resetTimer();
    notify(`Saved ${formatHuman(durationSec)} of ${selectedSubject}`);
  };

  const handleLogClass = (item: ClassItem) => {
    const durSec = Math.max(60, calcDurationMin(item.start, item.end) * 60);
    const newEntry: StudyEntry = {
      id: makeId('s'),
      date: getTodayStr(),
      durationSec: durSec,
      subject: 'Class / Revision',
      note: `${item.subject}${item.location ? ` (${item.location})` : ''}`,
      distractions: [],
    };
    setEntries((prev) => [newEntry, ...prev]);
    notify(`Logged ${item.subject} (${formatHours(durSec)})`);
  };

  const handleLoadSample = (navigateToAnalysis = false) => {
    const result = buildSampleMonth(selectedMonth, entries, classes);
    setEntries(result.entries);
    setClasses(result.classes);
    notify(`Loaded sample A/L data for ${formatMonthLabel(selectedMonth)}`);
    if (navigateToAnalysis) setActiveTab('analysis');
  };

  const handleExportCsv = (monthKey: string) => {
    const csv = buildCsvContent(entries, monthKey);
    if (csv.split('\n').length <= 1) {
      notify('No entries to export for this filter.', 'error');
      return;
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `al-study-hours-${monthKey || 'all'}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify('CSV report exported');
  };

  const handleCopySummary = (text: string) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => notify('Monthly report copied'))
        .catch(() => notify('Copy failed', 'error'));
    } else {
      notify('Clipboard unavailable', 'error');
    }
  };

  return (
    <div
      className={`min-h-screen transition-colors ${
        minimalFocus ? 'bg-slate-900 text-slate-50' : 'bg-slate-50 text-slate-900 pb-20 sm:pb-10'
      }`}
    >
      {/* Top Bar Contract: 1-line brand wordmark · single-line nav links · 1 primary action */}
      {!minimalFocus && (
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 pt-safe">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
            <button
              type="button"
              onClick={() => setActiveTab('study')}
              className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              A/L FocusTrack
            </button>

            <nav
              aria-label="Primary navigation"
              className="hidden sm:flex items-center gap-6 text-sm font-medium text-slate-600"
            >
              {NAV_ITEMS.map(({ id, label }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                      active
                        ? 'border-indigo-600 text-indigo-700 font-semibold'
                        : 'border-transparent hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden md:block">
                <PWAInstallButton compact />
              </div>
              <button
                type="button"
                onClick={() => setShowSettingsModal(true)}
                aria-label="Goals and settings"
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Settings className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Goals</span>
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5">
        {/* Motivation Banner */}
        {!minimalFocus && activeTab === 'study' && (
          <section className="bg-indigo-600 rounded-2xl p-4 sm:p-5 text-white flex items-start sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-medium text-indigo-100 tabular-nums">
                <span>My A/L Goal</span>
                <span aria-hidden="true"> · </span>
                <span>
                  {streak} {streak === 1 ? 'day' : 'days'} streak
                </span>
                {examCountdown !== null && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>
                      {examCountdown === 0 ? 'Exam day' : `${examCountdown} days to A/L`}
                    </span>
                  </>
                )}
              </p>
              <p className="text-sm sm:text-lg font-bold tracking-tight max-w-2xl leading-snug" style={{ textWrap: 'balance' }}>
                {settings.motto || 'Stay consistent today.'}
              </p>
              <p className="text-xs text-indigo-100/90 italic hidden sm:block">&ldquo;{dailyQuote}&rdquo;</p>
            </div>

            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 min-h-[38px] sm:min-h-[42px] rounded-xl text-xs font-semibold bg-white/15 hover:bg-white/25 text-white transition-colors whitespace-nowrap"
            >
              <Target className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Edit Goal</span>
              <span className="sm:hidden">Edit</span>
            </button>
          </section>
        )}

        {activeTab === 'study' && (
          <StudyView
            entries={entries}
            classes={classes}
            settings={settings}
            timer={timer}
            elapsedMs={elapsedMs}
            selectedSubject={selectedSubject}
            sessionNote={sessionNote}
            minimalFocus={minimalFocus}
            onSelectSubject={setSelectedSubject}
            onSessionNoteChange={setSessionNote}
            onSwitchMode={(mode) => {
              if (timer.status === 'running') {
                notify('Pause or save the active session before switching modes.', 'info');
                return;
              }
              setTimer((prev) => ({ ...prev, mode, accumulatedMs: 0 }));
            }}
            onSetFocusMinutes={(mins) => {
              if (timer.status === 'running') {
                notify('Pause the timer to change the focus duration.', 'info');
                return;
              }
              setTimer((prev) => ({ ...prev, focusDurationSec: mins * 60, accumulatedMs: 0 }));
            }}
            onToggleMinimalFocus={() => setMinimalFocus((v) => !v)}
            onStartPause={handleStartPause}
            onOpenDistraction={() => setShowDistractionModal(true)}
            onSaveSession={handleSaveSession}
            onResetTimer={handleRequestReset}
            onLogClass={handleLogClass}
            onLoadSample={() => handleLoadSample(true)}
            onGoToLogs={() => setActiveTab('logs')}
            onGoToClasses={() => setActiveTab('classes')}
          />
        )}

        {activeTab === 'sleep' && (
          <SleepView
            entries={sleepEntries}
            settings={sleepSettings}
            timer={sleepTimer}
            elapsedMs={sleepElapsedMs}
            onSelectTimerType={(type) => setSleepTimer((prev) => ({ ...prev, type }))}
            onSetNapLimit={(napLimitMin) => setSleepTimer((prev) => ({ ...prev, napLimitMin }))}
            onStartSleep={() => {
              const now = Date.now();
              setNowEpoch(now);
              setSleepTimer((prev) => ({
                ...prev,
                status: 'running',
                startEpoch: now,
                alertFired: false,
              }));
              notify(
                sleepTimer.type === 'nap'
                  ? `Nap timer started (${sleepTimer.napLimitMin}m limit)`
                  : 'Night sleep tracking started',
                'info',
              );
            }}
            onStopAndSaveSleep={(note) => {
              if (sleepTimer.startEpoch === null) return;
              const endMs = Date.now();
              const startObj = new Date(sleepTimer.startEpoch);
              const endObj = new Date(endMs);
              const durationSec = Math.max(60, Math.round((endMs - sleepTimer.startEpoch) / 1000));
              const newEntry: SleepEntry = {
                id: makeId('sl'),
                date: toDateStr(endObj),
                type: sleepTimer.type,
                startTime: formatTimeHHMM(startObj),
                endTime: formatTimeHHMM(endObj),
                durationSec,
                note: note || (sleepTimer.type === 'nap' ? 'Daytime nap' : 'Night sleep'),
              };
              setSleepEntries((prev) => [newEntry, ...prev]);
              setSleepTimer((prev) => ({
                ...prev,
                status: 'idle',
                startEpoch: null,
                alertFired: false,
              }));
              notify(
                `Saved ${formatHuman(durationSec)} ${newEntry.type === 'nap' ? 'daytime nap' : 'night sleep'}`,
              );
            }}
            onDiscardSleepTimer={() => {
              setSleepTimer((prev) => ({
                ...prev,
                status: 'idle',
                startEpoch: null,
                alertFired: false,
              }));
              notify('Sleep timer discarded', 'info');
            }}
            onSaveEntry={(payload) => {
              if (payload.id) {
                setSleepEntries((prev) =>
                  prev.map((e) => (e.id === payload.id ? { ...payload, id: payload.id } : e)),
                );
              } else {
                setSleepEntries((prev) => [{ ...payload, id: makeId('sl') }, ...prev]);
              }
              notify('Sleep record saved');
            }}
            onDeleteEntry={(entry) =>
              setConfirmState({
                title: 'Delete Sleep Record',
                message: `Remove ${entry.type === 'nap' ? 'daytime nap' : 'night sleep'} on ${entry.date}?`,
                confirmLabel: 'Delete',
                onConfirm: () => {
                  setSleepEntries((prev) => prev.filter((e) => e.id !== entry.id));
                  setConfirmState(null);
                  notify('Sleep record deleted', 'info');
                },
              })
            }
            onSaveSettings={(next) => {
              setSleepSettings(next);
              notify('Sleep targets updated');
            }}
            onLoadSample={() => {
              setSleepEntries((prev) => buildSampleSleepWeek(prev));
              notify('Loaded sample 7-day sleep data');
            }}
            onExportCsv={() => {
              if (sleepEntries.length === 0) {
                notify('No sleep entries to export.', 'error');
                return;
              }
              const csv = buildSleepCsvContent(sleepEntries);
              const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `al-sleep-log-${getTodayStr()}.csv`;
              document.body.appendChild(a);
              a.click();
              a.remove();
              URL.revokeObjectURL(url);
              notify('Sleep CSV exported');
            }}
          />
        )}

        {activeTab === 'classes' && (
          <ClassesView
            classes={classes}
            settings={settings}
            onAddClass={() => setEditingClass(null)}
            onEditClass={(item) => setEditingClass(item)}
            onDeleteClass={(item) =>
              setConfirmState({
                title: 'Delete Class',
                message: `Remove ${item.subject} (${item.day}) from your schedule?`,
                confirmLabel: 'Delete',
                onConfirm: () => {
                  setClasses((prev) => prev.filter((c) => c.id !== item.id));
                  setConfirmState(null);
                  notify('Class removed', 'info');
                },
              })
            }
            onLogClass={handleLogClass}
          />
        )}

        {activeTab === 'analysis' && (
          <AnalysisView
            entries={entries}
            settings={settings}
            selectedMonth={selectedMonth}
            onChangeMonth={setSelectedMonth}
            onCopySummary={handleCopySummary}
            onExportCsv={handleExportCsv}
            onLoadSample={() => handleLoadSample(false)}
          />
        )}

        {activeTab === 'logs' && (
          <LogsView
            entries={entries}
            onAddEntry={() => setEditingEntry(null)}
            onEditEntry={(entry) => setEditingEntry(entry)}
            onDeleteEntry={(entry) =>
              setConfirmState({
                title: 'Delete Study Entry',
                message: `Remove your ${entry.subject} session on ${entry.date}?`,
                confirmLabel: 'Delete',
                onConfirm: () => {
                  setEntries((prev) => prev.filter((e) => e.id !== entry.id));
                  setConfirmState(null);
                  notify('Entry deleted', 'info');
                },
              })
            }
            onClearAll={() =>
              setConfirmState({
                title: 'Clear All Logs',
                message: 'Delete all saved study sessions? This cannot be undone.',
                confirmLabel: 'Clear All',
                onConfirm: () => {
                  setEntries([]);
                  setConfirmState(null);
                  notify('All logs cleared', 'info');
                },
              })
            }
            onExportCsv={handleExportCsv}
          />
        )}

        {activeTab === 'android' && (
          <AndroidView
            entries={entries}
            classes={classes}
            settings={settings}
            sleepEntries={sleepEntries}
            sleepSettings={sleepSettings}
            onImportBackup={(payload) => {
              setEntries(payload.entries);
              setClasses(payload.classes);
              setSettings(payload.settings);
              if (payload.sleepEntries) setSleepEntries(payload.sleepEntries);
              if (payload.sleepSettings) setSleepSettings(payload.sleepSettings);
              notify(
                `Imported ${payload.entries.length} sessions, ${payload.sleepEntries?.length ?? 0} sleep records, and ${payload.classes.length} classes`,
              );
            }}
            onNotify={notify}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb zone, compact 56px height) */}
      {!minimalFocus && (
        <nav
          aria-label="Mobile navigation"
          className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-6 px-0.5 pb-safe"
        >
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center gap-0.5 h-14 text-[10px] font-medium transition-colors ${
                  active ? 'text-indigo-600 font-semibold' : 'text-slate-500'
                }`}
              >
                <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="truncate max-w-full">{label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Modals */}
      {showDistractionModal && (
        <DistractionModal
          onClose={() => setShowDistractionModal(false)}
          onSelectReason={(reason) => {
            setTimer((prev) => ({
              ...prev,
              distractions: [...prev.distractions, reason],
            }));
            setShowDistractionModal(false);
            notify('Logged — take a deep breath and refocus', 'info');
          }}
        />
      )}

      {editingEntry !== undefined && (
        <EntryModal
          entry={editingEntry}
          defaultSubject={selectedSubject}
          onClose={() => setEditingEntry(undefined)}
          onSave={(payload) => {
            if (payload.id) {
              setEntries((prev) =>
                prev.map((e) => (e.id === payload.id ? { ...payload, id: payload.id } : e)),
              );
            } else {
              setEntries((prev) => [{ ...payload, id: makeId('s') }, ...prev]);
              setSelectedMonth(payload.date.slice(0, 7));
            }
            setEditingEntry(undefined);
            notify('Entry saved');
          }}
        />
      )}

      {editingClass !== undefined && (
        <ClassModal
          item={editingClass}
          onClose={() => setEditingClass(undefined)}
          onSave={(payload) => {
            if (payload.id) {
              setClasses((prev) =>
                prev.map((c) => (c.id === payload.id ? { ...payload, id: payload.id } : c)),
              );
            } else {
              setClasses((prev) => [...prev, { ...payload, id: makeId('c') }]);
            }
            setEditingClass(undefined);
            notify('Class saved');
          }}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          settings={settings}
          onClose={() => setShowSettingsModal(false)}
          onSave={(next) => {
            setSettings(next);
            setShowSettingsModal(false);
            notify('Study goals updated');
          }}
        />
      )}

      {confirmState && (
        <ConfirmModal
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel={confirmState.confirmLabel}
          onCancel={() => setConfirmState(null)}
          onConfirm={confirmState.onConfirm}
        />
      )}

      <OfflineIndicator />

      {/* Toast stack */}
      <div
        aria-live="polite"
        className="fixed bottom-18 sm:bottom-5 right-4 z-50 flex flex-col gap-2 pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold text-white shadow-lg ${
              t.type === 'error'
                ? 'bg-rose-600'
                : t.type === 'info'
                  ? 'bg-slate-900'
                  : 'bg-emerald-600'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
