import {
  CycleAnalysis,
  CycleEpisode,
  CyclePhase,
  DailyLog,
  FlowIntensity,
  MoodId,
  PredictedWindow,
  PregnancyChanceLevel,
  SymptomId,
  UserSettings,
} from '../types/cycle';
import { addDays, diffDays, getTodayKey } from './date';

const FLOW_RANK: Record<FlowIntensity, number> = {
  none: 0,
  spotting: 1,
  light: 2,
  medium: 3,
  heavy: 4,
};

const BLEEDING_FLOWS = new Set<FlowIntensity>(['light', 'medium', 'heavy']);

/**
 * Determines whether a flow value counts as menstrual bleeding.
 * Spotting alone does not start a new period episode unless it is adjacent
 * to light/medium/heavy flow.
 */
export function isPeriodFlow(flow: FlowIntensity): boolean {
  return flow !== 'none';
}

/**
 * Extracts chronological CycleEpisode records from daily logs.
 * Groups consecutive bleeding days (allowing a 1-day pause/gap within the same episode).
 * Episodes consisting solely of a single spotting day are excluded from cycle starts
 * so mid-cycle ovulation spotting does not reset the cycle counter.
 */
export function extractCycleEpisodes(logs: Record<string, DailyLog>): CycleEpisode[] {
  const bleedingDates = Object.values(logs)
    .filter((log) => isPeriodFlow(log.flow))
    .map((log) => log.date)
    .sort();

  if (bleedingDates.length === 0) return [];

  const rawGroups: string[][] = [];
  let currentGroup: string[] = [bleedingDates[0]];

  for (let i = 1; i < bleedingDates.length; i++) {
    const prev = bleedingDates[i - 1];
    const curr = bleedingDates[i];
    const gap = diffDays(prev, curr);

    if (gap <= 2) {
      // Consecutive or 1-day pause within the same period
      currentGroup.push(curr);
    } else {
      rawGroups.push(currentGroup);
      currentGroup = [curr];
    }
  }
  rawGroups.push(currentGroup);

  // Filter out isolated spotting-only episodes (no light/medium/heavy flow)
  const validGroups = rawGroups.filter((group) =>
    group.some((dateKey) => BLEEDING_FLOWS.has(logs[dateKey].flow))
  );

  return validGroups.map((group, idx) => {
    const startDate = group[0];
    const endDate = group[group.length - 1];
    const periodLength = diffDays(startDate, endDate) + 1;

    let peakFlow: FlowIntensity = 'spotting';
    for (const dateKey of group) {
      const f = logs[dateKey].flow;
      if (FLOW_RANK[f] > FLOW_RANK[peakFlow]) {
        peakFlow = f;
      }
    }

    const nextGroup = validGroups[idx + 1];
    const cycleLength = nextGroup ? diffDays(startDate, nextGroup[0]) : null;

    return {
      startDate,
      endDate,
      periodLength,
      cycleLength,
      peakFlow,
    };
  });
}

/**
 * Computes a recency-weighted average, filtering out extreme cycle outliers
 * (e.g. < 15 days or > 60 days) when normal-range cycles are available.
 */
function computeWeightedAverage(values: number[], fallback: number): number {
  if (values.length === 0) return fallback;

  let totalWeight = 0;
  let weightedSum = 0;
  for (let i = 0; i < values.length; i++) {
    // More recent entries (higher index) get higher weight
    const weight = i + 1;
    weightedSum += values[i] * weight;
    totalWeight += weight;
  }

  return Math.round(weightedSum / totalWeight);
}

function computeStdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance =
    values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  return Number(Math.sqrt(variance).toFixed(1));
}

export function determineCyclePhase(
  cycleDay: number,
  averageCycleLength: number,
  averagePeriodLength: number
): CyclePhase {
  if (cycleDay <= averagePeriodLength) {
    return 'menstrual';
  }
  const ovulationDay = Math.max(averagePeriodLength + 2, averageCycleLength - 14);
  if (cycleDay < ovulationDay - 2) {
    return 'follicular';
  }
  if (cycleDay <= ovulationDay + 1) {
    return 'ovulation';
  }
  return 'luteal';
}

export function analyzeCycles(
  logs: Record<string, DailyLog>,
  settings: UserSettings,
  todayKey: string = getTodayKey()
): CycleAnalysis {
  const episodes = extractCycleEpisodes(logs);

  const completedCycleLengths = episodes
    .map((e) => e.cycleLength)
    .filter((len): len is number => len !== null && len >= 15 && len <= 60);

  const periodLengths = episodes
    .map((e) => e.periodLength)
    .filter((len) => len >= 1 && len <= 14);

  const averageCycleLength = computeWeightedAverage(
    completedCycleLengths,
    settings.defaultCycleLength
  );
  const averagePeriodLength = computeWeightedAverage(
    periodLengths,
    settings.defaultPeriodLength
  );

  const cycleVariationDays = computeStdDev(completedCycleLengths);

  let regularityLabel: CycleAnalysis['regularityLabel'] = 'Building History';
  if (completedCycleLengths.length >= 2) {
    if (cycleVariationDays <= 2) regularityLabel = 'Very Regular';
    else if (cycleVariationDays <= 4.5) regularityLabel = 'Regular';
    else regularityLabel = 'Variable';
  }

  const latestEpisode = episodes.length > 0 ? episodes[episodes.length - 1] : null;
  const currentCycleStart = latestEpisode ? latestEpisode.startDate : null;

  let currentCycleDay: number | null = null;
  let currentPhase: CyclePhase | null = null;
  let isOnPeriodToday = false;

  if (currentCycleStart) {
    const dayDiff = diffDays(currentCycleStart, todayKey) + 1;
    if (dayDiff >= 1) {
      currentCycleDay = dayDiff;
      const todayLog = logs[todayKey];
      isOnPeriodToday =
        (todayLog ? BLEEDING_FLOWS.has(todayLog.flow) : false) ||
        (latestEpisode !== null &&
          todayKey >= latestEpisode.startDate &&
          todayKey <= latestEpisode.endDate);

      if (isOnPeriodToday) {
        currentPhase = 'menstrual';
      } else {
        currentPhase = determineCyclePhase(
          currentCycleDay,
          averageCycleLength,
          averagePeriodLength
        );
      }
    }
  }

  // Compute typical day-by-day flow pattern from logged episodes
  const DEFAULT_FLOW_CURVE: FlowIntensity[] = ['medium', 'heavy', 'medium', 'light', 'light'];
  const expectedDailyFlows: FlowIntensity[] = [];
  for (let d = 0; d < averagePeriodLength; d++) {
    const dayRanks: number[] = [];
    for (const ep of episodes) {
      const dKey = addDays(ep.startDate, d);
      const log = logs[dKey];
      if (log && log.flow !== 'none') {
        dayRanks.push(FLOW_RANK[log.flow]);
      }
    }
    if (dayRanks.length > 0) {
      const avgRank = Math.round(
        dayRanks.reduce((a, b) => a + b, 0) / dayRanks.length
      );
      const matched = (Object.keys(FLOW_RANK) as FlowIntensity[]).find(
        (k) => FLOW_RANK[k] === avgRank
      );
      expectedDailyFlows.push(matched ?? 'medium');
    } else {
      expectedDailyFlows.push(
        DEFAULT_FLOW_CURVE[Math.min(d, DEFAULT_FLOW_CURVE.length - 1)]
      );
    }
  }

  let expectedPeakFlow: FlowIntensity = 'medium';
  for (const f of expectedDailyFlows) {
    if (FLOW_RANK[f] > FLOW_RANK[expectedPeakFlow]) {
      expectedPeakFlow = f;
    }
  }

  // Generate 3 future cycle predictions
  const predictions: PredictedWindow[] = [];
  const predictedPeriodDates = new Set<string>();
  const predictedFertileDates = new Set<string>();
  const predictedOvulationDates = new Set<string>();

  if (currentCycleStart) {
    // Base anchor is the latest cycle start; if the predicted next start is already in the past
    // (late period), keep advancing from today + 1 or anchor at latest start + N*avg
    let nextStart = addDays(currentCycleStart, averageCycleLength);
    while (nextStart < todayKey) {
      // If period is late, predict starting tomorrow for the first upcoming window
      nextStart = addDays(todayKey, 1);
      break;
    }

    for (let i = 0; i < 3; i++) {
      const periodStart =
        i === 0 ? nextStart : addDays(predictions[i - 1].periodStart, averageCycleLength);
      const periodEnd = addDays(periodStart, averagePeriodLength - 1);
      // Ovulation typically occurs ~14 days before the next period
      const ovulationDate = addDays(periodStart, -14);
      const fertileStart = addDays(ovulationDate, -5);
      const fertileEnd = addDays(ovulationDate, 1);

      predictions.push({
        periodStart,
        periodEnd,
        ovulationDate,
        fertileStart,
        fertileEnd,
        expectedPeakFlow,
        expectedDailyFlows,
      });

      for (let d = 0; d < averagePeriodLength; d++) {
        predictedPeriodDates.add(addDays(periodStart, d));
      }

      if (settings.showFertilityPredictions) {
        predictedOvulationDates.add(ovulationDate);
        for (let d = 0; d <= 6; d++) {
          const fDate = addDays(fertileStart, d);
          if (!predictedPeriodDates.has(fDate)) {
            predictedFertileDates.add(fDate);
          }
        }
      }
    }

    // Also include current cycle's fertile window if we're early in the cycle
    if (settings.showFertilityPredictions && predictions.length > 0) {
      const firstPred = predictions[0];
      if (firstPred.fertileEnd >= todayKey) {
        for (let d = 0; d <= 6; d++) {
          const fDate = addDays(firstPred.fertileStart, d);
          if (!predictedPeriodDates.has(fDate)) {
            predictedFertileDates.add(fDate);
          }
        }
        predictedOvulationDates.add(firstPred.ovulationDate);
      }
    }
  }

  const daysUntilNextPeriod =
    predictions.length > 0 ? diffDays(todayKey, predictions[0].periodStart) : null;

  const todayLog = logs[todayKey];
  const pregnancyChance = computePregnancyChanceForDate(
    todayKey,
    {
      predictedPeriodDates,
      predictedFertileDates,
      predictedOvulationDates,
      isOnPeriod: isOnPeriodToday,
      log: todayLog,
    }
  );

  return {
    episodes,
    currentCycleStart,
    currentCycleDay,
    isOnPeriodToday,
    averageCycleLength,
    averagePeriodLength,
    cycleVariationDays,
    regularityLabel,
    currentPhase,
    pregnancyChance,
    daysUntilNextPeriod,
    predictions,
    predictedPeriodDates,
    predictedFertileDates,
    predictedOvulationDates,
  };
}

export function computePregnancyChanceForDate(
  dateKey: string,
  ctx: {
    predictedPeriodDates: Set<string>;
    predictedFertileDates: Set<string>;
    predictedOvulationDates: Set<string>;
    isOnPeriod?: boolean;
    log?: DailyLog;
  }
): PregnancyChanceLevel {
  const hasBleeding =
    ctx.isOnPeriod || (ctx.log ? BLEEDING_FLOWS.has(ctx.log.flow) : false);
  if (hasBleeding || ctx.predictedPeriodDates.has(dateKey)) {
    return 'Low';
  }

  if (ctx.log?.cervicalMucus === 'egg_white' || ctx.log?.cervicalMucus === 'watery') {
    return 'Peak';
  }

  if (ctx.predictedOvulationDates.has(dateKey)) {
    return 'Peak';
  }

  // Check if 1 day before any predicted ovulation date
  const nextDay = addDays(dateKey, 1);
  if (ctx.predictedOvulationDates.has(nextDay)) {
    return 'Peak';
  }

  if (ctx.predictedFertileDates.has(dateKey)) {
    // 2 days before or 1 day after ovulation -> High; earlier in fertile window -> Medium
    const twoDaysLater = addDays(dateKey, 2);
    const prevDay = addDays(dateKey, -1);
    if (ctx.predictedOvulationDates.has(twoDaysLater) || ctx.predictedOvulationDates.has(prevDay)) {
      return 'High';
    }
    return 'Medium';
  }

  return 'Low';
}

export interface PhaseSymptomSummary {
  symptom: SymptomId;
  count: number;
  topPhase: CyclePhase;
}

export interface MoodSummary {
  mood: MoodId;
  count: number;
}

export function getCyclePhaseForDate(
  dateKey: string,
  analysis: CycleAnalysis,
  logs: Record<string, DailyLog>
): CyclePhase | null {
  const { episodes, averageCycleLength, averagePeriodLength } = analysis;
  if (episodes.length === 0) return null;

  // Find the latest episode that started on or before dateKey
  let matchingEpisode: CycleEpisode | null = null;
  for (const ep of episodes) {
    if (ep.startDate <= dateKey) {
      matchingEpisode = ep;
    } else {
      break;
    }
  }

  if (!matchingEpisode) return null;

  const dayInCycle = diffDays(matchingEpisode.startDate, dateKey) + 1;
  const effectiveCycleLen = matchingEpisode.cycleLength ?? averageCycleLength;
  const log = logs[dateKey];
  if (log && BLEEDING_FLOWS.has(log.flow)) {
    return 'menstrual';
  }
  return determineCyclePhase(dayInCycle, effectiveCycleLen, averagePeriodLength);
}

export function summarizeSymptomsAndMoods(
  logs: Record<string, DailyLog>,
  analysis: CycleAnalysis
): {
  topSymptoms: PhaseSymptomSummary[];
  topMoods: MoodSummary[];
  totalLoggedDays: number;
} {
  const symptomCounts = new Map<SymptomId, number>();
  const symptomPhases = new Map<SymptomId, Map<CyclePhase, number>>();
  const moodCounts = new Map<MoodId, number>();

  const entries = Object.values(logs);
  for (const log of entries) {
    const phase = getCyclePhaseForDate(log.date, analysis, logs) ?? 'follicular';

    for (const sym of log.symptoms) {
      symptomCounts.set(sym, (symptomCounts.get(sym) ?? 0) + 1);
      if (!symptomPhases.has(sym)) {
        symptomPhases.set(sym, new Map());
      }
      const pMap = symptomPhases.get(sym)!;
      pMap.set(phase, (pMap.get(phase) ?? 0) + 1);
    }

    for (const mood of log.moods) {
      moodCounts.set(mood, (moodCounts.get(mood) ?? 0) + 1);
    }
  }

  const topSymptoms: PhaseSymptomSummary[] = Array.from(symptomCounts.entries())
    .map(([symptom, count]) => {
      const pMap = symptomPhases.get(symptom)!;
      let topPhase: CyclePhase = 'menstrual';
      let maxPhaseCount = -1;
      for (const [p, c] of pMap.entries()) {
        if (c > maxPhaseCount) {
          maxPhaseCount = c;
          topPhase = p;
        }
      }
      return { symptom, count, topPhase };
    })
    .sort((a, b) => b.count - a.count);

  const topMoods: MoodSummary[] = Array.from(moodCounts.entries())
    .map(([mood, count]) => ({ mood, count }))
    .sort((a, b) => b.count - a.count);

  return {
    topSymptoms,
    topMoods,
    totalLoggedDays: entries.length,
  };
}
