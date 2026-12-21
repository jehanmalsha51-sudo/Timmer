import React from 'react';
import { CalendarPlus, Pencil, Plus, Trash2 } from 'lucide-react';
import type { ClassItem, StudySettings } from '../types';
import { DAY_ORDER, calcDurationMin, computeClassBudget } from '../utils/studyLogic';

interface ClassesViewProps {
  classes: ClassItem[];
  settings: StudySettings;
  onAddClass: () => void;
  onEditClass: (item: ClassItem) => void;
  onDeleteClass: (item: ClassItem) => void;
  onLogClass: (item: ClassItem) => void;
}

export const ClassesView: React.FC<ClassesViewProps> = ({
  classes,
  settings,
  onAddClass,
  onEditClass,
  onDeleteClass,
  onLogClass,
}) => {
  const budget = computeClassBudget(classes, settings.weekendGoal);

  const grouped = DAY_ORDER.map((day) => ({
    day,
    items: classes
      .filter((c) => c.day === day)
      .sort((a, b) => a.start.localeCompare(b.start)),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Class Schedule Manager</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Track weekend tuition and weekday classes, then log attendance into your study hours in one tap.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddClass}
          className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Class</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500">Weekly Class Hours</p>
          <p className="text-3xl font-bold text-slate-900 font-mono-tabular mt-1">
            {budget.totalHours.toFixed(1)}h
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {classes.length} {classes.length === 1 ? 'class' : 'classes'} scheduled
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500">Saturday Classes</p>
          <p className="text-3xl font-bold text-indigo-600 font-mono-tabular mt-1">
            {budget.satHours.toFixed(1)}h
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {budget.satSelfStudyLeft.toFixed(1)}h self-study left to hit {settings.weekendGoal}h
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500">Sunday Classes</p>
          <p className="text-3xl font-bold text-indigo-600 font-mono-tabular mt-1">
            {budget.sunHours.toFixed(1)}h
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {budget.sunSelfStudyLeft.toFixed(1)}h self-study left to hit {settings.weekendGoal}h
          </p>
        </div>
      </div>

      {grouped.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 px-6 py-12 text-center space-y-2">
          <CalendarPlus className="w-8 h-8 text-indigo-500 mx-auto" aria-hidden="true" />
          <p className="text-sm font-bold text-slate-900">No classes added yet</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Add your Saturday and Sunday tuition classes to automatically track how much self-study time remains.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(({ day, items }) => {
            const isWknd = day === 'Saturday' || day === 'Sunday';
            return (
              <section key={day} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <h3 className={`text-xs font-bold ${isWknd ? 'text-indigo-700' : 'text-slate-700'}`}>
                    {day}
                  </h3>
                  <span className="text-xs text-slate-500">
                    {items.length} {items.length === 1 ? 'class' : 'classes'}
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const durHrs = (calcDurationMin(item.start, item.end) / 60).toFixed(1);
                    return (
                      <div
                        key={item.id}
                        className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-900">{item.subject}</span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="text-xs font-semibold text-indigo-700 font-mono-tabular">
                              {item.start} – {item.end} ({durHrs}h)
                            </span>
                          </div>
                          {item.location && (
                            <p className="text-xs text-slate-500 mt-0.5">{item.location}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onLogClass(item)}
                            className="px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors whitespace-nowrap"
                          >
                            Log Today
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditClass(item)}
                            aria-label={`Edit ${item.subject}`}
                            className="p-2.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteClass(item)}
                            aria-label={`Delete ${item.subject}`}
                            className="p-2.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
