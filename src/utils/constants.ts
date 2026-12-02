import {
  CervicalMucus,
  CyclePhase,
  FlowIntensity,
  MoodId,
  PhaseInfo,
  SymptomId,
  UserSettings,
} from '../types/cycle';

export const DEFAULT_SETTINGS: UserSettings = {
  name: '',
  defaultCycleLength: 28,
  defaultPeriodLength: 5,
  temperatureUnit: 'C',
  weekStartsOn: 'monday',
  showFertilityPredictions: true,
  discreetMode: false,
  theme: 'light',
  pinHash: null,
  onboardingCompleted: false,
  trackingGoals: [],
  partnerName: '',
  partnerCode: '',
  partnerChannelId: '',
  partnerSharePhase: true,
  partnerShareMood: true,
  partnerShareSymptoms: true,
  partnerSharePregnancy: true,
  periodReminderDays: 2,
  dailyCheckInReminder: false,
  dailyReminderTime: '20:00',
};

export const SELF_CARE_OPTIONS: { id: string; label: string }[] = [
  { id: 'warm_tea', label: 'Warm Tea' },
  { id: 'vitamins', label: 'Vitamins / Iron' },
  { id: 'heating_pad', label: 'Warm Compress' },
  { id: 'walk', label: 'Fresh Air Walk' },
  { id: 'early_sleep', label: 'Early Rest' },
];

export const FLOW_OPTIONS: {
  value: FlowIntensity;
  label: string;
  dots: number;
  description: string;
}[] = [
  { value: 'none', label: 'None', dots: 0, description: 'No bleeding' },
  { value: 'spotting', label: 'Spotting', dots: 1, description: 'Light drops or traces' },
  { value: 'light', label: 'Light', dots: 2, description: 'Light flow' },
  { value: 'medium', label: 'Medium', dots: 3, description: 'Moderate steady flow' },
  { value: 'heavy', label: 'Heavy', dots: 4, description: 'Heavy flow' },
];

export const SYMPTOM_OPTIONS: { id: SymptomId; label: string }[] = [
  { id: 'cramps', label: 'Cramps' },
  { id: 'bloating', label: 'Bloating' },
  { id: 'fatigue', label: 'Fatigue' },
  { id: 'headache', label: 'Headache' },
  { id: 'breast_tenderness', label: 'Tender Breasts' },
  { id: 'backache', label: 'Backache' },
  { id: 'acne', label: 'Skin Breakouts' },
  { id: 'cravings', label: 'Cravings' },
  { id: 'nausea', label: 'Nausea' },
  { id: 'joint_pain', label: 'Joint Ache' },
];

export const MOOD_OPTIONS: { id: MoodId; label: string }[] = [
  { id: 'calm', label: 'Calm' },
  { id: 'happy', label: 'Happy' },
  { id: 'energetic', label: 'Energetic' },
  { id: 'sensitive', label: 'Sensitive' },
  { id: 'anxious', label: 'Anxious' },
  { id: 'irritable', label: 'Irritable' },
  { id: 'sad', label: 'Low / Sad' },
  { id: 'brain_fog', label: 'Brain Fog' },
];

export const CERVICAL_MUCUS_OPTIONS: { value: CervicalMucus; label: string }[] = [
  { value: 'dry', label: 'Dry' },
  { value: 'sticky', label: 'Sticky' },
  { value: 'creamy', label: 'Creamy' },
  { value: 'egg_white', label: 'Egg White' },
  { value: 'watery', label: 'Watery' },
];

export const PHASE_INFO: Record<CyclePhase, PhaseInfo> = {
  menstrual: {
    phase: 'menstrual',
    label: 'Period Days',
    discreetLabel: 'Rest & Reset',
    shortDescription: 'Your body is shedding and renewing, a natural time to slow down.',
    hormoneSummary: 'Your energy is naturally quieter right now, so extra rest and warmth go a long way.',
    selfCareTip: 'Give yourself permission to rest, use a warm compress, and keep plans light.',
    movementTip: 'Gentle walks, light stretching, or slow yoga.',
    nutritionTip: 'Warm herbal teas, leafy greens, lentils, and comforting home-cooked meals.',
    accentColor: '#C86457',
  },
  follicular: {
    phase: 'follicular',
    label: 'Fresh Energy',
    discreetLabel: 'Rising Energy',
    shortDescription: 'Your energy and focus naturally begin to lift after your period.',
    hormoneSummary: 'You may notice a brighter mood, clearer mind, and steadier stamina each day.',
    selfCareTip: 'A wonderful time for creative ideas, socializing, and starting fresh routines.',
    movementTip: 'Brisk walks, dancing, cycling, or energizing workouts.',
    nutritionTip: 'Fresh fruits, crisp veggies, wholesome grains, and light proteins.',
    accentColor: '#5B8A72',
  },
  ovulation: {
    phase: 'ovulation',
    label: 'Peak Glow',
    discreetLabel: 'Peak Vitality',
    shortDescription: 'Around mid-cycle, when your natural energy and confidence often shine brightest.',
    hormoneSummary: 'Many women feel their most vibrant, social, and upbeat during these days.',
    selfCareTip: 'Enjoy feeling your best, stay hydrated, and lean into things you love.',
    movementTip: 'Upbeat workouts, running, or more active movement.',
    nutritionTip: 'Colorful berries, greens, nuts, and plenty of water.',
    accentColor: '#D49A45',
  },
  luteal: {
    phase: 'luteal',
    label: 'Wind-Down',
    discreetLabel: 'Wind-Down',
    shortDescription: 'The cozy days before your next period, when your body asks for a gentler pace.',
    hormoneSummary: 'It is normal to feel a bit more sensitive, hungry, or ready for quiet time.',
    selfCareTip: 'Protect your sleep, say no to extra stress, and be extra kind to yourself.',
    movementTip: 'Pilates, swimming, or calm evening walks.',
    nutritionTip: 'Dark chocolate, avocado, oats, and warm, satisfying snacks.',
    accentColor: '#7C6A96',
  },
};
