import React from 'react';
import {
  Activity,
  Baby,
  Bell,
  CalendarPlus,
  Check,
  Droplets,
  GlassWater,
  Heart,
  Leaf,
  Plus,
  Sparkles,
  Sun,
  Utensils,
  X,
} from 'lucide-react';
import { CycleAnalysis, DailyLog, PartnerFeedback, UserSettings } from '../types/cycle';
import { PHASE_INFO, SELF_CARE_OPTIONS } from '../utils/constants';
import { addDays, formatLongDate, formatShortDate, parseDateKey } from '../utils/date';
import { CycleRing } from './CycleRing';

interface DashboardViewProps {
  todayKey: string;
  logs: Record<string, DailyLog>;
  analysis: CycleAnalysis;
  settings: UserSettings;
  unreadFeedback: PartnerFeedback[];
  onDismissFeedback: () => void;
  onOpenLogModal: (dateKey: string) => void;
  onQuickTogglePeriodToday: () => void;
  onUpdateTodayWellness: (patch: { waterGlasses?: number; selfCare?: string[] }) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  todayKey,
  logs,
  analysis,
  settings,
  unreadFeedback,
  onDismissFeedback,
  onOpenLogModal,
  onQuickTogglePeriodToday,
  onUpdateTodayWellness,
}) => {
  const todayLog = logs[todayKey];
  const phaseInfo = analysis.currentPhase ? PHASE_INFO[analysis.currentPhase] : null;
  const nextPrediction = analysis.predictions[0] ?? null;

  const recentDays = Array.from({ length: 7 }, (_, i) => addDays(todayKey, i - 6));

  const getGreeting = () => {
    const hour = new Date().getHours();
    const base = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    return settings.name.trim() ? `${base}, ${settings.name.trim()}` : base;
  };

  const showPeriodReminder =
    !analysis.isOnPeriodToday &&
    settings.periodReminderDays > 0 &&
    analysis.daysUntilNextPeriod !== null &&
    analysis.daysUntilNextPeriod >= 0 &&
    analysis.daysUntilNextPeriod <= settings.periodReminderDays;

  const waterGlasses = todayLog?.waterGlasses ?? 0;
  const selfCareDone = todayLog?.selfCare ?? [];

  const toggleSelfCare = (id: string) => {
    const next = selfCareDone.includes(id)
      ? selfCareDone.filter((x) => x !== id)
      : [...selfCareDone, id];
    onUpdateTodayWellness({ selfCare: next });
  };

  const latestFeedback = unreadFeedback[0] ?? null;
  const extraFeedbackCount = Math.max(0, unreadFeedback.length - 1);

  return (
    <div className="space-y-6">
      {/* Latest Unread Partner Caring Feedback (single banner so Today stays clean) */}
      {latestFeedback && (
        <div
          className="rounded-3xl border p-4 flex items-start justify-between gap-3"
          style={{
            backgroundColor: 'var(--accent-rose-soft)',
            borderColor: 'var(--accent-rose)',
          }}
        >
          <div className="flex items-start gap-3">
            <Heart className="w-5 h-5 shrink-0 text-[var(--accent-rose)] mt-0.5 fill-[var(--accent-rose)]" />
            <div>
              <div className="text-xs font-semibold text-[var(--accent-rose)]">
                {latestFeedback.type === 'viewed'
                  ? `${latestFeedback.partnerName} just viewed your cycle`
                  : `${latestFeedback.partnerName} sent caring feedback`}
                {extraFeedbackCount > 0 ? ` (+${extraFeedbackCount} more in Care)` : ''}
              </div>
              {latestFeedback.type === 'feedback' && latestFeedback.message && (
                <p className="text-sm font-medium mt-0.5">
                  &ldquo;{latestFeedback.message}&rdquo;
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissFeedback}
            className="p-1.5 rounded-full hover:bg-black/5 cursor-pointer shrink-0"
            aria-label="Dismiss caring note"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Gentle Cycle Reminder Banner */}
      {showPeriodReminder && (
        <div
          className="rounded-3xl border p-4 flex items-center gap-3"
          style={{
            backgroundColor: 'var(--accent-plum-soft)',
            borderColor: 'var(--accent-plum)',
          }}
        >
          <Bell className="w-5 h-5 shrink-0 text-[var(--accent-plum)]" />
          <p className="text-xs sm:text-sm font-medium">
            {analysis.daysUntilNextPeriod === 0
              ? settings.discreetMode
                ? 'Cycle reminder: Your next phase may begin today.'
                : 'Gentle reminder: Your period is expected today. Take extra care of yourself.'
              : settings.discreetMode
                ? `Cycle reminder: Next phase expected in ${analysis.daysUntilNextPeriod} day${analysis.daysUntilNextPeriod === 1 ? '' : 's'}.`
                : `Gentle reminder: Your period is expected in ${analysis.daysUntilNextPeriod} day${analysis.daysUntilNextPeriod === 1 ? '' : 's'}.`}
          </p>
        </div>
      )}

      {/* Greeting Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            {formatLongDate(todayKey)}
          </p>
          <h1 className="font-display text-3xl font-medium tracking-tight mt-0.5">
            {getGreeting()}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={onQuickTogglePeriodToday}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: analysis.isOnPeriodToday
                ? 'var(--accent-rose-soft)'
                : 'var(--bg-card)',
              borderColor: analysis.isOnPeriodToday
                ? 'var(--accent-rose)'
                : 'var(--border-soft)',
              color: analysis.isOnPeriodToday
                ? 'var(--accent-rose)'
                : 'var(--text-primary)',
            }}
          >
            <Droplets className="w-3.5 h-3.5" />
            {analysis.isOnPeriodToday
              ? settings.discreetMode
                ? 'Clear Flow Today'
                : 'Period Logged Today'
              : settings.discreetMode
                ? 'Log Cycle Day'
                : 'Period Started'}
          </button>

          <button
            type="button"
            onClick={() => onOpenLogModal(todayKey)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold text-white shadow-sm hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: 'var(--accent-rose)' }}
          >
            <Plus className="w-4 h-4" />
            {todayLog ? 'Edit Today' : 'Log Today'}
          </button>
        </div>
      </header>

      {/* Main Grid: Cycle Ring + Milestones */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Cycle Ring Card */}
        <div
          className="lg:col-span-7 rounded-3xl border p-6 sm:p-8 flex flex-col items-center justify-between"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-soft)',
          }}
        >
          <CycleRing
            analysis={analysis}
            settings={settings}
            onLogToday={() => onOpenLogModal(todayKey)}
          />

          {/* 7-day rolling strip */}
          <div className="w-full mt-6 pt-5 border-t" style={{ borderColor: 'var(--border-soft)' }}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Recent 7 Days
              </span>
              <span className="text-xs text-[var(--text-secondary)]">Tap any day to log</span>
            </div>
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {recentDays.map((dateKey) => {
                const log = logs[dateKey];
                const isToday = dateKey === todayKey;
                const d = parseDateKey(dateKey);
                const weekday = d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
                const hasFlow = log && log.flow !== 'none';
                const hasOther =
                  log &&
                  (log.symptoms.length > 0 || log.moods.length > 0 || log.notes.length > 0);
                const isPredicted = analysis.predictedPeriodDates.has(dateKey);

                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => onOpenLogModal(dateKey)}
                    className={`flex flex-col items-center py-2 sm:py-2.5 px-0.5 rounded-xl sm:rounded-2xl border transition-all cursor-pointer min-w-0 ${
                      isToday ? 'ring-2 ring-[var(--accent-rose)] border-transparent' : ''
                    }`}
                    style={{
                      backgroundColor: hasFlow
                        ? 'var(--accent-rose-soft)'
                        : 'var(--bg-subtle)',
                      borderColor: isToday ? 'var(--accent-rose)' : 'var(--border-soft)',
                    }}
                  >
                    <span className="text-[10px] font-medium uppercase text-[var(--text-secondary)]">
                      {weekday}
                    </span>
                    <span className="text-sm font-semibold mt-0.5">{d.getDate()}</span>
                    <div className="h-2 flex items-center gap-0.5 mt-1">
                      {hasFlow && (
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: 'var(--accent-rose)' }}
                        />
                      )}
                      {!hasFlow && isPredicted && (
                        <span
                          className="w-1.5 h-1.5 rounded-full border"
                          style={{ borderColor: 'var(--accent-rose)' }}
                        />
                      )}
                      {hasOther && (
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: 'var(--accent-plum)' }}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Upcoming & Cycle Summary */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Upcoming Windows */}
          <div
            className="rounded-3xl border p-6 space-y-4"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-soft)',
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-medium">Cycle Forecast</h2>
              <span
                className="text-xs font-medium px-2.5 py-1 rounded-full"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                {analysis.regularityLabel}
              </span>
            </div>

            <div className="space-y-3">
              <div
                className="p-3.5 rounded-2xl flex items-center justify-between gap-2"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 shrink-0 rounded-xl flex items-center justify-center"
                    style={{
                      backgroundColor: 'var(--accent-rose-soft)',
                      color: 'var(--accent-rose)',
                    }}
                  >
                    <CalendarPlus className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-[var(--text-secondary)]">
                      {settings.discreetMode ? 'Next Cycle Start' : 'Next Predicted Period'}
                    </div>
                    <div className="text-sm font-semibold truncate">
                      {nextPrediction ? formatShortDate(nextPrediction.periodStart) : 'Not set yet'}
                    </div>
                  </div>
                </div>
                {nextPrediction && (
                  <span className="text-xs font-medium text-[var(--text-secondary)] shrink-0">
                    ~{analysis.averagePeriodLength}d
                  </span>
                )}
              </div>

              {settings.showFertilityPredictions && (
                <div
                  className="p-3.5 rounded-2xl flex items-center justify-between gap-2"
                  style={{ backgroundColor: 'var(--bg-subtle)' }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 shrink-0 rounded-xl flex items-center justify-center"
                      style={{
                        backgroundColor: 'var(--accent-amber-soft)',
                        color: 'var(--accent-amber)',
                      }}
                    >
                      <Sun className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs text-[var(--text-secondary)]">
                        {settings.discreetMode ? 'Peak Window' : 'Estimated Fertile Window'}
                      </div>
                      <div className="text-sm font-semibold truncate">
                        {nextPrediction
                          ? `${formatShortDate(nextPrediction.fertileStart)} to ${formatShortDate(
                              nextPrediction.fertileEnd
                            )}`
                          : 'Not set yet'}
                      </div>
                    </div>
                  </div>
                  {nextPrediction && (
                    <span className="text-xs font-medium text-[var(--text-secondary)] shrink-0">
                      Ov. {formatShortDate(nextPrediction.ovulationDate)}
                    </span>
                  )}
                </div>
              )}

              {settings.showFertilityPredictions && (
                <div
                  className="p-3.5 rounded-2xl flex items-center justify-between gap-2"
                  style={{ backgroundColor: 'var(--bg-subtle)' }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 shrink-0 rounded-xl flex items-center justify-center"
                      style={{
                        backgroundColor:
                          analysis.pregnancyChance === 'Peak' || analysis.pregnancyChance === 'High'
                            ? 'var(--accent-rose-soft)'
                            : 'var(--accent-sage-soft)',
                        color:
                          analysis.pregnancyChance === 'Peak' || analysis.pregnancyChance === 'High'
                            ? 'var(--accent-rose)'
                            : 'var(--accent-sage)',
                      }}
                    >
                      <Baby className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs text-[var(--text-secondary)]">
                        {settings.discreetMode ? 'Vitality Index' : 'Pregnancy Chance Today'}
                      </div>
                      <div className="text-sm font-semibold">
                        {analysis.pregnancyChance}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-[var(--text-secondary)] shrink-0">
                    {analysis.pregnancyChance === 'Peak'
                      ? 'Peak window'
                      : analysis.pregnancyChance === 'High' || analysis.pregnancyChance === 'Medium'
                        ? 'Fertile days'
                        : 'Low chance'}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div
                className="p-3.5 rounded-2xl border"
                style={{ borderColor: 'var(--border-soft)' }}
              >
                <div className="text-xs text-[var(--text-secondary)]">Avg Cycle Length</div>
                <div className="font-display text-2xl font-medium mt-0.5">
                  {analysis.averageCycleLength} <span className="text-sm font-sans">days</span>
                </div>
              </div>
              <div
                className="p-3.5 rounded-2xl border"
                style={{ borderColor: 'var(--border-soft)' }}
              >
                <div className="text-xs text-[var(--text-secondary)]">Avg Period Length</div>
                <div className="font-display text-2xl font-medium mt-0.5">
                  {analysis.averagePeriodLength} <span className="text-sm font-sans">days</span>
                </div>
              </div>
            </div>
          </div>

          {/* Today's Check-in Snapshot */}
          <div
            className="rounded-3xl border p-6"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-soft)',
            }}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-medium">Today&apos;s Log</h2>
              <button
                type="button"
                onClick={() => onOpenLogModal(todayKey)}
                className="text-xs font-semibold text-[var(--accent-rose)] hover:underline cursor-pointer"
              >
                {todayLog ? 'Update' : 'Add Entry'}
              </button>
            </div>
            {todayLog ? (
              <div className="space-y-2 text-sm">
                <div className="flex flex-wrap gap-2">
                  {todayLog.flow !== 'none' && (
                    <span
                      className="px-2.5 py-1 rounded-full text-xs font-medium capitalize"
                      style={{
                        backgroundColor: 'var(--accent-rose-soft)',
                        color: 'var(--accent-rose)',
                      }}
                    >
                      Flow: {todayLog.flow}
                    </span>
                  )}
                  <span
                    className="px-2.5 py-1 rounded-full text-xs font-medium"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    Energy: {todayLog.energyLevel}/5
                  </span>
                  {todayLog.painLevel > 0 && (
                    <span
                      className="px-2.5 py-1 rounded-full text-xs font-medium"
                      style={{ backgroundColor: 'var(--bg-subtle)' }}
                    >
                      Pain: {todayLog.painLevel}/5
                    </span>
                  )}
                  {todayLog.sleepHours !== undefined && (
                    <span
                      className="px-2.5 py-1 rounded-full text-xs font-medium"
                      style={{ backgroundColor: 'var(--bg-subtle)' }}
                    >
                      Sleep: {todayLog.sleepHours}h
                    </span>
                  )}
                </div>
                {todayLog.notes && (
                  <p className="text-xs text-[var(--text-secondary)] italic line-clamp-2 pt-1">
                    &ldquo;{todayLog.notes}&rdquo;
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">
                No symptoms, mood, or notes logged for today yet.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Daily Hydration & Self-Care */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div
          className="rounded-3xl border p-5 sm:p-6 space-y-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GlassWater className="w-4 h-4 text-[var(--accent-sage)]" />
              <h2 className="font-display text-lg font-medium">Daily Hydration</h2>
            </div>
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              {waterGlasses} / 8 glasses
            </span>
          </div>

          <div className="grid grid-cols-8 gap-1.5">
            {Array.from({ length: 8 }).map((_, idx) => {
              const filled = idx < waterGlasses;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    onUpdateTodayWellness({
                      waterGlasses: idx + 1 === waterGlasses ? idx : idx + 1,
                    })
                  }
                  className="h-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer"
                  style={{
                    backgroundColor: filled
                      ? 'var(--accent-sage-soft)'
                      : 'var(--bg-subtle)',
                    borderColor: filled ? 'var(--accent-sage)' : 'var(--border-soft)',
                    color: filled ? 'var(--accent-sage)' : 'var(--text-secondary)',
                  }}
                  aria-label={`Set water intake to ${idx + 1} glasses`}
                >
                  <Droplets className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
        </div>

        <div
          className="rounded-3xl border p-5 sm:p-6 space-y-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--accent-rose)]" />
            <h2 className="font-display text-lg font-medium">Today&apos;s Self-Care</h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {SELF_CARE_OPTIONS.map((item) => {
              const active = selfCareDone.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleSelfCare(item.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer flex items-center gap-1.5 ${
                    active ? 'text-white border-transparent' : ''
                  }`}
                  style={{
                    backgroundColor: active
                      ? 'var(--accent-rose)'
                      : 'var(--bg-subtle)',
                    borderColor: active ? 'transparent' : 'var(--border-soft)',
                  }}
                >
                  {active && <Check className="w-3 h-3" />}
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Phase Wellness Guide */}
      {phaseInfo && (
        <section
          className="rounded-3xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-soft)',
          }}
        >
          <div className="flex items-center gap-2.5 mb-2">
            <Sparkles className="w-4 h-4" style={{ color: phaseInfo.accentColor }} />
            <h2 className="font-display text-lg font-medium">
              {settings.discreetMode ? phaseInfo.discreetLabel : phaseInfo.label} Insights
            </h2>
          </div>
          <p className="text-sm text-[var(--text-secondary)] mb-5">
            {phaseInfo.hormoneSummary}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div
              className="p-4 rounded-2xl"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider mb-1.5">
                <Leaf className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                Self-Care
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {phaseInfo.selfCareTip}
              </p>
            </div>

            <div
              className="p-4 rounded-2xl"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider mb-1.5">
                <Activity className="w-3.5 h-3.5 text-[var(--accent-rose)]" />
                Movement
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {phaseInfo.movementTip}
              </p>
            </div>

            <div
              className="p-4 rounded-2xl"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider mb-1.5">
                <Utensils className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
                Nourishment
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {phaseInfo.nutritionTip}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
