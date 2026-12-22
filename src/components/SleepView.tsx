import React, { useMemo, useState } from 'react';
import {
  AlarmClock,
  AlertTriangle,
  Download,
  Moon,
  Pencil,
  Play,
  Plus,
  Square,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { SleepEntry, SleepSettings, SleepTimerState, SleepType } from '../types';
import {
  SLEEP_NOTES,
  calcSleepDurationSec,
  computeSleepStats,
  formatNapLimit,
} from '../utils/sleepLogic';
import { formatClock, formatHours, formatHuman, getTodayStr } from '../utils/studyLogic';

interface SleepViewProps {
  entries: SleepEntry[];
  settings: SleepSettings;
  timer: SleepTimerState;
  elapsedMs: number;
  onSelectTimerType: (type: SleepType) => void;
  onSetNapLimit: (minutes: number) => void;
  onStartSleep: () => void;
  onStopAndSaveSleep: (note: string) => void;
  onDiscardSleepTimer: () => void;
  onSaveEntry: (entry: Omit<SleepEntry, 'id'> & { id?: string }) => void;
  onDeleteEntry: (entry: SleepEntry) => void;
  onSaveSettings: (settings: SleepSettings) => void;
  onLoadSample: () => void;
  onExportCsv: () => void;
}

const NAP_PRESETS = [20, 30, 45, 60];

export const SleepView: React.FC<SleepViewProps> = ({
  entries,
  settings,
  timer,
  elapsedMs,
  onSelectTimerType,
  onSetNapLimit,
  onStartSleep,
  onStopAndSaveSleep,
  onDiscardSleepTimer,
  onSaveEntry,
  onDeleteEntry,
  onSaveSettings,
  onLoadSample,
  onExportCsv,
}) => {
  const [liveNote, setLiveNote] = useState('');
  const [editingEntry, setEditingEntry] = useState<SleepEntry | null | undefined>(undefined);
  const [showTargets, setShowTargets] = useState(false);

  const stats = useMemo(() => computeSleepStats(entries, settings, 7), [entries, settings]);
  const sortedEntries = useMemo(
    () =>
      [...entries].sort(
        (a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime),
      ),
    [entries],
  );

  const dailyBudgetHours = Number((settings.nightTargetHours + settings.maxNapMinutes / 60).toFixed(2));
  const maxChartY = Math.max(
    dailyBudgetHours + 2,
    ...stats.dailySeries.map((d) => d.totalHours),
    10,
  );

  const isNap = timer.type === 'nap';
  const isRunning = timer.status === 'running';
  const napOverLimit = isRunning && isNap && elapsedMs >= timer.napLimitMin * 60 * 1000;
  const displayClockMs =
    isRunning && isNap
      ? Math.max(0, timer.napLimitMin * 60 * 1000 - elapsedMs)
      : elapsedMs;

  return (
    <div className="space-y-5">
      {/* Live Sleep & Nap Tracker */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div
          className={`lg:col-span-7 rounded-2xl border overflow-hidden transition-colors ${
            napOverLimit
              ? 'bg-rose-50 border-rose-300'
              : isRunning
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="px-5 sm:px-7 pt-5 pb-6 text-center">
            <div className="flex items-center justify-between gap-2 mb-5 flex-wrap">
              <div
                role="group"
                aria-label="Sleep type"
                className={`inline-flex p-1 rounded-xl ${
                  isRunning && !napOverLimit ? 'bg-slate-800' : 'bg-slate-100'
                }`}
              >
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => onSelectTimerType('nap')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap disabled:cursor-not-allowed ${
                    isNap
                      ? isRunning && !napOverLimit
                        ? 'bg-slate-700 text-white'
                        : 'bg-white text-indigo-600 shadow-xs'
                      : isRunning && !napOverLimit
                        ? 'text-slate-400'
                        : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Daytime Nap</span>
                </button>
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => onSelectTimerType('night')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap disabled:cursor-not-allowed ${
                    !isNap
                      ? isRunning && !napOverLimit
                        ? 'bg-slate-700 text-white'
                        : 'bg-white text-indigo-600 shadow-xs'
                      : isRunning && !napOverLimit
                        ? 'text-slate-400'
                        : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Night Sleep</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowTargets((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  isRunning && !napOverLimit
                    ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <AlarmClock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Targets</span>
              </button>
            </div>

            {isNap && (
              <div className="mb-4 flex items-center justify-center gap-1.5 flex-wrap">
                {NAP_PRESETS.map((min) => (
                  <button
                    key={min}
                    type="button"
                    disabled={isRunning}
                    onClick={() => onSetNapLimit(min)}
                    className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap disabled:opacity-60 ${
                      timer.napLimitMin === min
                        ? isRunning && !napOverLimit
                          ? 'border-indigo-400 bg-indigo-500/20 text-indigo-200'
                          : 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : isRunning && !napOverLimit
                          ? 'border-slate-700 bg-slate-800 text-slate-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300'
                    }`}
                  >
                    {min} min limit
                  </button>
                ))}
              </div>
            )}

            <div className="my-3 select-none">
              <div
                data-testid="sleep-timer-display"
                className={`tabular-nums tracking-tight text-5xl sm:text-6xl font-extrabold leading-none ${
                  napOverLimit
                    ? 'text-rose-700'
                    : isRunning
                      ? 'text-white'
                      : 'text-slate-900'
                }`}
              >
                {napOverLimit ? `+${formatClock(elapsedMs - timer.napLimitMin * 60 * 1000)}` : formatClock(displayClockMs)}
              </div>
              <p
                className={`mt-2.5 text-xs font-medium tabular-nums ${
                  napOverLimit
                    ? 'text-rose-700'
                    : isRunning
                      ? 'text-slate-300'
                      : 'text-slate-500'
                }`}
              >
                {napOverLimit
                  ? `Nap limit passed (${timer.napLimitMin}m) — wake up now to save study time`
                  : isRunning
                    ? `${isNap ? 'Power nap countdown' : 'Tracking night sleep'} · Started ${timer.startEpoch ? new Date(timer.startEpoch).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}`
                    : isNap
                      ? `Daily nap budget: ${formatNapLimit(settings.maxNapMinutes)} · Night target: ${settings.nightTargetHours.toFixed(1)}h`
                      : `Target wake time: ${settings.wakeGoalTime} · Night target: ${settings.nightTargetHours.toFixed(1)}h`}
              </p>
            </div>

            <div className="max-w-md mx-auto mt-4">
              <label className="sr-only" htmlFor="sleep-live-note">
                Sleep or nap reason
              </label>
              <input
                id="sleep-live-note"
                type="text"
                value={liveNote}
                onChange={(e) => setLiveNote(e.target.value)}
                placeholder="Reason / trigger (e.g. post-lunch crash, tired after class)"
                className={`w-full px-3.5 py-2 min-h-[42px] text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  isRunning && !napOverLimit
                    ? 'bg-slate-800 border-slate-700 text-white placeholder:text-slate-400'
                    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
                }`}
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {!isRunning ? (
                <button
                  type="button"
                  onClick={onStartSleep}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[46px] rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors min-w-[160px]"
                >
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>{isNap ? 'Start Nap' : 'Start Night Sleep'}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onStopAndSaveSleep(liveNote.trim());
                      setLiveNote('');
                    }}
                    className={`inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[46px] rounded-xl text-sm font-semibold text-white transition-colors min-w-[160px] ${
                      napOverLimit
                        ? 'bg-rose-600 hover:bg-rose-700'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    <Square className="w-4 h-4" aria-hidden="true" />
                    <span>Wake Up &amp; Save</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDiscardSleepTimer}
                    className={`px-4 py-3 min-h-[46px] rounded-xl text-sm font-medium transition-colors ${
                      napOverLimit
                        ? 'text-rose-700 hover:bg-rose-100'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    Discard
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-3 min-h-[46px] rounded-xl text-sm font-semibold border transition-colors ${
                  isRunning && !napOverLimit
                    ? 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Log Manually</span>
              </button>
            </div>
          </div>

          {showTargets && (
            <SleepTargetsInline
              settings={settings}
              onSave={(next) => {
                onSaveSettings(next);
                setShowTargets(false);
              }}
              onCancel={() => setShowTargets(false)}
            />
          )}
        </div>

        {/* Right Side: KPI Summary */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-3 sm:gap-4">
          <div
            className={`rounded-2xl border p-4 sm:p-5 ${
              stats.todayNapOverSec > 0
                ? 'bg-rose-50 border-rose-200'
                : 'bg-white border-slate-200'
            }`}
          >
            <p className="text-xs font-semibold text-slate-500">Today&apos;s Daytime Naps</p>
            <p
              className={`text-2xl font-bold font-mono-tabular mt-1 ${
                stats.todayNapOverSec > 0 ? 'text-rose-700' : 'text-slate-900'
              }`}
            >
              {formatHuman(stats.todayNapSec)}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {stats.todayNapOverSec > 0
                ? `${formatHuman(stats.todayNapOverSec)} over ${formatNapLimit(settings.maxNapMinutes)} limit`
                : `Limit: ${formatNapLimit(settings.maxNapMinutes)}`}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <p className="text-xs font-semibold text-slate-500">Today&apos;s Night Sleep</p>
            <p className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
              {formatHuman(stats.todayNightSec)}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Target: {settings.nightTargetHours.toFixed(1)}h · Wake {settings.wakeGoalTime}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <p className="text-xs font-semibold text-slate-500">7-Day Daily Avg</p>
            <p className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
              {formatHours(stats.weekAvgDailySec)}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {stats.onTargetDays}/7 days on budget
            </p>
          </div>

          <div
            className={`rounded-2xl border p-4 sm:p-5 ${
              stats.weekExtraLostSec > 0
                ? 'bg-amber-50 border-amber-200'
                : 'bg-white border-slate-200'
            }`}
          >
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              {stats.weekExtraLostSec > 0 && (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
              )}
              <span>Lost to Oversleep</span>
            </p>
            <p
              className={`text-2xl font-bold font-mono-tabular mt-1 ${
                stats.weekExtraLostSec > 0 ? 'text-amber-800' : 'text-emerald-700'
              }`}
            >
              {formatHours(stats.weekExtraLostSec)}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Extra hours this week above target
            </p>
          </div>
        </div>
      </section>

      {/* 7-Day Sleep vs Nap Chart */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Last 7 Days — Night Sleep vs Daytime Naps</h2>
            <p className="text-xs text-slate-500">
              Indigo = night sleep · Rose = daytime naps · Dashed line = {dailyBudgetHours}h daily budget
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLoadSample}
              className="px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold text-indigo-600 hover:bg-indigo-50 transition-colors whitespace-nowrap"
            >
              Load sample week
            </button>
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="h-64 w-full" data-testid="sleep-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.dailySeries} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickLine={false}
                axisLine={{ stroke: '#e2e8f0' }}
              />
              <YAxis
                domain={[0, Math.ceil(maxChartY)]}
                tickFormatter={(v) => `${v}h`}
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                formatter={(value: unknown, name: unknown) => [
                  `${Number(value).toFixed(2)}h`,
                  name === 'nightHours' ? 'Night Sleep' : 'Daytime Nap',
                ]}
                labelFormatter={(label, payload) => {
                  const row = payload?.[0]?.payload as { date?: string } | undefined;
                  return row?.date ? `${label} (${row.date})` : String(label);
                }}
                contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }}
              />
              <ReferenceLine
                y={dailyBudgetHours}
                stroke="#64748b"
                strokeDasharray="4 4"
                strokeWidth={1.5}
              />
              <Bar dataKey="nightHours" stackId="sleep" fill="#4f46e5" maxBarSize={38} />
              <Bar
                dataKey="napHours"
                stackId="sleep"
                fill="#e11d48"
                radius={[4, 4, 0, 0]}
                maxBarSize={38}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Sleep Logs Table */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">Sleep &amp; Nap Log</h2>
          <span className="text-xs text-slate-500 font-mono-tabular">
            {sortedEntries.length} {sortedEntries.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {sortedEntries.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-slate-500">
            No sleep records yet. Start a nap timer above, click <strong>Log Manually</strong>, or load a sample week.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Trigger / Note</th>
                  <th className="px-4 py-3 text-right">Duration</th>
                  <th className="px-4 py-3 text-right w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sortedEntries.map((entry) => {
                  const isLongNap =
                    entry.type === 'nap' && entry.durationSec > settings.maxNapMinutes * 60;
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-900 font-mono-tabular whitespace-nowrap">
                        {entry.date}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-semibold text-xs">
                        <span
                          className={
                            entry.type === 'nap' ? 'text-rose-600' : 'text-indigo-700'
                          }
                        >
                          {entry.type === 'nap' ? 'Daytime Nap' : 'Night Sleep'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 font-mono-tabular whitespace-nowrap text-xs">
                        {entry.startTime} – {entry.endTime}
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-xs truncate">
                        {entry.note || '—'}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-bold font-mono-tabular whitespace-nowrap ${
                          isLongNap ? 'text-rose-600' : 'text-slate-900'
                        }`}
                      >
                        {formatHuman(entry.durationSec)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingEntry(entry)}
                            aria-label={`Edit sleep entry on ${entry.date}`}
                            className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry)}
                            aria-label={`Delete sleep entry on ${entry.date}`}
                            className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editingEntry !== undefined && (
        <SleepEntryModal
          entry={editingEntry}
          onClose={() => setEditingEntry(undefined)}
          onSave={(payload) => {
            onSaveEntry(payload);
            setEditingEntry(undefined);
          }}
        />
      )}
    </div>
  );
};

const SleepTargetsInline: React.FC<{
  settings: SleepSettings;
  onSave: (next: SleepSettings) => void;
  onCancel: () => void;
}> = ({ settings, onSave, onCancel }) => {
  const [nightTargetHours, setNightTargetHours] = useState(settings.nightTargetHours);
  const [maxNapMinutes, setMaxNapMinutes] = useState(settings.maxNapMinutes);
  const [wakeGoalTime, setWakeGoalTime] = useState(settings.wakeGoalTime);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          nightTargetHours: Math.min(12, Math.max(4, Number(nightTargetHours) || 7)),
          maxNapMinutes: Math.min(180, Math.max(0, Math.round(Number(maxNapMinutes) || 0))),
          wakeGoalTime: wakeGoalTime || '05:30',
        });
      }}
      className="bg-slate-50 border-t border-slate-200 px-5 py-4 text-left space-y-3"
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className="block">
          <span className="block text-xs font-semibold text-slate-700 mb-1">Night Target (hrs)</span>
          <input
            type="number"
            min={4}
            max={12}
            step={0.5}
            value={nightTargetHours}
            onChange={(e) => setNightTargetHours(parseFloat(e.target.value) || 7)}
            className="w-full px-3 py-2 min-h-[40px] text-sm font-mono-tabular bg-white border border-slate-200 rounded-xl"
          />
        </label>
        <label className="block">
          <span className="block text-xs font-semibold text-slate-700 mb-1">Max Nap Limit (min)</span>
          <input
            type="number"
            min={0}
            max={180}
            step={5}
            value={maxNapMinutes}
            onChange={(e) => setMaxNapMinutes(parseInt(e.target.value, 10) || 0)}
            className="w-full px-3 py-2 min-h-[40px] text-sm font-mono-tabular bg-white border border-slate-200 rounded-xl"
          />
        </label>
        <label className="block">
          <span className="block text-xs font-semibold text-slate-700 mb-1">Wake-Up Goal</span>
          <input
            type="time"
            value={wakeGoalTime}
            onChange={(e) => setWakeGoalTime(e.target.value)}
            className="w-full px-3 py-2 min-h-[40px] text-sm font-mono-tabular bg-white border border-slate-200 rounded-xl"
          />
        </label>
      </div>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 min-h-[38px] rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
        >
          Save Targets
        </button>
      </div>
    </form>
  );
};

const SleepEntryModal: React.FC<{
  entry: SleepEntry | null;
  onClose: () => void;
  onSave: (entry: Omit<SleepEntry, 'id'> & { id?: string }) => void;
}> = ({ entry, onClose, onSave }) => {
  const [date, setDate] = useState(entry?.date || getTodayStr());
  const [type, setType] = useState<SleepType>(entry?.type || 'nap');
  const [startTime, setStartTime] = useState(entry?.startTime || (entry?.type === 'night' ? '23:30' : '14:00'));
  const [endTime, setEndTime] = useState(entry?.endTime || (entry?.type === 'night' ? '06:00' : '15:00'));
  const [note, setNote] = useState(entry?.note || '');
  const [error, setError] = useState('');

  const previewSec = calcSleepDurationSec(startTime, endTime);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || previewSec <= 0) {
      setError('Enter a valid start and end time.');
      return;
    }
    onSave({
      id: entry?.id,
      date,
      type,
      startTime,
      endTime,
      durationSec: previewSec,
      note: note.trim(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={entry ? 'Edit Sleep Entry' : 'Log Sleep or Nap'}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/55 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            {entry ? 'Edit Sleep Entry' : 'Log Sleep or Nap'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sleep entry modal"
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-semibold text-slate-700 mb-1">Wake Date</span>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 min-h-[42px] text-sm border border-slate-200 rounded-xl"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-slate-700 mb-1">Type</span>
              <select
                value={type}
                onChange={(e) => {
                  const next = e.target.value as SleepType;
                  setType(next);
                  if (!entry) {
                    setStartTime(next === 'night' ? '23:30' : '14:00');
                    setEndTime(next === 'night' ? '06:00' : '15:00');
                  }
                }}
                className="w-full px-3 py-2 min-h-[42px] text-sm border border-slate-200 rounded-xl"
              >
                <option value="nap">Daytime Nap</option>
                <option value="night">Night Sleep</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-semibold text-slate-700 mb-1">Start / Bed Time</span>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 min-h-[42px] text-sm font-mono-tabular border border-slate-200 rounded-xl"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-slate-700 mb-1">Wake Time</span>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 min-h-[42px] text-sm font-mono-tabular border border-slate-200 rounded-xl"
              />
            </label>
          </div>

          <p className="text-xs text-slate-500">
            Calculated duration:{' '}
            <strong className="text-slate-900 font-mono-tabular">{formatHuman(previewSec)}</strong>
          </p>

          <label className="block">
            <span className="block text-xs font-semibold text-slate-700 mb-1">Trigger / Note</span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Post-lunch crash"
              className="w-full px-3 py-2 min-h-[42px] text-sm border border-slate-200 rounded-xl"
            />
          </label>

          <div className="flex flex-wrap gap-1.5">
            {SLEEP_NOTES.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setNote(preset)}
                className="px-2.5 py-1 rounded-lg text-xs border border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
              >
                {preset}
              </button>
            ))}
          </div>

          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 min-h-[42px] rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 min-h-[42px] rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
            >
              Save Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
