export interface ComfortQuote {
  text: string;
  tag: string;
}

export const COMFORT_QUOTES: ComfortQuote[] = [
  {
    text: 'Your body is doing quiet, extraordinary work every single day. Be gentle with yourself today.',
    tag: 'Gentle Reminder',
  },
  {
    text: 'Rest is not falling behind. It is how your strength gathers itself for brighter days.',
    tag: 'Permission to Rest',
  },
  {
    text: 'You are worthy of patience, warmth, and extra tenderness in every phase of your cycle.',
    tag: 'Self-Compassion',
  },
  {
    text: 'Even on your slowest days, your grace and quiet resilience shine through.',
    tag: 'Inner Grace',
  },
  {
    text: 'Listen to what your body whispers today. Comfort, warmth, and kindness are never wasted.',
    tag: 'Body Wisdom',
  },
  {
    text: 'Like the seasons, your energy is meant to ebb and flow. Honor the season you are in today.',
    tag: 'Natural Rhythm',
  },
  {
    text: 'You do not have to carry everything at full speed. Slow down, breathe deeply, and let yourself be cared for.',
    tag: 'Soft Strength',
  },
  {
    text: 'Your feelings are valid, your comfort matters, and you deserve ease in your own skin.',
    tag: 'Daily Care',
  },
  {
    text: 'There is beauty in your softness and power in the way you keep showing up for yourself.',
    tag: 'Quiet Power',
  },
  {
    text: 'Wrap yourself in warmth today. Drink something soothing, drop your shoulders, and take one step at a time.',
    tag: 'Cozy Comfort',
  },
  {
    text: 'You are allowed to choose peace, extra sleep, and gentle moments without explaining why.',
    tag: 'Peace First',
  },
  {
    text: 'Every cycle is a reminder of your vitality and renewal. Treat yourself like someone you deeply love.',
    tag: 'Self-Love',
  },
  {
    text: 'When energy feels low, let tenderness take the lead. You are enough just as you are right now.',
    tag: 'Warmth',
  },
  {
    text: 'May today bring you calm moments, gentle comfort, and people who cherish your heart.',
    tag: 'Daily Blessing',
  },
];

export function pickRandomComfortQuote(excludeText?: string): ComfortQuote {
  const pool = excludeText
    ? COMFORT_QUOTES.filter((q) => q.text !== excludeText)
    : COMFORT_QUOTES;
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx] ?? COMFORT_QUOTES[0];
}
