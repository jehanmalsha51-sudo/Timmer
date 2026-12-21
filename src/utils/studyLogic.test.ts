import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsvContent,
  calcDurationMin,
  computeClassBudget,
  computeExamCountdownDays,
  computeMonthlyStats,
  computeStreak,
  formatClock,
  formatHuman,
  isWeekendDate,
  shiftMonth,
} from './studyLogic';
import {
  DEFAULT_ANDROID_CONFIG,
  generateAndroidManifest,
  generateCapacitorConfig,
  generateGitHubWorkflow,
  isValidHexColor,
  isValidPackageId,
} from './androidBuilder';
import type { ClassItem, StudyEntry } from '../types';

test('formatClock formats hh:mm:ss cleanly', () => {
  assert.equal(formatClock(0), '00:00:00');
  assert.equal(formatClock(65_000), '00:01:05');
  assert.equal(formatClock(3_661_000), '01:01:01');
});

test('formatHuman shows seconds under 1m and hours/minutes otherwise', () => {
  assert.equal(formatHuman(45), '45s');
  assert.equal(formatHuman(3600 + 1800), '1h 30m');
  assert.equal(formatHuman(0), '0h 00m');
});

test('calcDurationMin handles normal and overnight ranges', () => {
  assert.equal(calcDurationMin('08:00', '12:00'), 240);
  assert.equal(calcDurationMin('23:00', '01:00'), 120);
  assert.equal(calcDurationMin('', '12:00'), 0);
});

test('isWeekendDate and shiftMonth behave accurately', () => {
  // 2026-12-19 is Saturday, 2026-12-20 is Sunday, 2026-12-21 is Monday
  assert.equal(isWeekendDate('2026-12-19'), true);
  assert.equal(isWeekendDate('2026-12-20'), true);
  assert.equal(isWeekendDate('2026-12-21'), false);
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
});

test('computeStreak counts consecutive days ending today or yesterday', () => {
  const entries: StudyEntry[] = [
    { id: '1', date: '2026-12-19', durationSec: 3600, subject: 'Physics', note: '', distractions: [] },
    { id: '2', date: '2026-12-18', durationSec: 3600, subject: 'Physics', note: '', distractions: [] },
    { id: '3', date: '2026-12-16', durationSec: 3600, subject: 'Physics', note: '', distractions: [] },
  ];
  assert.equal(computeStreak(entries, new Date(2026, 11, 19)), 2);
  assert.equal(computeStreak(entries, new Date(2026, 11, 20)), 2); // grace when nothing logged today yet
  assert.equal(computeStreak(entries, new Date(2026, 11, 21)), 0);
});

test('computeExamCountdownDays returns remaining days or null for past dates', () => {
  assert.equal(computeExamCountdownDays('2026-12-25', new Date(2026, 11, 19)), 6);
  assert.equal(computeExamCountdownDays('2026-12-19', new Date(2026, 11, 19)), 0);
  assert.equal(computeExamCountdownDays('2026-12-10', new Date(2026, 11, 19)), null);
});

test('computeMonthlyStats aggregates totals, subjects, and distractions', () => {
  const entries: StudyEntry[] = [
    { id: '1', date: '2026-12-01', durationSec: 36000, subject: 'Combined Maths', note: 'Calculus', distractions: ['Phone / Social Media'] },
    { id: '2', date: '2026-12-02', durationSec: 18000, subject: 'Physics', note: 'Optics', distractions: ['Phone / Social Media', 'YouTube / Reels'] },
  ];
  const stats = computeMonthlyStats(entries, '2026-12', { weekdayGoal: 10, weekendGoal: 6 });
  assert.equal(stats.totalSec, 54000);
  assert.equal(stats.daysWorked, 2);
  assert.equal(stats.bestDay?.date, '2026-12-01');
  assert.equal(stats.totalDistractions, 3);
  assert.equal(stats.subjectBreakdown[0].subject, 'Combined Maths');
  assert.equal(stats.distractionBreakdown[0].reason, 'Phone / Social Media');
  assert.equal(stats.dailySeries[0].metGoal, true);
  assert.equal(stats.dailySeries[1].metGoal, false);
});

test('computeClassBudget calculates remaining weekend self-study hours', () => {
  const classes: ClassItem[] = [
    { id: 'c1', subject: 'Maths', day: 'Saturday', start: '08:00', end: '12:00', location: 'Hall A' },
    { id: 'c2', subject: 'Physics', day: 'Sunday', start: '09:00', end: '11:30', location: 'Hall B' },
  ];
  const budget = computeClassBudget(classes, 6);
  assert.equal(budget.totalHours, 6.5);
  assert.equal(budget.satHours, 4);
  assert.equal(budget.satSelfStudyLeft, 2);
  assert.equal(budget.sunHours, 2.5);
  assert.equal(budget.sunSelfStudyLeft, 3.5);
});

test('buildCsvContent escapes quotes and filters by month', () => {
  const entries: StudyEntry[] = [
    { id: '1', date: '2026-12-01', durationSec: 3600, subject: 'Physics', note: 'Paper "A"', distractions: [] },
    { id: '2', date: '2026-11-01', durationSec: 3600, subject: 'ICT', note: 'Old', distractions: [] },
  ];
  const csv = buildCsvContent(entries, '2026-12');
  assert.ok(csv.includes('"Paper ""A"""'));
  assert.ok(!csv.includes('Old'));
});

test('androidBuilder validates packageId, color, and generates expected configs', () => {
  assert.equal(isValidPackageId('com.alfocustrack.app'), true);
  assert.equal(isValidPackageId('BadPackage'), false);
  assert.equal(isValidHexColor('#4f46e5'), true);
  assert.equal(isValidHexColor('4f46e5'), false);

  const cap = generateCapacitorConfig(DEFAULT_ANDROID_CONFIG);
  assert.ok(cap.includes("appId: 'com.alfocustrack.app'"));
  const manifest = generateAndroidManifest(DEFAULT_ANDROID_CONFIG);
  assert.ok(manifest.includes('android.permission.WAKE_LOCK'));
  const wf = generateGitHubWorkflow(DEFAULT_ANDROID_CONFIG);
  assert.ok(wf.includes('./gradlew assembleDebug'));
});
