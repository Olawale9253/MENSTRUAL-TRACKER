import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarHeart,
  Check,
  EyeOff,
  HeartHandshake,
  Link2,
  Moon,
  Plus,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { PartnerSnapshot, UserSettings } from '../types/cycle';
import { diffDays, formatLongDate, getTodayKey } from '../utils/date';
import { parsePartnerSnapshotFromInput } from '../utils/partnerLink';

interface OnboardingResult {
  settings: Partial<UserSettings>;
  pastPeriodStarts: string[];
}

interface OnboardingFlowProps {
  initialSettings: UserSettings;
  onComplete: (result: OnboardingResult) => void;
  onOpenPartnerLink: (snapshot: PartnerSnapshot) => void;
}

const GOAL_OPTIONS = [
  {
    id: 'rhythm',
    title: 'Understand my monthly rhythm',
    description: 'Follow each phase with clarity and self-compassion',
  },
  {
    id: 'wellness',
    title: 'Care for my comfort & mood',
    description: 'Notice patterns in energy, rest, and physical cues',
  },
  {
    id: 'forecast',
    title: 'Prepare ahead with gentle forecasts',
    description: 'Know when your next cycle is likely to arrive',
  },
  {
    id: 'fertility',
    title: 'Mindful fertility awareness',
    description: 'Track estimated ovulation and fertile windows',
  },
];

const EXPERIENCE_OPTIONS = [
  'Mild to moderate cramps',
  'Energy & focus shifts',
  'Emotional sensitivity',
  'Bloating or cravings',
  'Headaches or fatigue',
  'Generally smooth & steady',
];

const REGULARITY_OPTIONS = [
  { id: 'regular', label: 'Mostly regular' },
  { id: 'varies', label: 'Varies by a few days' },
  { id: 'unpredictable', label: 'Unpredictable' },
  { id: 'unsure', label: 'Not sure yet' },
];

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialSettings,
  onComplete,
  onOpenPartnerLink,
}) => {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initialSettings.name);
  const [partnerLinkInput, setPartnerLinkInput] = useState('');
  const [partnerLinkError, setPartnerLinkError] = useState('');
  const [showPartnerBox, setShowPartnerBox] = useState(false);
  const [pastPeriodStarts, setPastPeriodStarts] = useState<string[]>(['']);
  const [cycleLength, setCycleLength] = useState(initialSettings.defaultCycleLength);
  const [periodLength, setPeriodLength] = useState(initialSettings.defaultPeriodLength);
  const [regularity, setRegularity] = useState('regular');
  const [experiences, setExperiences] = useState<string[]>([]);
  const [goals, setGoals] = useState<string[]>(['rhythm', 'wellness']);
  const [showFertility, setShowFertility] = useState(
    initialSettings.showFertilityPredictions
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(initialSettings.theme);
  const [discreetMode, setDiscreetMode] = useState(initialSettings.discreetMode);

  const totalSteps = 4;
  const todayKey = getTodayKey();
  const displayName = name.trim();

  const toggleGoal = (id: string) => {
    setGoals((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  };

  const toggleExperience = (item: string) => {
    setExperiences((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const validSortedStarts = pastPeriodStarts
    .filter((d) => d.trim().length > 0)
    .sort();

  const computedCycleAvg = (() => {
    if (validSortedStarts.length < 2) return null;
    const diffs: number[] = [];
    for (let i = 1; i < validSortedStarts.length; i++) {
      const gap = diffDays(validSortedStarts[i - 1], validSortedStarts[i]);
      if (gap >= 15 && gap <= 60) diffs.push(gap);
    }
    if (diffs.length === 0) return null;
    return Math.round(diffs.reduce((a, b) => a + b, 0) / diffs.length);
  })();

  const finishOnboarding = () => {
    onComplete({
      settings: {
        name: displayName,
        defaultCycleLength: computedCycleAvg ?? cycleLength,
        defaultPeriodLength: periodLength,
        trackingGoals: [...goals, ...experiences],
        showFertilityPredictions: showFertility,
        theme,
        discreetMode,
        onboardingCompleted: true,
      },
      pastPeriodStarts: validSortedStarts,
    });
  };

  return (
    <div
      className={`min-h-[100dvh] flex items-center justify-center p-4 sm:p-6 transition-colors ${
        theme === 'dark' ? 'dark' : ''
      }`}
      style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}
    >
      <div
        className="w-full max-w-xl rounded-3xl border shadow-xl p-5 sm:p-10 space-y-6 sm:space-y-7 animate-luna-fade-up"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-soft)',
        }}
      >
        {/* Top Progress & Skip */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-1">
            {Array.from({ length: totalSteps }).map((_, idx) => (
              <div
                key={idx}
                className="h-1.5 flex-1 rounded-full transition-all duration-300"
                style={{
                  backgroundColor:
                    idx <= step ? 'var(--accent-rose)' : 'var(--border-soft)',
                }}
              />
            ))}
          </div>
          <span className="text-[11px] font-medium text-[var(--text-secondary)]">
            {step + 1} of {totalSteps}
          </span>
          <button
            type="button"
            onClick={finishOnboarding}
            className="text-xs font-medium text-[var(--text-secondary)] hover:underline cursor-pointer shrink-0"
          >
            Skip
          </button>
        </div>

        {/* Step 0: Warm Welcome & Name */}
        {step === 0 && (
          <div className="space-y-6">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{
                backgroundColor: 'var(--accent-rose-soft)',
                color: 'var(--accent-rose)',
              }}
            >
              <Sparkles className="w-6 h-6" />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-rose)]">
                Welcome to Your Sanctuary
              </p>
              <h1 className="font-display text-3xl font-medium tracking-tight">
                {displayName ? `Welcome, ${displayName}` : 'Welcome, Angel'}
              </h1>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Your radiant, personal sanctuary awaits. Step into a space crafted to
                cherish your rhythm, comfort, and beauty every single day.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">
                What is your name? (so we can greet you personally)
              </label>
              <input
                type="text"
                placeholder="Enter your sweet name or nickname"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                className="w-full px-4 py-3.5 rounded-2xl border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-rose)]"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-soft)',
                }}
              />
            </div>

            {/* Partner Link Paste Box for Male Partner */}
            <div
              className="rounded-2xl border p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-soft)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setShowPartnerBox((v) => !v);
                  setPartnerLinkError('');
                }}
                className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <Link2 className="w-4 h-4 text-[var(--accent-rose)]" />
                  Are you a partner? Paste her link here
                </span>
                <span className="text-[11px] font-semibold text-[var(--accent-rose)]">
                  {showPartnerBox ? 'Hide' : 'Open'}
                </span>
              </button>

              {showPartnerBox && (
                <div className="space-y-2.5 pt-1">
                  <input
                    type="text"
                    placeholder="Paste the HerFlow Partner Link she sent you..."
                    value={partnerLinkInput}
                    onChange={(e) => {
                      setPartnerLinkInput(e.target.value);
                      setPartnerLinkError('');
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-[var(--accent-rose)]"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-soft)',
                    }}
                  />
                  {partnerLinkError && (
                    <p className="text-[11px] font-medium text-red-500">
                      {partnerLinkError}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const parsed = parsePartnerSnapshotFromInput(
                        partnerLinkInput,
                        todayKey
                      );
                      if (!parsed) {
                        setPartnerLinkError(
                          'Please paste a valid HerFlow Partner Link.'
                        );
                        return;
                      }
                      onOpenPartnerLink(parsed);
                    }}
                    className="w-full py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer hover:opacity-95 transition-opacity"
                    style={{ backgroundColor: 'var(--accent-rose)' }}
                  >
                    Open Partner View
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 1: Natural Rhythm */}
        {step === 1 && (
          <div className="space-y-5">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{
                backgroundColor: 'var(--accent-rose-soft)',
                color: 'var(--accent-rose)',
              }}
            >
              <CalendarHeart className="w-6 h-6" />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-rose)]">
                Your Natural Rhythm
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-medium">
                {displayName
                  ? `Tell us about your cycle, ${displayName}`
                  : 'Tell us about your cycle'}
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Every woman&apos;s rhythm is uniquely hers. These gentle estimates help
                personalize your first forecast.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                    Past period start dates (optional)
                  </label>
                  {pastPeriodStarts.length < 6 && (
                    <button
                      type="button"
                      onClick={() => setPastPeriodStarts((prev) => [...prev, ''])}
                      className="flex items-center gap-1 text-xs font-semibold text-[var(--accent-rose)] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add past month
                    </button>
                  )}
                </div>

                {pastPeriodStarts.map((dateVal, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <div
                      className="relative flex-1 min-w-0 rounded-2xl border px-4 py-3 flex items-center justify-between gap-2 overflow-hidden"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-soft)',
                      }}
                    >
                      <span
                        className={`text-sm truncate ${
                          dateVal
                            ? 'font-medium text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {dateVal
                          ? formatLongDate(dateVal)
                          : idx === 0
                            ? 'Most recent period start'
                            : `Earlier period #${idx + 1}`}
                      </span>
                      <CalendarHeart className="w-4 h-4 shrink-0 text-[var(--accent-rose)]" />
                      <input
                        type="date"
                        max={todayKey}
                        value={dateVal}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPastPeriodStarts((prev) =>
                            prev.map((item, i) => (i === idx ? val : item))
                          );
                        }}
                        aria-label={`Past period start ${idx + 1}`}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                    </div>
                    {pastPeriodStarts.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setPastPeriodStarts((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-2.5 rounded-xl border hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
                        style={{ borderColor: 'var(--border-soft)' }}
                        aria-label="Remove date"
                      >
                        <X className="w-4 h-4 text-[var(--text-secondary)]" />
                      </button>
                    )}
                  </div>
                ))}

                {computedCycleAvg !== null && (
                  <p className="text-xs font-medium text-[var(--accent-sage)]">
                    Calculated from your past months: ~{computedCycleAvg}-day cycle
                  </p>
                )}
              </div>

              <div>
                <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                  How predictable is your cycle usually?
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {REGULARITY_OPTIONS.map((opt) => {
                    const active = regularity === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRegularity(opt.id)}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                          active ? 'ring-2 ring-[var(--accent-rose)] border-transparent' : ''
                        }`}
                        style={{
                          backgroundColor: active
                            ? 'var(--accent-rose-soft)'
                            : 'var(--bg-subtle)',
                          borderColor: active ? 'var(--accent-rose)' : 'var(--border-soft)',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                className="p-4 rounded-2xl space-y-3.5"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Typical cycle length</span>
                    <span className="text-[var(--accent-rose)]">{cycleLength} days</span>
                  </div>
                  <input
                    type="range"
                    min={21}
                    max={42}
                    value={cycleLength}
                    onChange={(e) => setCycleLength(Number(e.target.value))}
                    className="w-full accent-[var(--accent-rose)]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Typical period duration</span>
                    <span className="text-[var(--accent-rose)]">{periodLength} days</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={10}
                    value={periodLength}
                    onChange={(e) => setPeriodLength(Number(e.target.value))}
                    className="w-full accent-[var(--accent-rose)]"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Feminine Comfort & Intentions */}
        {step === 2 && (
          <div className="space-y-5">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{
                backgroundColor: 'var(--accent-plum-soft)',
                color: 'var(--accent-plum)',
              }}
            >
              <HeartHandshake className="w-6 h-6" />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-plum)]">
                Your Comfort &amp; Care
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-medium">
                How can HerFlow best care for you?
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Share what you commonly experience so your insights feel truly personal.
              </p>
            </div>

            <div>
              <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                What do you usually notice during your cycle?
              </div>
              <div className="flex flex-wrap gap-2">
                {EXPERIENCE_OPTIONS.map((item) => {
                  const active = experiences.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleExperience(item)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer flex items-center gap-1.5 ${
                        active ? 'text-white border-transparent' : ''
                      }`}
                      style={{
                        backgroundColor: active
                          ? 'var(--accent-plum)'
                          : 'var(--bg-subtle)',
                        borderColor: active ? 'transparent' : 'var(--border-soft)',
                      }}
                    >
                      {active && <Check className="w-3 h-3" />}
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">
                Your primary focus
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {GOAL_OPTIONS.map((goal) => {
                  const active = goals.includes(goal.id);
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => toggleGoal(goal.id)}
                      className={`text-left p-3.5 rounded-2xl border flex items-start justify-between gap-2 transition-all cursor-pointer ${
                        active ? 'ring-2 ring-[var(--accent-rose)] border-transparent' : ''
                      }`}
                      style={{
                        backgroundColor: active
                          ? 'var(--accent-rose-soft)'
                          : 'var(--bg-subtle)',
                        borderColor: active ? 'var(--accent-rose)' : 'var(--border-soft)',
                      }}
                    >
                      <div>
                        <div className="text-xs font-semibold">{goal.title}</div>
                        <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                          {goal.description}
                        </div>
                      </div>
                      {active && (
                        <Check className="w-3.5 h-3.5 shrink-0 text-[var(--accent-rose)] mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <label
              className="flex items-center justify-between p-3.5 rounded-2xl cursor-pointer"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <span className="text-xs font-medium">
                Include ovulation &amp; fertile window estimates
              </span>
              <input
                type="checkbox"
                checked={showFertility}
                onChange={(e) => setShowFertility(e.target.checked)}
                className="w-4 h-4 accent-[var(--accent-rose)]"
              />
            </label>
          </div>
        )}

        {/* Step 3: Sanctuary Preferences */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-sage)]">
                Almost Ready
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-medium">
                {displayName
                  ? `Everything is ready for you, ${displayName}`
                  : 'Make this space feel like home'}
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                You deserve warmth, clarity, and gentle care every single day. You can
                adjust any preference anytime in Settings.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                  Choose your atmosphere
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    className={`flex items-center justify-center gap-2 py-3.5 rounded-2xl border text-sm font-semibold cursor-pointer ${
                      theme === 'light' ? 'ring-2 ring-[var(--accent-rose)]' : ''
                    }`}
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-soft)',
                    }}
                  >
                    <Sun className="w-4 h-4" />
                    Warm Daylight
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    className={`flex items-center justify-center gap-2 py-3.5 rounded-2xl border text-sm font-semibold cursor-pointer ${
                      theme === 'dark' ? 'ring-2 ring-[var(--accent-rose)]' : ''
                    }`}
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-soft)',
                    }}
                  >
                    <Moon className="w-4 h-4" />
                    Evening Plum
                  </button>
                </div>
              </div>

              <label
                className="flex items-center justify-between p-4 rounded-2xl cursor-pointer"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <div className="flex items-center gap-3">
                  <EyeOff className="w-4 h-4 text-[var(--accent-plum)]" />
                  <div>
                    <div className="text-sm font-semibold">Discreet Mode</div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      Use subtle wellness phrasing on the main screen
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={discreetMode}
                  onChange={(e) => setDiscreetMode(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent-rose)]"
                />
              </label>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div
          className="flex items-center justify-between pt-4 border-t"
          style={{ borderColor: 'var(--border-soft)' }}
        >
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
          ) : (
            <div />
          )}

          {step < totalSteps - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-semibold text-white shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              Continue
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={finishOnboarding}
              className="flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-semibold text-white shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              {displayName ? `Welcome Home, ${displayName}` : 'Enter My Sanctuary'}
              <Sparkles className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
