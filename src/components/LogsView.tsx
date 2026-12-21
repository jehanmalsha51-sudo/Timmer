import React, { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { StudyEntry } from '../types';
import { SUBJECTS, formatHuman, formatMonthLabel } from '../utils/studyLogic';

interface LogsViewProps {
  entries: StudyEntry[];
  onAddEntry: () => void;
  onEditEntry: (entry: StudyEntry) => void;
  onDeleteEntry: (entry: StudyEntry) => void;
  onClearAll: () => void;
  onExportCsv: (monthKey: string) => void;
}

export const LogsView: React.FC<LogsViewProps> = ({
  entries,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
  onClearAll,
  onExportCsv,
}) => {
  const [query, setQuery] = useState('');
  const [monthFilter, setMonthFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');

  const months = useMemo(
    () => Array.from(new Set(entries.map((e) => e.date.slice(0, 7)))).sort().reverse(),
    [entries],
  );

  const effectiveMonth = months.includes(monthFilter) ? monthFilter : 'all';

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries
      .filter((e) => {
        if (effectiveMonth !== 'all' && !e.date.startsWith(`${effectiveMonth}-`)) return false;
        if (subjectFilter !== 'all' && e.subject !== subjectFilter) return false;
        if (q && !`${e.date} ${e.subject} ${e.note || ''}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [entries, effectiveMonth, subjectFilter, query]);

  const totalSec = filtered.reduce((s, e) => s + e.durationSec, 0);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label className="sr-only" htmlFor="logs-search-input">
              Search subject or topic
            </label>
            <input
              id="logs-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search subject or topic..."
              className="w-full pl-9 pr-3 py-2 min-h-[42px] text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
            />
          </div>

          <label className="sr-only" htmlFor="logs-month-select">
            Filter by month
          </label>
          <select
            id="logs-month-select"
            value={effectiveMonth}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="px-3 py-2 min-h-[42px] text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Months</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m)}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="logs-subject-select">
            Filter by subject
          </label>
          <select
            id="logs-subject-select"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-2 min-h-[42px] text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Subjects</option>
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onExportCsv(effectiveMonth)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onAddEntry}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Entry</span>
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between px-1 text-xs text-slate-600">
        <span>
          Showing <strong className="text-slate-900 font-mono-tabular">{filtered.length}</strong> sessions · Total:{' '}
          <strong className="text-slate-900 font-mono-tabular">{formatHuman(totalSec)}</strong>
        </span>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-rose-600 font-semibold hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-xs text-slate-500">
            No study sessions match your filter yet. Start the timer or click <strong>Add Entry</strong>.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Topic / Note</th>
                  <th className="px-4 py-3 text-center">Distractions</th>
                  <th className="px-4 py-3 text-right">Duration</th>
                  <th className="px-4 py-3 text-right w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((entry) => {
                  const dc = Array.isArray(entry.distractions) ? entry.distractions.length : 0;
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-900 font-mono-tabular whitespace-nowrap">
                        {entry.date}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-medium text-indigo-700">
                        {entry.subject || 'Other'}
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-xs truncate">
                        {entry.note || '—'}
                      </td>
                      <td className="px-4 py-3 text-center font-mono-tabular">
                        <span className={dc > 0 ? 'font-bold text-rose-600' : 'text-emerald-700'}>
                          {dc}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 font-mono-tabular whitespace-nowrap">
                        {formatHuman(entry.durationSec)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditEntry(entry)}
                            aria-label={`Edit entry on ${entry.date} for ${entry.subject}`}
                            className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry)}
                            aria-label={`Delete entry on ${entry.date} for ${entry.subject}`}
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
      </div>
    </div>
  );
};
