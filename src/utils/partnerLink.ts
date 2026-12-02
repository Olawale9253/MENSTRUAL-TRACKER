import {
  CycleAnalysis,
  DailyLog,
  PartnerSnapshot,
  UserSettings,
} from '../types/cycle';

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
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

  // Include recent logged bleeding dates (last 90 days) so partner calendar shows history
  const periodDates = Object.values(logs)
    .filter((l) => l.flow !== 'none' && l.flow !== 'spotting')
    .map((l) => l.date)
    .sort()
    .slice(-25);

  return {
    v: 1,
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

export function buildPartnerShareUrl(snapshot: PartnerSnapshot): string {
  const encoded = toBase64Url(JSON.stringify(snapshot));
  const base =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://luna.app/';
  return `${base}?partner=${encoded}`;
}

export function parsePartnerSnapshotFromUrl(): PartnerSnapshot | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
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
