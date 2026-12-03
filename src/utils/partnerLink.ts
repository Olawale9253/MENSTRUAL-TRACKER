import {
  CycleAnalysis,
  DailyLog,
  MoodId,
  PartnerFeedback,
  PartnerSnapshot,
  SymptomId,
  UserSettings,
} from '../types/cycle';
import { MOOD_OPTIONS, SYMPTOM_OPTIONS } from './constants';
import { addDays, diffDays } from './date';
import { determineCyclePhase } from './cycleEngine';

const EPOCH_BASE = '2020-01-01';

function encodeDay(dateKey: string | null): string {
  if (!dateKey) return '';
  const days = diffDays(EPOCH_BASE, dateKey);
  return days >= 0 ? days.toString(36) : '';
}

function decodeDay(token: string): string | null {
  if (!token) return null;
  const days = parseInt(token, 36);
  if (Number.isNaN(days)) return null;
  return addDays(EPOCH_BASE, days);
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const padded =
    b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function buildPartnerSnapshot(
  logs: Record<string, DailyLog>,
  analysis: CycleAnalysis,
  settings: UserSettings,
  todayKey: string
): PartnerSnapshot {
  const todayLog = logs[todayKey];
  const nextPred = analysis.predictions[0] ?? null;

  const periodDates = Object.values(logs)
    .filter((l) => l.flow !== 'none' && l.flow !== 'spotting')
    .map((l) => l.date)
    .sort()
    .slice(-15);

  return {
    v: 1,
    channelId: settings.partnerChannelId || '',
    name: settings.name.trim() || 'Your Partner',
    partnerName: settings.partnerName.trim(),
    avgCycle: analysis.averageCycleLength,
    avgPeriod: analysis.averagePeriodLength,
    cycleStart: analysis.currentCycleStart,
    cycleDay: analysis.currentCycleDay,
    phase: settings.partnerSharePhase ? analysis.currentPhase : null,
    pregnancyChance: settings.partnerSharePregnancy
      ? analysis.pregnancyChance
      : undefined,
    energy: settings.partnerShareMood && todayLog ? todayLog.energyLevel : undefined,
    moods: settings.partnerShareMood && todayLog ? todayLog.moods : undefined,
    symptoms:
      settings.partnerShareSymptoms && todayLog ? todayLog.symptoms : undefined,
    periodDates,
    nextPeriodStart: nextPred ? nextPred.periodStart : null,
    fertileStart:
      settings.partnerSharePregnancy && nextPred ? nextPred.fertileStart : null,
    fertileEnd:
      settings.partnerSharePregnancy && nextPred ? nextPred.fertileEnd : null,
    ovulationDate:
      settings.partnerSharePregnancy && nextPred ? nextPred.ovulationDate : null,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Encodes the partner snapshot into a compact, short URL (?p=...)
 * Format: name|partnerName|avgCycle|avgPeriod|cycleStart36|flags|energy|moodIdx|symIdx
 */
export function buildPartnerShareUrl(snapshot: PartnerSnapshot): string {
  const flags =
    (snapshot.phase !== null ? 1 : 0) |
    (snapshot.pregnancyChance !== undefined ? 2 : 0) |
    (snapshot.energy !== undefined || (snapshot.moods?.length ?? 0) > 0 ? 4 : 0) |
    ((snapshot.symptoms?.length ?? 0) > 0 ? 8 : 0);

  const moodIndices = (snapshot.moods ?? [])
    .map((m) => MOOD_OPTIONS.findIndex((opt) => opt.id === m))
    .filter((idx) => idx >= 0)
    .join(',');

  const symIndices = (snapshot.symptoms ?? [])
    .map((s) => SYMPTOM_OPTIONS.findIndex((opt) => opt.id === s))
    .filter((idx) => idx >= 0)
    .join(',');

  const compact = [
    snapshot.name,
    snapshot.partnerName,
    snapshot.avgCycle,
    snapshot.avgPeriod,
    encodeDay(snapshot.cycleStart),
    flags,
    snapshot.energy ?? '',
    moodIndices,
    symIndices,
    snapshot.channelId,
  ].join('|');

  const token = toBase64Url(compact);
  const base =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://herflow.app/';
  return `${base}?p=${token}`;
}

export function buildPartnerFeedbackUrl(
  partnerName: string,
  message: string
): string {
  const payload = `${partnerName.trim() || 'Your Partner'}|${message.trim()}|${Date.now().toString(36)}`;
  const token = toBase64Url(payload);
  const base =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://herflow.app/';
  return `${base}?fb=${token}`;
}

export function parsePartnerFeedbackFromUrl(): PartnerFeedback | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('fb');
  if (!raw) return null;

  try {
    const decoded = fromBase64Url(raw);
    const [partnerName, message, ts36] = decoded.split('|');
    if (!message) return null;
    const ms = ts36 ? parseInt(ts36, 36) : Date.now();
    return {
      id: `fb-${ms}`,
      type: 'feedback',
      partnerName: partnerName || 'Your Partner',
      message,
      viewedAt: new Date(Number.isNaN(ms) ? Date.now() : ms).toISOString(),
      read: false,
    };
  } catch {
    return null;
  }
}

export function parsePartnerSnapshotFromUrl(todayKey?: string): PartnerSnapshot | null {
  if (typeof window === 'undefined') return null;
  return parsePartnerSnapshotFromSearch(window.location.search, todayKey);
}

export function parsePartnerSnapshotFromInput(
  input: string,
  todayKey?: string
): PartnerSnapshot | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  try {
    if (trimmed.includes('://') || trimmed.includes('?')) {
      const queryPart = trimmed.includes('?')
        ? `?${trimmed.split('?').slice(1).join('?')}`
        : '';
      return parsePartnerSnapshotFromSearch(queryPart, todayKey);
    }
    return parsePartnerSnapshotFromSearch(`?p=${trimmed}`, todayKey);
  } catch {
    return null;
  }
}

function parsePartnerSnapshotFromSearch(
  search: string,
  todayKey?: string
): PartnerSnapshot | null {
  const params = new URLSearchParams(search);

  // Compact ?p= format
  const shortRaw = params.get('p');
  if (shortRaw) {
    try {
      const decoded = fromBase64Url(shortRaw);
      const [
        name,
        partnerName,
        avgCycleStr,
        avgPeriodStr,
        cycleStartTok,
        flagsStr,
        energyStr,
        moodStr,
        symStr,
        channelId,
      ] = decoded.split('|');

      const avgCycle = Number(avgCycleStr) || 28;
      const avgPeriod = Number(avgPeriodStr) || 5;
      const cycleStart = decodeDay(cycleStartTok);
      const flags = Number(flagsStr) || 0;
      const refToday =
        todayKey ??
        (() => {
          const d = new Date();
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        })();

      let cycleDay: number | null = null;
      let nextPeriodStart: string | null = null;
      const periodDates: string[] = [];

      if (cycleStart) {
        cycleDay = diffDays(cycleStart, refToday) + 1;
        nextPeriodStart = addDays(cycleStart, avgCycle);
        while (nextPeriodStart < refToday) {
          nextPeriodStart = addDays(nextPeriodStart, avgCycle);
        }
        for (let i = 0; i < avgPeriod; i++) {
          periodDates.push(addDays(cycleStart, i));
        }
      }

      const sharePhase = (flags & 1) !== 0;
      const sharePregnancy = (flags & 2) !== 0;
      const phase =
        sharePhase && cycleDay && cycleDay >= 1
          ? determineCyclePhase(cycleDay, avgCycle, avgPeriod)
          : null;

      const ovulationDate =
        sharePregnancy && nextPeriodStart ? addDays(nextPeriodStart, -14) : null;
      const fertileStart = ovulationDate ? addDays(ovulationDate, -5) : null;
      const fertileEnd = ovulationDate ? addDays(ovulationDate, 1) : null;

      let pregnancyChance: PartnerSnapshot['pregnancyChance'];
      if (sharePregnancy) {
        if (ovulationDate && (refToday === ovulationDate || refToday === addDays(ovulationDate, -1))) {
          pregnancyChance = 'Peak';
        } else if (fertileStart && fertileEnd && refToday >= fertileStart && refToday <= fertileEnd) {
          pregnancyChance = 'High';
        } else {
          pregnancyChance = 'Low';
        }
      }

      const moods: MoodId[] | undefined = moodStr
        ? moodStr
            .split(',')
            .map((i) => MOOD_OPTIONS[Number(i)]?.id)
            .filter((x): x is MoodId => Boolean(x))
        : undefined;

      const symptoms: SymptomId[] | undefined = symStr
        ? symStr
            .split(',')
            .map((i) => SYMPTOM_OPTIONS[Number(i)]?.id)
            .filter((x): x is SymptomId => Boolean(x))
        : undefined;

      const fallbackChannel = `hf-${toBase64Url((name || 'partner').toLowerCase()).slice(0, 8)}`;

      return {
        v: 1,
        channelId: channelId || fallbackChannel,
        name: name || 'Your Partner',
        partnerName: partnerName || '',
        avgCycle,
        avgPeriod,
        cycleStart,
        cycleDay,
        phase,
        pregnancyChance,
        energy: energyStr ? Number(energyStr) : undefined,
        moods,
        symptoms,
        periodDates,
        nextPeriodStart,
        fertileStart,
        fertileEnd,
        ovulationDate,
        updatedAt: new Date().toISOString(),
      };
    } catch {
      return null;
    }
  }

  // Legacy ?partner= fallback
  const raw = params.get('partner');
  if (!raw) return null;
  try {
    const json = fromBase64Url(raw);
    const parsed = JSON.parse(json) as PartnerSnapshot;
    if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.periodDates)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
