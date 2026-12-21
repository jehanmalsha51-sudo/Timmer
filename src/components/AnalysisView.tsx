import React, { useMemo } from 'react';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  FileText,
  TrendingUp,
  ZapOff,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { StudyEntry, StudySettings } from '../types';
import {
  computeMonthlyStats,
  formatHours,
  formatMonthLabel,
  shiftMonth,
} from '../utils/studyLogic';

interface AnalysisViewProps {
  entries: StudyEntry[];
  settings: StudySettings;
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
  onCopySummary: (summaryText: string) => void;
  onExportCsv: (monthKey: string) => void;
  onLoadSample: () => void;
}

export const AnalysisView: React.FC<AnalysisViewProps> = ({
  entries,
  settings,
  selectedMonth,
  onChangeMonth,
  onCopySummary,
  onExportCsv,
  onLoadSample,
}) => {
  const stats = useMemo(
    () => computeMonthlyStats(entries, selectedMonth, settings),
    [entries, selectedMonth, settings],
  );

  const topDistraction = stats.distractionBreakdown[0];
  const maxY = Math.max(settings.weekdayGoal + 2, ...stats.dailySeries.map((d) => d.hours), 10);

  return (
    <div className="space-y-5">
      {/* Month Switcher & Export */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonth(selectedMonth, -1))}
            aria-label="Previous month"
            className="p-2.5 min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <h2 className="min-w-[160px] text-center text-base sm:text-lg font-bold text-slate-900">
            {formatMonthLabel(selectedMonth)}
          </h2>
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonth(selectedMonth, 1))}
            aria-label="Next month"
            className="p-2.5 min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onCopySummary(stats.summaryText)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Copy Summary</span>
          </button>
          <button
            type="button"
            onClick={() => onExportCsv(selectedMonth)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Empty Banner */}
      {stats.entries.length === 0 && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-indigo-950">No study hours logged for this month yet</h3>
            <p className="text-xs text-indigo-800/80 mt-0.5">
              Start studying, add entries manually, or load a sample A/L month to preview your charts.
            </p>
          </div>
          <button
            type="button"
            onClick={onLoadSample}
            className="shrink-0 px-4 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
          >
            Load Sample Month
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1.5">
            <span>Total Studied</span>
            <Clock className="w-4 h-4 text-indigo-600" aria-hidden="true" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono-tabular">
            {formatHours(stats.totalSec)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {stats.daysWorked} days · {stats.entries.length} sessions
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1.5">
            <span>Daily Average</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono-tabular">
            {formatHours(stats.dailyAvgSec)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Weekday goal: {settings.weekdayGoal.toFixed(1)}h
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1.5">
            <span>Best Day</span>
            <Award className="w-4 h-4 text-amber-600" aria-hidden="true" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono-tabular">
            {stats.bestDay ? formatHours(stats.bestDay.sec) : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {stats.bestDay && stats.lowDay
              ? `${stats.bestDay.date.slice(5)} · Low ${formatHours(stats.lowDay.sec)}`
              : 'Low: —'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1.5">
            <span>Distractions</span>
            <ZapOff className="w-4 h-4 text-rose-600" aria-hidden="true" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono-tabular">
            {stats.totalDistractions}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Avg: {stats.avgDistractionsPerSession.toFixed(1)} / session
          </p>
        </div>
      </div>

      {/* Daily Study Hours Chart */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Daily Study Hours</h3>
            <p className="text-xs text-slate-500">
              Emerald bars met your daily target · dashed line shows weekday/weekend goal
            </p>
          </div>
          <span className="text-xs font-medium text-slate-600">
            Weekday {settings.weekdayGoal}h · Weekend {settings.weekendGoal}h
          </span>
        </div>
        <div className="h-72 w-full" data-testid="daily-hours-chart">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={stats.dailySeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={{ stroke: '#e2e8f0' }} />
              <YAxis
                domain={[0, Math.ceil(maxY)]}
                tickFormatter={(v) => `${v}h`}
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                formatter={(value: unknown, name: unknown) => [`${Number(value).toFixed(1)}h`, name === 'hours' ? 'Studied' : 'Goal']}
                labelFormatter={(label) => `${selectedMonth}-${String(label).padStart(2, '0')}`}
                contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }}
              />
              <Bar dataKey="hours" radius={[4, 4, 0, 0]} maxBarSize={22}>
                {stats.dailySeries.map((entry) => (
                  <Cell
                    key={entry.date}
                    fill={entry.metGoal ? '#059669' : entry.hours > 0 ? '#4f46e5' : '#e2e8f0'}
                  />
                ))}
              </Bar>
              <Line
                type="stepAfter"
                dataKey="goal"
                stroke="#64748b"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Subject & Distraction Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-slate-900">Subject Breakdown</h3>
            <p className="text-xs text-slate-500">Time balance across your A/L subjects</p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={
                    stats.subjectBreakdown.length > 0
                      ? stats.subjectBreakdown
                      : [{ subject: 'No data', hours: 1, color: '#e2e8f0' }]
                  }
                  dataKey="hours"
                  nameKey="subject"
                  innerRadius="58%"
                  outerRadius="85%"
                  paddingAngle={stats.subjectBreakdown.length > 1 ? 2 : 0}
                  stroke="#ffffff"
                  strokeWidth={2}
                >
                  {(stats.subjectBreakdown.length > 0
                    ? stats.subjectBreakdown
                    : [{ subject: 'No data', hours: 1, color: '#e2e8f0' }]
                  ).map((item) => (
                    <Cell key={item.subject} fill={item.color} />
                  ))}
                </Pie>
                {stats.subjectBreakdown.length > 0 && (
                  <Tooltip
                    formatter={(value: unknown) => [`${Number(value).toFixed(1)}h`, 'Studied']}
                    contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }}
                  />
                )}
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 space-y-2 text-xs">
            {stats.subjectBreakdown.length === 0 ? (
              <p className="text-center text-slate-400">No subjects logged yet</p>
            ) : (
              stats.subjectBreakdown.map((item) => (
                <div key={item.subject} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-slate-700 font-medium">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    {item.subject}
                  </span>
                  <span className="font-mono-tabular text-slate-900 font-semibold">
                    {formatHours(item.sec)} <span className="text-slate-400 font-normal">({item.pct}%)</span>
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-slate-900">Distraction Triggers</h3>
            <p className="text-xs text-slate-500">Spot what pulls you away so you can block it</p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={
                  stats.distractionBreakdown.length > 0
                    ? stats.distractionBreakdown
                    : [{ reason: 'None logged', count: 0 }]
                }
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="reason"
                  width={156}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }} />
                <Bar dataKey="count" fill="#e11d48" radius={[0, 6, 6, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-3 text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-100 leading-relaxed">
            {topDistraction
              ? `Top trigger: ${topDistraction.reason} (${topDistraction.count} times). Keep it out of reach during your next 50-minute focus block.`
              : 'Great discipline. Whenever you lose focus during a session, tap "I got distracted" to track patterns here.'}
          </p>
        </section>
      </div>

      {/* End-of-Month Summary */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5">
        <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-2">
          <FileText className="w-4 h-4 text-indigo-600" aria-hidden="true" />
          <span>End-of-Month Study Report</span>
        </h3>
        <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-xl p-4 border border-slate-100">
          {stats.summaryText}
        </p>
      </section>
    </div>
  );
};
