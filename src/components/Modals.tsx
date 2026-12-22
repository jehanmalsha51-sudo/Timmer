import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { ClassItem, DayOfWeek, StudyEntry, StudySettings } from '../types';
import { DAY_ORDER, DISTRACTION_REASONS, SUBJECTS, getTodayStr } from '../utils/studyLogic';

interface ModalShellProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

const ModalShell: React.FC<ModalShellProps> = ({
  title,
  onClose,
  children,
  maxWidthClass = 'max-w-md',
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/55 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-xl overflow-hidden max-h-[92vh] overflow-y-auto`}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="p-2 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const DistractionModal: React.FC<{
  onClose: () => void;
  onSelectReason: (reason: string) => void;
}> = ({ onClose, onSelectReason }) => (
  <ModalShell title="Quick reset — you have got this" onClose={onClose} maxWidthClass="max-w-sm">
    <div className="p-5 space-y-4">
      <p className="text-xs text-slate-500">
        What pulled your focus? Logging the trigger helps you spot and reduce it over the month.
      </p>
      <div className="grid grid-cols-1 gap-2">
        {DISTRACTION_REASONS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => onSelectReason(item.value)}
            className="px-4 py-3 min-h-[48px] text-left rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-300 transition-colors"
          >
            <span className="block text-sm font-semibold text-slate-900">{item.label}</span>
            <span className="block text-xs text-slate-500">{item.hint}</span>
          </button>
        ))}
      </div>
      <p className="text-xs text-center text-indigo-600 font-medium">
        Tip: Put your phone face-down across the room for the next 20 minutes.
      </p>
    </div>
  </ModalShell>
);

export const EntryModal: React.FC<{
  entry: StudyEntry | null;
  defaultSubject: string;
  onClose: () => void;
  onSave: (entry: Omit<StudyEntry, 'id'> & { id?: string }) => void;
}> = ({ entry, defaultSubject, onClose, onSave }) => {
  const [date, setDate] = useState(entry ? entry.date : getTodayStr());
  const [hours, setHours] = useState(entry ? String(Math.floor(entry.durationSec / 3600)) : '1');
  const [minutes, setMinutes] = useState(entry ? String(Math.floor((entry.durationSec % 3600) / 60)) : '0');
  const [subject, setSubject] = useState(entry ? entry.subject || 'Combined Maths' : defaultSubject);
  const [distractions, setDistractions] = useState(
    entry && Array.isArray(entry.distractions) ? String(entry.distractions.length) : '0',
  );
  const [note, setNote] = useState(entry ? entry.note || '' : '');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedHours = hours.trim() === '' ? 0 : parseInt(hours, 10);
    const parsedMinutes = minutes.trim() === '' ? 0 : parseInt(minutes, 10);
    const parsedDistractions = distractions.trim() === '' ? 0 : parseInt(distractions, 10);

    if (Number.isNaN(parsedHours) || parsedHours < 0 || parsedHours > 24) {
      setError('Enter hours between 0 and 24.');
      return;
    }
    if (Number.isNaN(parsedMinutes) || parsedMinutes < 0 || parsedMinutes > 59) {
      setError('Enter minutes between 0 and 59.');
      return;
    }

    const durSec = parsedHours * 3600 + parsedMinutes * 60;
    if (!date || durSec <= 0) {
      setError('Enter a valid date and duration greater than 0.');
      return;
    }

    const distractionCount = Number.isNaN(parsedDistractions) ? 0 : Math.min(99, Math.max(0, parsedDistractions));
    const existingDistractions = entry?.distractions ?? [];
    const nextDistractions =
      distractionCount === existingDistractions.length
        ? existingDistractions
        : Array.from({ length: distractionCount }, (_, i) => existingDistractions[i] || 'Other');

    onSave({
      id: entry?.id,
      date,
      durationSec: durSec,
      subject,
      note: note.trim(),
      distractions: nextDistractions,
    });
  };

  return (
    <ModalShell title={entry ? 'Edit Study Entry' : 'Add Study Entry'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="col-span-2 block">
            <span className="block text-xs font-semibold text-slate-700 mb-1">Date</span>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 min-h-[42px] text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-semibold text-slate-700 mb-1">Hours</span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              autoComplete="off"
              placeholder="0"
              value={hours}
              onChange={(e) => {
                setHours(e.target.value.replace(/\D/g, ''));
                if (error) setError('');
              }}
              className="w-full px-3 py-2 min-h-[44px] text-base sm:text-sm font-mono-tabular border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-semibold text-slate-700 mb-1">Minutes</span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              autoComplete="off"
              placeholder="0"
              value={minutes}
              onChange={(e) => {
                setMinutes(e.target.value.replace(/\D/g, ''));
                if (error) setError('');
              }}
              className="w-full px-3 py-2 min-h-[44px] text-base sm:text-sm font-mono-tabular border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="block text-xs font-semibold text-slate-700 mb-1">Subject</span>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 min-h-[44px] text-base sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="block text-xs font-semibold text-slate-700 mb-1">Distractions</span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              autoComplete="off"
              placeholder="0"
              value={distractions}
              onChange={(e) => setDistractions(e.target.value.replace(/\D/g, ''))}
              className="w-full px-3 py-2 min-h-[44px] text-base sm:text-sm font-mono-tabular border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>
        </div>

        <label className="block">
          <span className="block text-xs font-semibold text-slate-700 mb-1">Topic / Note</span>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Mechanics Past Paper 2022"
            className="w-full px-3 py-2 min-h-[44px] text-base sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </label>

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
            Save Entry
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

export const ClassModal: React.FC<{
  item: ClassItem | null;
  onClose: () => void;
  onSave: (item: Omit<ClassItem, 'id'> & { id?: string }) => void;
}> = ({ item, onClose, onSave }) => {
  const [subject, setSubject] = useState(item?.subject || '');
  const [day, setDay] = useState<DayOfWeek>(item?.day || 'Saturday');
  const [start, setStart] = useState(item?.start || '08:00');
  const [end, setEnd] = useState(item?.end || '12:00');
  const [location, setLocation] = useState(item?.location || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    onSave({
      id: item?.id,
      subject: subject.trim(),
      day,
      start,
      end,
      location: location.trim(),
    });
  };

  return (
    <ModalShell title={item ? 'Edit Class' : 'Add Class'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <label className="block">
          <span className="block text-xs font-semibold text-slate-700 mb-1">Subject / Class Name</span>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Combined Maths Theory"
            className="w-full px-3 py-2 min-h-[42px] text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </label>

        <div className="grid grid-cols-3 gap-3">
          <label className="col-span-3 sm:col-span-1 block">
            <span className="block text-xs font-semibold text-slate-700 mb-1">Day</span>
            <select
              value={day}
              onChange={(e) => setDay(e.target.value as DayOfWeek)}
              className="w-full px-3 py-2 min-h-[42px] text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {DAY_ORDER.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="block text-xs font-semibold text-slate-700 mb-1">Start</span>
            <input
              type="time"
              required
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="w-full px-3 py-2 min-h-[42px] text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-semibold text-slate-700 mb-1">End</span>
            <input
              type="time"
              required
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className="w-full px-3 py-2 min-h-[42px] text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>
        </div>

        <label className="block">
          <span className="block text-xs font-semibold text-slate-700 mb-1">
            Location / Teacher / Online (optional)
          </span>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Nugegoda / Main Hall"
            className="w-full px-3 py-2 min-h-[42px] text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </label>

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
            Save Class
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

export const SettingsModal: React.FC<{
  settings: StudySettings;
  onClose: () => void;
  onSave: (settings: StudySettings) => void;
}> = ({ settings, onClose, onSave }) => {
  const [weekdayGoal, setWeekdayGoal] = useState(String(settings.weekdayGoal));
  const [weekendGoal, setWeekendGoal] = useState(String(settings.weekendGoal));
  const [motto, setMotto] = useState(settings.motto);
  const [examDate, setExamDate] = useState(settings.examDate);
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedWeekday = parseFloat(weekdayGoal);
    const parsedWeekend = parseFloat(weekendGoal);
    onSave({
      weekdayGoal: Number.isFinite(parsedWeekday) ? Math.min(18, Math.max(1, parsedWeekday)) : 10,
      weekendGoal: Number.isFinite(parsedWeekend) ? Math.min(18, Math.max(1, parsedWeekend)) : 6,
      motto: motto.trim(),
      examDate,
      soundEnabled,
    });
  };

  return (
    <ModalShell title="Study Goals & Motivation" onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="block text-xs font-semibold text-slate-700 mb-1">Weekday Goal (Mon–Fri)</span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="10"
              value={weekdayGoal}
              onChange={(e) => setWeekdayGoal(e.target.value.replace(/[^0-9.]/g, ''))}
              className="w-full px-3 py-2 min-h-[44px] text-base sm:text-sm font-mono-tabular border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-semibold text-slate-700 mb-1">Weekend Goal (Sat–Sun)</span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="6"
              value={weekendGoal}
              onChange={(e) => setWeekendGoal(e.target.value.replace(/[^0-9.]/g, ''))}
              className="w-full px-3 py-2 min-h-[44px] text-base sm:text-sm font-mono-tabular border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>
        </div>

        <label className="block">
          <span className="block text-xs font-semibold text-slate-700 mb-1">Personal A/L Goal / Motto</span>
          <input
            type="text"
            value={motto}
            onChange={(e) => setMotto(e.target.value)}
            placeholder="e.g. 3 A's in A/L — stay consistent every day."
            className="w-full px-3 py-2 min-h-[42px] text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </label>

        <label className="block">
          <span className="block text-xs font-semibold text-slate-700 mb-1">A/L Exam Date (optional)</span>
          <input
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="w-full px-3 py-2 min-h-[42px] text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </label>

        <label className="flex items-center gap-3 text-xs text-slate-700 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={soundEnabled}
            onChange={(e) => setSoundEnabled(e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span>Play gentle chime when Focus Timer finishes</span>
        </label>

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
            Save Goals
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

export const ConfirmModal: React.FC<{
  title: string;
  message: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}> = ({ title, message, confirmLabel, onCancel, onConfirm }) => (
  <ModalShell title={title} onClose={onCancel} maxWidthClass="max-w-sm">
    <div className="p-5 space-y-5">
      <p className="text-sm text-slate-600">{message}</p>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="px-4 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700"
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </ModalShell>
);
