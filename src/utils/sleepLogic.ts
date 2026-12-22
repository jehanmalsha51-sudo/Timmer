import type { SleepEntry, SleepSettings } from '../types';
import { calcDurationMin, makeId, pad2, toDateStr } from './studyLogic';

export const SLEEP_NOTES = [
  'Tired after class',
  'Post-lunch crash',
  'Stayed up late on phone',
  'Boredom / avoiding hard topic',
  'Sick or genuinely exhausted',
] as const;

export function calcSleepDurationSec(startTime: string, endTime: string): number {
  return calcDurationMin(startTime, endTime) * 60;
}

export function formatTimeHHMM(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatNapLimit(min: number): string {
  if (min <= 0) return '0m';
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export interface SleepDaySeriesItem {
  date: string;
  label: string;
  nightHours: number;
  napHours: number;
  totalHours: number;
  targetHours: number;
  extraHours: number;
}

export interface SleepStats {
  todayNightSec: number;
  todayNapSec: number;
  todayTotalSec: number;
  todayNapOverSec: number;
  weekAvgDailySec: number;
  weekNightAvgSec: number;
  weekNapTotalSec: number;
  weekExtraLostSec: number;
  dailySeries: SleepDaySeriesItem[];
  onTargetDays: number;
}

export function computeSleepStats(
  entries: SleepEntry[],
  settings: SleepSettings,
  days = 7,
  now = new Date(),
): SleepStats {
  const todayStr = toDateStr(now);
  const dailyTargetSec = settings.nightTargetHours * 3600 + settings.maxNapMinutes * 60;
  const maxNapSec = settings.maxNapMinutes * 60;

  let todayNightSec = 0;
  let todayNapSec = 0;
  for (const e of entries) {
    if (e.date === todayStr) {
      if (e.type === 'night') todayNightSec += e.durationSec;
      else todayNapSec += e.durationSec;
    }
  }

  const dailySeries: SleepDaySeriesItem[] = [];
  let weekTotalSec = 0;
  let weekNightSec = 0;
  let weekNapTotalSec = 0;
  let weekExtraLostSec = 0;
  let daysWithData = 0;
  let onTargetDays = 0;

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const ds = toDateStr(d);
    const dayEntries = entries.filter((e) => e.date === ds);
    const nightSec = dayEntries
      .filter((e) => e.type === 'night')
      .reduce((s, e) => s + e.durationSec, 0);
    const napSec = dayEntries
      .filter((e) => e.type === 'nap')
      .reduce((s, e) => s + e.durationSec, 0);
    const totalSec = nightSec + napSec;
    const extraSec = Math.max(0, totalSec - dailyTargetSec);

    if (totalSec > 0) {
      daysWithData++;
      weekTotalSec += totalSec;
      weekNightSec += nightSec;
      weekNapTotalSec += napSec;
      weekExtraLostSec += extraSec;
      if (totalSec <= dailyTargetSec && napSec <= maxNapSec) {
        onTargetDays++;
      }
    }

    dailySeries.push({
      date: ds,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      nightHours: Number((nightSec / 3600).toFixed(2)),
      napHours: Number((napSec / 3600).toFixed(2)),
      totalHours: Number((totalSec / 3600).toFixed(2)),
      targetHours: Number((dailyTargetSec / 3600).toFixed(2)),
      extraHours: Number((extraSec / 3600).toFixed(2)),
    });
  }

  return {
    todayNightSec,
    todayNapSec,
    todayTotalSec: todayNightSec + todayNapSec,
    todayNapOverSec: Math.max(0, todayNapSec - maxNapSec),
    weekAvgDailySec: daysWithData > 0 ? weekTotalSec / daysWithData : 0,
    weekNightAvgSec: daysWithData > 0 ? weekNightSec / daysWithData : 0,
    weekNapTotalSec,
    weekExtraLostSec,
    dailySeries,
    onTargetDays,
  };
}

export function buildSampleSleepWeek(existing: SleepEntry[], now = new Date()): SleepEntry[] {
  const cleaned = existing.filter((e) => !(e.note && e.note.startsWith('[Sample]')));
  const samplePatterns: Array<{
    nightStart: string;
    nightEnd: string;
    napStart?: string;
    napEnd?: string;
    napNote?: string;
  }> = [
    { nightStart: '23:30', nightEnd: '06:30', napStart: '14:00', napEnd: '15:45', napNote: '[Sample] Post-lunch crash' },
    { nightStart: '00:15', nightEnd: '07:00', napStart: '15:00', napEnd: '17:00', napNote: '[Sample] Boredom / avoiding hard topic' },
    { nightStart: '23:00', nightEnd: '06:00', napStart: '13:30', napEnd: '14:00', napNote: '[Sample] Short power nap' },
    { nightStart: '00:30', nightEnd: '07:30', napStart: '14:15', napEnd: '16:15', napNote: '[Sample] Tired after class' },
    { nightStart: '23:15', nightEnd: '06:00' },
    { nightStart: '23:45', nightEnd: '07:15', napStart: '14:30', napEnd: '16:00', napNote: '[Sample] Stayed up late on phone' },
    { nightStart: '23:00', nightEnd: '06:15', napStart: '14:00', napEnd: '14:25', napNote: '[Sample] Controlled power nap' },
  ];

  const generated: SleepEntry[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i));
    const ds = toDateStr(d);
    const p = samplePatterns[i];
    generated.push({
      id: makeId('sl'),
      date: ds,
      type: 'night',
      startTime: p.nightStart,
      endTime: p.nightEnd,
      durationSec: calcSleepDurationSec(p.nightStart, p.nightEnd),
      note: '[Sample] Night sleep',
    });
    if (p.napStart && p.napEnd) {
      generated.push({
        id: makeId('sl'),
        date: ds,
        type: 'nap',
        startTime: p.napStart,
        endTime: p.napEnd,
        durationSec: calcSleepDurationSec(p.napStart, p.napEnd),
        note: p.napNote || '[Sample] Daytime nap',
      });
    }
  }
  return [...generated.reverse(), ...cleaned];
}

export function buildSleepCsvContent(entries: SleepEntry[]): string {
  const esc = (v: string) => `"${String(v || '').replace(/"/g, '""')}"`;
  const lines = ['Date,Type,Start,End,Duration (Hours),Note'];
  entries
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime))
    .forEach((e) => {
      lines.push(
        [
          e.date,
          e.type === 'night' ? 'Night Sleep' : 'Daytime Nap',
          e.startTime,
          e.endTime,
          (e.durationSec / 3600).toFixed(2),
          esc(e.note),
        ].join(','),
      );
    });
  return lines.join('\n');
}
