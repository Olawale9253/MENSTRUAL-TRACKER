import { describe, expect, it } from 'vitest';
import { DailyLog } from '../types/cycle';
import { DEFAULT_SETTINGS } from './constants';
import { analyzeCycles, determineCyclePhase, extractCycleEpisodes } from './cycleEngine';
import { addDays, diffDays } from './date';

function makeLog(date: string, flow: DailyLog['flow'], symptoms: DailyLog['symptoms'] = []): DailyLog {
  return {
    date,
    flow,
    symptoms,
    moods: [],
    painLevel: 0,
    energyLevel: 3,
    notes: '',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('date helpers', () => {
  it('adds and diffs days accurately without UTC drift', () => {
    expect(addDays('2026-02-27', 3)).toBe('2026-03-02');
    expect(diffDays('2026-02-27', '2026-03-02')).toBe(3);
  });
});

describe('extractCycleEpisodes', () => {
  it('groups consecutive bleeding days and computes cycle lengths', () => {
    const logs: Record<string, DailyLog> = {
      '2026-01-01': makeLog('2026-01-01', 'light'),
      '2026-01-02': makeLog('2026-01-02', 'heavy'),
      '2026-01-03': makeLog('2026-01-03', 'medium'),
      '2026-01-04': makeLog('2026-01-04', 'light'),
      // Mid-cycle isolated spotting should not create a cycle start
      '2026-01-15': makeLog('2026-01-15', 'spotting'),
      // Next period 28 days after 2026-01-01
      '2026-01-29': makeLog('2026-01-29', 'medium'),
      '2026-01-30': makeLog('2026-01-30', 'heavy'),
      '2026-01-31': makeLog('2026-01-31', 'light'),
    };

    const episodes = extractCycleEpisodes(logs);
    expect(episodes).toHaveLength(2);
    expect(episodes[0]).toMatchObject({
      startDate: '2026-01-01',
      endDate: '2026-01-04',
      periodLength: 4,
      cycleLength: 28,
      peakFlow: 'heavy',
    });
    expect(episodes[1]).toMatchObject({
      startDate: '2026-01-29',
      endDate: '2026-01-31',
      periodLength: 3,
      cycleLength: null,
      peakFlow: 'heavy',
    });
  });
});

describe('analyzeCycles', () => {
  it('computes current cycle day, phase, and next period prediction', () => {
    const logs: Record<string, DailyLog> = {
      '2026-01-01': makeLog('2026-01-01', 'medium'),
      '2026-01-02': makeLog('2026-01-02', 'heavy'),
      '2026-01-03': makeLog('2026-01-03', 'light'),
      '2026-01-04': makeLog('2026-01-04', 'light'),
      '2026-01-29': makeLog('2026-01-29', 'medium'),
      '2026-01-30': makeLog('2026-01-30', 'heavy'),
      '2026-01-31': makeLog('2026-01-31', 'light'),
      '2026-02-01': makeLog('2026-02-01', 'light'),
    };

    const analysis = analyzeCycles(logs, DEFAULT_SETTINGS, '2026-02-12');
    expect(analysis.averageCycleLength).toBe(28);
    expect(analysis.averagePeriodLength).toBe(4);
    expect(analysis.currentCycleDay).toBe(15); // Jan 29 is Day 1 -> Feb 12 is Day 15
    expect(analysis.currentPhase).toBe('ovulation');
    expect(analysis.pregnancyChance).toBe('Peak');
    expect(analysis.predictions[0].periodStart).toBe('2026-02-26');
    expect(analysis.predictions[0].expectedPeakFlow).toBe('heavy');
    expect(analysis.predictions[0].expectedDailyFlows).toHaveLength(4);
    expect(analysis.daysUntilNextPeriod).toBe(14);
  });

  it('assigns cycle phases correctly across a 28-day cycle', () => {
    expect(determineCyclePhase(1, 28, 5)).toBe('menstrual');
    expect(determineCyclePhase(5, 28, 5)).toBe('menstrual');
    expect(determineCyclePhase(8, 28, 5)).toBe('follicular');
    expect(determineCyclePhase(14, 28, 5)).toBe('ovulation');
    expect(determineCyclePhase(22, 28, 5)).toBe('luteal');
  });
});
