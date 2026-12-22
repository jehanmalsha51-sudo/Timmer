import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSampleSleepWeek,
  buildSleepCsvContent,
  calcSleepDurationSec,
  computeSleepStats,
  formatNapLimit,
} from './sleepLogic';
import type { SleepEntry } from '../types';

test('calcSleepDurationSec handles overnight and daytime spans', () => {
  assert.equal(calcSleepDurationSec('23:30', '06:00'), 6.5 * 3600);
  assert.equal(calcSleepDurationSec('14:00', '15:45'), 1.75 * 3600);
});

test('formatNapLimit formats minutes and hours cleanly', () => {
  assert.equal(formatNapLimit(0), '0m');
  assert.equal(formatNapLimit(30), '30m');
  assert.equal(formatNapLimit(60), '1h');
  assert.equal(formatNapLimit(90), '1h 30m');
});

test('computeSleepStats detects wasted extra sleep and nap overages', () => {
  const now = new Date(2026, 11, 22);
  const entries: SleepEntry[] = [
    { id: '1', date: '2026-12-22', type: 'night', startTime: '23:00', endTime: '07:00', durationSec: 8 * 3600, note: '' },
    { id: '2', date: '2026-12-22', type: 'nap', startTime: '14:00', endTime: '16:00', durationSec: 2 * 3600, note: 'Crash' },
    { id: '3', date: '2026-12-21', type: 'night', startTime: '23:30', endTime: '06:30', durationSec: 7 * 3600, note: '' },
  ];
  const stats = computeSleepStats(
    entries,
    { nightTargetHours: 7, maxNapMinutes: 30, wakeGoalTime: '06:00' },
    7,
    now,
  );
  // Today total = 10h, daily budget = 7.5h -> 2.5h wasted
  assert.equal(stats.todayNightSec, 8 * 3600);
  assert.equal(stats.todayNapSec, 2 * 3600);
  assert.equal(stats.todayNapOverSec, 1.5 * 3600);
  assert.equal(stats.weekExtraLostSec, 2.5 * 3600);
  assert.equal(stats.onTargetDays, 1);
  assert.equal(stats.dailySeries.length, 7);
});

test('buildSampleSleepWeek and buildSleepCsvContent return structured data', () => {
  const sample = buildSampleSleepWeek([], new Date(2026, 11, 22));
  assert.ok(sample.length >= 7);
  const csv = buildSleepCsvContent(sample);
  assert.ok(csv.startsWith('Date,Type,Start,End,Duration (Hours),Note'));
  assert.ok(csv.includes('Night Sleep'));
  assert.ok(csv.includes('Daytime Nap'));
});
