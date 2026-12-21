import type { ClassItem, DayOfWeek, StudyEntry, StudySettings } from '../types';

export const SUBJECTS = [
  'Combined Maths',
  'Physics',
  'Chemistry',
  'Biology',
  'ICT',
  'Past Papers',
  'Class / Revision',
] as const;

export const SUBJECT_COLORS: Record<string, string> = {
  'Combined Maths': '#4f46e5',
  Physics: '#0284c7',
  Chemistry: '#059669',
  Biology: '#0d9488',
  ICT: '#7c3aed',
  'Past Papers': '#d97706',
  'Class / Revision': '#e11d48',
  Other: '#64748b',
};

export const DAY_ORDER: DayOfWeek[] = [
  'Saturday',
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
];

export const DISTRACTION_REASONS = [
  { value: 'Phone / Social Media', label: 'Phone / Social Media', hint: 'Messages, notifications, scrolling' },
  { value: 'YouTube / Reels', label: 'YouTube / Reels / TikTok', hint: 'Short-form video loop' },
  { value: 'Daydreaming / Overthinking', label: 'Daydreaming / Tiredness', hint: 'Mental fatigue or drifting' },
  { value: 'Noise / Interruptions', label: 'Noise / Interruptions', hint: 'Family, surroundings, calls' },
  { value: 'Other', label: 'Something else', hint: 'Unplanned break or detour' },
] as const;

export const QUOTES = [
  'Small daily discipline beats last-minute panic every single time.',
  'Your future self is watching what you do in the next 50 minutes.',
  'Put the phone away — one focused hour equals three distracted hours.',
  'A/L success is built quietly on ordinary days when nobody is watching.',
  'You do not need to be perfect today, just start the next block.',
];

export function pad2(n: number): string {
  return String(Math.floor(Math.abs(n))).padStart(2, '0');
}

export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function getTodayStr(now = new Date()): string {
  return toDateStr(now);
}

export function getTodayMonthKey(now = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
}

export function getDayName(dateStr: string): DayOfWeek {
  const [y, m, d] = dateStr.split('-').map(Number);
  const name = new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long' });
  return (DAY_ORDER.includes(name as DayOfWeek) ? name : 'Monday') as DayOfWeek;
}

export function isWeekendDate(dateStr: string): boolean {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dow = new Date(y, m - 1, d).getDay();
  return dow === 0 || dow === 6;
}

export function getGoalForDate(dateStr: string, settings: Pick<StudySettings, 'weekdayGoal' | 'weekendGoal'>): number {
  return isWeekendDate(dateStr) ? settings.weekendGoal : settings.weekdayGoal;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

export function formatClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor((s % 3600) / 60))}:${pad2(s % 60)}`;
}

export function formatHuman(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h === 0 && m === 0 && s > 0) return `${s}s`;
  return `${h}h ${pad2(m)}m`;
}

export function formatHours(sec: number): string {
  return `${(sec / 3600).toFixed(1)}h`;
}

export function calcDurationMin(start: string, end: string): number {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 0;
  let diff = eh * 60 + em - (sh * 60 + sm);
  if (diff < 0) diff += 1440;
  return diff;
}

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function computeStreak(entries: StudyEntry[], now = new Date()): number {
  const daySet = new Set(entries.map((e) => e.date));
  let streak = 0;
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!daySet.has(toDateStr(d))) {
    d.setDate(d.getDate() - 1);
  }
  while (daySet.has(toDateStr(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function computeExamCountdownDays(examDate: string, now = new Date()): number | null {
  if (!examDate) return null;
  const parts = examDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const exam = new Date(parts[0], parts[1] - 1, parts[2]);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.ceil((exam.getTime() - today.getTime()) / 86400000);
  return diffDays >= 0 ? diffDays : null;
}

export function getDailyQuote(now = new Date()): string {
  const startOfYear = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now.getTime() - startOfYear.getTime()) / 86400000);
  return QUOTES[Math.abs(dayOfYear) % QUOTES.length];
}

export interface MonthlyStats {
  monthKey: string;
  daysInMonth: number;
  entries: StudyEntry[];
  totalSec: number;
  daysWorked: number;
  dailyAvgSec: number;
  bestDay: { day: number; date: string; sec: number } | null;
  lowDay: { day: number; date: string; sec: number } | null;
  totalDistractions: number;
  avgDistractionsPerSession: number;
  dailySeries: Array<{
    day: string;
    date: string;
    hours: number;
    goal: number;
    metGoal: boolean;
  }>;
  subjectBreakdown: Array<{
    subject: string;
    sec: number;
    hours: number;
    pct: number;
    color: string;
  }>;
  distractionBreakdown: Array<{
    reason: string;
    count: number;
  }>;
  summaryText: string;
}

export function computeMonthlyStats(
  entries: StudyEntry[],
  monthKey: string,
  settings: Pick<StudySettings, 'weekdayGoal' | 'weekendGoal'>,
): MonthlyStats {
  const [year, month] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const mEntries = entries.filter((e) => e.date.startsWith(`${monthKey}-`));

  const byDay = new Map<number, number>();
  for (let d = 1; d <= daysInMonth; d++) byDay.set(d, 0);

  const bySubject = new Map<string, number>();
  const byDistraction = new Map<string, number>();
  let totalSec = 0;
  let totalDistractions = 0;

  for (const e of mEntries) {
    totalSec += e.durationSec;
    const dNum = parseInt(e.date.slice(8, 10), 10);
    if (!Number.isNaN(dNum) && dNum >= 1 && dNum <= daysInMonth) {
      byDay.set(dNum, (byDay.get(dNum) ?? 0) + e.durationSec);
    }
    const subj = e.subject || 'Other';
    bySubject.set(subj, (bySubject.get(subj) ?? 0) + e.durationSec);

    if (Array.isArray(e.distractions)) {
      totalDistractions += e.distractions.length;
      for (const r of e.distractions) {
        byDistraction.set(r, (byDistraction.get(r) ?? 0) + 1);
      }
    }
  }

  const dailySeries = Array.from({ length: daysInMonth }, (_, i) => {
    const dayNum = i + 1;
    const date = `${monthKey}-${pad2(dayNum)}`;
    const sec = byDay.get(dayNum) ?? 0;
    const hours = Number((sec / 3600).toFixed(2));
    const goal = getGoalForDate(date, settings);
    return { day: String(dayNum), date, hours, goal, metGoal: hours >= goal };
  });

  const worked = Array.from(byDay.entries())
    .filter(([, s]) => s > 0)
    .map(([day, sec]) => ({ day, date: `${monthKey}-${pad2(day)}`, sec }));

  const daysWorked = worked.length;
  const dailyAvgSec = daysWorked > 0 ? totalSec / daysWorked : 0;
  const bestDay = worked.length ? worked.reduce((a, b) => (b.sec > a.sec ? b : a)) : null;
  const lowDay = worked.length ? worked.reduce((a, b) => (b.sec < a.sec ? b : a)) : null;

  const subjectBreakdown = Array.from(bySubject.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([subject, sec]) => ({
      subject,
      sec,
      hours: Number((sec / 3600).toFixed(2)),
      pct: totalSec > 0 ? Math.round((sec / totalSec) * 100) : 0,
      color: SUBJECT_COLORS[subject] || '#64748b',
    }));

  const distractionBreakdown = Array.from(byDistraction.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([reason, count]) => ({ reason, count }));

  const avgDistractionsPerSession = mEntries.length > 0 ? totalDistractions / mEntries.length : 0;

  let summaryText = `No study hours logged for ${formatMonthLabel(monthKey)} yet. Track your daily sessions and weekend classes to build your monthly report.`;
  if (mEntries.length > 0 && bestDay) {
    const topSubj = subjectBreakdown[0];
    const topDist = distractionBreakdown[0];
    summaryText = `In ${formatMonthLabel(monthKey)}, you studied ${formatHuman(totalSec)} (${formatHours(totalSec)}) across ${daysWorked} days (${mEntries.length} sessions), averaging ${formatHours(dailyAvgSec)} per active day. Your strongest day was ${formatHours(bestDay.sec)} on ${bestDay.date}.${
      topSubj ? ` Top subject: ${topSubj.subject} (${formatHours(topSubj.sec)}).` : ''
    } You logged ${totalDistractions} distraction${totalDistractions === 1 ? '' : 's'}${
      topDist ? `, mostly from ${topDist.reason} (${topDist.count}x)` : ''
    }.`;
  }

  return {
    monthKey,
    daysInMonth,
    entries: mEntries,
    totalSec,
    daysWorked,
    dailyAvgSec,
    bestDay,
    lowDay,
    totalDistractions,
    avgDistractionsPerSession,
    dailySeries,
    subjectBreakdown,
    distractionBreakdown,
    summaryText,
  };
}

export function buildSampleMonth(
  monthKey: string,
  existingEntries: StudyEntry[],
  existingClasses: ClassItem[],
  now = new Date(),
): { entries: StudyEntry[]; classes: ClassItem[] } {
  const [y, m] = monthKey.split('-').map(Number);
  const currentMonth = getTodayMonthKey(now);
  const maxD = monthKey === currentMonth ? now.getDate() : new Date(y, m, 0).getDate();

  const cleaned = existingEntries.filter(
    (e) => !(e.note && e.note.startsWith('[Sample]') && e.date.startsWith(`${monthKey}-`)),
  );
  const subjCycle = ['Combined Maths', 'Physics', 'Chemistry', 'Past Papers'];
  const distPool = ['Phone / Social Media', 'YouTube / Reels', 'Daydreaming / Overthinking'];

  const generated: StudyEntry[] = [];
  for (let d = 1; d <= maxD; d++) {
    const ds = `${monthKey}-${pad2(d)}`;
    const wknd = isWeekendDate(ds);
    const s1 = subjCycle[d % 3];
    generated.push({
      id: makeId('s'),
      date: ds,
      durationSec: (wknd ? 3 : 5.5) * 3600,
      subject: s1,
      note: `[Sample] ${s1} theory & problems`,
      distractions: d % 2 === 0 ? [distPool[d % distPool.length]] : [],
    });
    generated.push({
      id: makeId('s'),
      date: ds,
      durationSec: (wknd ? 3 : 4) * 3600,
      subject: wknd ? 'Class / Revision' : subjCycle[(d + 1) % subjCycle.length],
      note: wknd ? '[Sample] Weekend tuition revision' : '[Sample] Evening past paper practice',
      distractions: d % 3 === 0 ? [distPool[0], distPool[1]] : [],
    });
  }

  const classes =
    existingClasses.length > 0
      ? existingClasses
      : [
          {
            id: makeId('c'),
            subject: 'Combined Maths Theory',
            day: 'Saturday' as DayOfWeek,
            start: '08:00',
            end: '12:00',
            location: 'Main Hall',
          },
          {
            id: makeId('c'),
            subject: 'Physics Revision',
            day: 'Sunday' as DayOfWeek,
            start: '08:30',
            end: '12:30',
            location: 'Science Center',
          },
        ];

  return {
    entries: [...generated.reverse(), ...cleaned],
    classes,
  };
}

export function buildCsvContent(entries: StudyEntry[], monthKey: string): string {
  const rows =
    monthKey && monthKey !== 'all'
      ? entries.filter((e) => e.date.startsWith(`${monthKey}-`))
      : [...entries];
  const esc = (v: string) => `"${String(v || '').replace(/"/g, '""')}"`;
  const lines = ['Date,Subject,Duration (Hours),Distractions,Note'];
  rows
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .forEach((e) => {
      const dc = Array.isArray(e.distractions) ? e.distractions.length : 0;
      lines.push([e.date, esc(e.subject), (e.durationSec / 3600).toFixed(2), dc, esc(e.note)].join(','));
    });
  return lines.join('\n');
}

export function computeClassBudget(classes: ClassItem[], weekendGoal: number) {
  let totalMin = 0;
  let satMin = 0;
  let sunMin = 0;
  for (const c of classes) {
    const dm = calcDurationMin(c.start, c.end);
    totalMin += dm;
    if (c.day === 'Saturday') satMin += dm;
    if (c.day === 'Sunday') sunMin += dm;
  }
  return {
    totalHours: totalMin / 60,
    satHours: satMin / 60,
    sunHours: sunMin / 60,
    satSelfStudyLeft: Math.max(0, weekendGoal - satMin / 60),
    sunSelfStudyLeft: Math.max(0, weekendGoal - sunMin / 60),
  };
}
