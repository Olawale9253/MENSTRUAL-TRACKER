import { AppDataExport, DailyLog, UserSettings } from '../types/cycle';
import { DEFAULT_SETTINGS } from './constants';
import { addDays, getTodayKey } from './date';

const LOGS_STORAGE_KEY = 'luna_cycle_logs_v1';
const SETTINGS_STORAGE_KEY = 'luna_cycle_settings_v1';
const PARTNER_FEEDBACK_KEY = 'herflow_partner_feedback_v1';

export function loadPartnerFeedback(): import('../types/cycle').PartnerFeedback[] {
  try {
    const raw = localStorage.getItem(PARTNER_FEEDBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePartnerFeedback(
  items: import('../types/cycle').PartnerFeedback[]
): void {
  localStorage.setItem(PARTNER_FEEDBACK_KEY, JSON.stringify(items));
}

export function loadLogs(): Record<string, DailyLog> {
  try {
    const raw = localStorage.getItem(LOGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return {};
    return parsed as Record<string, DailyLog>;
  } catch {
    return {};
  }
}

export function saveLogs(logs: Record<string, DailyLog>): void {
  localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
}

export function generateChannelId(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = 'hf-';
  for (let i = 0; i < 10; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_SETTINGS, partnerChannelId: generateChannelId() };
    }
    const parsed = JSON.parse(raw);
    const merged = { ...DEFAULT_SETTINGS, ...parsed };
    if (!merged.partnerChannelId) {
      merged.partnerChannelId = generateChannelId();
    }
    return merged;
  } catch {
    return { ...DEFAULT_SETTINGS, partnerChannelId: generateChannelId() };
  }
}

export function saveSettings(settings: UserSettings): void {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export function clearAllStoredData(): void {
  localStorage.removeItem(LOGS_STORAGE_KEY);
  localStorage.removeItem(SETTINGS_STORAGE_KEY);
}

export async function hashPin(pin: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`luna-salt:${pin}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function buildJsonExport(
  logs: Record<string, DailyLog>,
  settings: UserSettings
): string {
  const payload: AppDataExport = {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: { ...settings, pinHash: null },
    logs,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseJsonImport(rawText: string): {
  logs: Record<string, DailyLog>;
  settings?: Partial<UserSettings>;
} {
  const parsed = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object' || typeof parsed.logs !== 'object') {
    throw new Error('Invalid backup file format. Expected a Luna JSON export.');
  }

  const validLogs: Record<string, DailyLog> = {};
  for (const [key, val] of Object.entries(parsed.logs as Record<string, unknown>)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(key) && val && typeof val === 'object') {
      const entry = val as Partial<DailyLog>;
      validLogs[key] = {
        date: key,
        flow: entry.flow ?? 'none',
        symptoms: Array.isArray(entry.symptoms) ? entry.symptoms : [],
        moods: Array.isArray(entry.moods) ? entry.moods : [],
        painLevel: typeof entry.painLevel === 'number' ? entry.painLevel : 0,
        energyLevel: typeof entry.energyLevel === 'number' ? entry.energyLevel : 3,
        sleepHours: typeof entry.sleepHours === 'number' ? entry.sleepHours : undefined,
        bbtCelsius: typeof entry.bbtCelsius === 'number' ? entry.bbtCelsius : undefined,
        cervicalMucus: entry.cervicalMucus,
        intimacy: Boolean(entry.intimacy),
        notes: typeof entry.notes === 'string' ? entry.notes : '',
        updatedAt: entry.updatedAt ?? new Date().toISOString(),
      };
    }
  }

  return {
    logs: validLogs,
    settings: parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : undefined,
  };
}

export function buildCsvExport(logs: Record<string, DailyLog>): string {
  const headers = [
    'Date',
    'Flow',
    'Pain (0-5)',
    'Energy (1-5)',
    'Symptoms',
    'Moods',
    'Sleep Hours',
    'BBT (C)',
    'Cervical Mucus',
    'Notes',
  ];

  const rows = Object.values(logs)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((log) => {
      const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
      return [
        log.date,
        log.flow,
        String(log.painLevel),
        String(log.energyLevel),
        escape(log.symptoms.join('; ')),
        escape(log.moods.join('; ')),
        log.sleepHours !== undefined ? String(log.sleepHours) : '',
        log.bbtCelsius !== undefined ? String(log.bbtCelsius) : '',
        log.cervicalMucus ?? '',
        escape(log.notes ?? ''),
      ].join(',');
    });

  return [headers.join(','), ...rows].join('\n');
}

export function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generates 4 realistic cycles relative to today so users can preview
 * charts, phase predictions, and symptom analytics immediately.
 */
export function generateSampleLogs(todayKey: string = getTodayKey()): Record<string, DailyLog> {
  const logs: Record<string, DailyLog> = {};
  const nowIso = new Date().toISOString();

  // Place current cycle start 11 days ago (so user is in Follicular phase today)
  const cycleStarts = [
    addDays(todayKey, -97),
    addDays(todayKey, -68), // 29-day cycle
    addDays(todayKey, -40), // 28-day cycle
    addDays(todayKey, -11), // 29-day cycle, currently day 12
  ];

  const flowPatterns: Array<Array<'medium' | 'heavy' | 'light' | 'spotting'>> = [
    ['light', 'heavy', 'heavy', 'medium', 'light'],
    ['medium', 'heavy', 'medium', 'light', 'spotting'],
    ['light', 'heavy', 'heavy', 'medium', 'light'],
    ['medium', 'heavy', 'medium', 'light', 'light'],
  ];

  cycleStarts.forEach((start, cIdx) => {
    const pattern = flowPatterns[cIdx];
    pattern.forEach((flow, dayIdx) => {
      const date = addDays(start, dayIdx);
      if (date > todayKey) return;
      logs[date] = {
        date,
        flow,
        symptoms:
          dayIdx <= 1
            ? ['cramps', 'fatigue', 'bloating']
            : dayIdx === 2
              ? ['cramps', 'backache']
              : ['fatigue'],
        moods: dayIdx <= 1 ? ['sensitive', 'calm'] : ['calm'],
        painLevel: dayIdx <= 1 ? 3 : 1,
        energyLevel: dayIdx <= 1 ? 2 : 3,
        sleepHours: dayIdx <= 1 ? 7.5 : 8,
        notes: dayIdx === 0 ? 'Cycle started, took it easy with warm tea.' : '',
        updatedAt: nowIso,
      };
    });

    // Ovulation-window log (~day 14)
    const ovDate = addDays(start, 14);
    if (ovDate <= todayKey) {
      logs[ovDate] = {
        date: ovDate,
        flow: 'none',
        symptoms: [],
        moods: ['energetic', 'happy'],
        painLevel: 0,
        energyLevel: 5,
        cervicalMucus: 'egg_white',
        sleepHours: 7.5,
        notes: 'High energy & clear focus today.',
        updatedAt: nowIso,
      };
    }

    // Late-luteal PMS log (~day 25)
    const pmsDate = addDays(start, 25);
    if (pmsDate <= todayKey) {
      logs[pmsDate] = {
        date: pmsDate,
        flow: 'none',
        symptoms: ['bloating', 'breast_tenderness', 'cravings'],
        moods: ['irritable', 'sensitive'],
        painLevel: 1,
        energyLevel: 2,
        sleepHours: 6.5,
        notes: 'Craving dark chocolate; early bedtime.',
        updatedAt: nowIso,
      };
    }
  });

  return logs;
}
