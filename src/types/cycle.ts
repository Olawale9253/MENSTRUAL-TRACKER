export type FlowIntensity = 'none' | 'spotting' | 'light' | 'medium' | 'heavy';

export type CervicalMucus = 'dry' | 'sticky' | 'creamy' | 'egg_white' | 'watery';

export type SymptomId =
  | 'cramps'
  | 'headache'
  | 'bloating'
  | 'fatigue'
  | 'breast_tenderness'
  | 'backache'
  | 'nausea'
  | 'acne'
  | 'cravings'
  | 'joint_pain';

export type MoodId =
  | 'calm'
  | 'happy'
  | 'energetic'
  | 'sensitive'
  | 'anxious'
  | 'irritable'
  | 'sad'
  | 'brain_fog';

export type CyclePhase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';

export type PregnancyChanceLevel = 'Low' | 'Medium' | 'High' | 'Peak';

export type AppTab = 'today' | 'calendar' | 'insights' | 'care' | 'settings';

export interface DailyLog {
  /** Local date key in YYYY-MM-DD format */
  date: string;
  flow: FlowIntensity;
  symptoms: SymptomId[];
  moods: MoodId[];
  /** Pain level from 0 (none) to 5 (severe) */
  painLevel: number;
  /** Energy level from 1 (depleted) to 5 (vibrant) */
  energyLevel: number;
  /** Sleep duration in hours, optional */
  sleepHours?: number;
  /** Basal body temperature in Celsius (stored in C, displayed in user's unit) */
  bbtCelsius?: number;
  cervicalMucus?: CervicalMucus;
  intimacy?: boolean;
  waterGlasses?: number;
  selfCare?: string[];
  notes: string;
  updatedAt: string;
}

export interface CycleEpisode {
  /** First day of period flow (YYYY-MM-DD) */
  startDate: string;
  /** Last day of period flow (YYYY-MM-DD) */
  endDate: string;
  /** Number of days in this period */
  periodLength: number;
  /** Length of this cycle in days (from startDate to next cycle's startDate - 1, or null if ongoing/current) */
  cycleLength: number | null;
  /** Peak flow intensity during this episode */
  peakFlow: FlowIntensity;
}

export interface PredictedWindow {
  periodStart: string;
  periodEnd: string;
  ovulationDate: string;
  fertileStart: string;
  fertileEnd: string;
  expectedPeakFlow: FlowIntensity;
  expectedDailyFlows: FlowIntensity[];
}

export interface PhaseInfo {
  phase: CyclePhase;
  label: string;
  discreetLabel: string;
  shortDescription: string;
  hormoneSummary: string;
  selfCareTip: string;
  movementTip: string;
  nutritionTip: string;
  accentColor: string;
}

export interface CycleAnalysis {
  episodes: CycleEpisode[];
  currentCycleStart: string | null;
  currentCycleDay: number | null;
  isOnPeriodToday: boolean;
  averageCycleLength: number;
  averagePeriodLength: number;
  cycleVariationDays: number;
  regularityLabel: 'Very Regular' | 'Regular' | 'Variable' | 'Building History';
  currentPhase: CyclePhase | null;
  pregnancyChance: PregnancyChanceLevel;
  daysUntilNextPeriod: number | null;
  predictions: PredictedWindow[];
  /** Lookup sets for fast calendar rendering */
  predictedPeriodDates: Set<string>;
  predictedFertileDates: Set<string>;
  predictedOvulationDates: Set<string>;
}

export interface UserSettings {
  name: string;
  defaultCycleLength: number;
  defaultPeriodLength: number;
  temperatureUnit: 'C' | 'F';
  weekStartsOn: 'monday' | 'sunday';
  showFertilityPredictions: boolean;
  discreetMode: boolean;
  theme: 'light' | 'dark';
  /** SHA-256 hex digest of 4-digit PIN, or null if disabled */
  pinHash: string | null;
  onboardingCompleted: boolean;
  trackingGoals: string[];
  partnerName: string;
  partnerCode: string;
  partnerChannelId: string;
  partnerSharePhase: boolean;
  partnerShareMood: boolean;
  partnerShareSymptoms: boolean;
  partnerSharePregnancy: boolean;
  periodReminderDays: number;
  dailyCheckInReminder: boolean;
  dailyReminderTime: string;
}

export interface PartnerSnapshot {
  v: 1;
  channelId: string;
  name: string;
  partnerName: string;
  avgCycle: number;
  avgPeriod: number;
  cycleStart: string | null;
  cycleDay: number | null;
  phase: CyclePhase | null;
  pregnancyChance?: PregnancyChanceLevel;
  energy?: number;
  moods?: MoodId[];
  symptoms?: SymptomId[];
  periodDates: string[];
  nextPeriodStart: string | null;
  fertileStart: string | null;
  fertileEnd: string | null;
  ovulationDate: string | null;
  updatedAt: string;
}

export interface PartnerFeedback {
  id: string;
  type: 'viewed' | 'feedback';
  partnerName: string;
  message: string;
  viewedAt: string;
  read?: boolean;
}

export interface AppDataExport {
  version: 1;
  exportedAt: string;
  settings: UserSettings;
  logs: Record<string, DailyLog>;
}
