import React from 'react';
import { BarChart3, CalendarRange, Sparkles, TrendingUp } from 'lucide-react';
import { CycleAnalysis, DailyLog, UserSettings } from '../types/cycle';
import { MOOD_OPTIONS, PHASE_INFO, SYMPTOM_OPTIONS } from '../utils/constants';
import { summarizeSymptomsAndMoods } from '../utils/cycleEngine';
import { formatShortDate } from '../utils/date';

interface InsightsViewProps {
  logs: Record<string, DailyLog>;
  analysis: CycleAnalysis;
  settings: UserSettings;
}

function getFriendlyRhythmLabel(regularity: CycleAnalysis['regularityLabel']): {
  title: string;
  subtitle: string;
} {
  switch (regularity) {
    case 'Very Regular':
      return { title: 'Very Steady', subtitle: 'Arrives right around the same time' };
    case 'Regular':
      return { title: 'Steady', subtitle: 'Follows a gentle, predictable rhythm' };
    case 'Variable':
      return { title: 'Flexible', subtitle: 'Shifts by a few days sometimes' };
    default:
      return { title: 'Learning', subtitle: 'More logs will reveal your pattern' };
  }
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  logs,
  analysis,
  settings,
}) => {
  const { topSymptoms, topMoods, totalLoggedDays } = summarizeSymptomsAndMoods(
    logs,
    analysis
  );

  const completedEpisodes = analysis.episodes.filter((e) => e.cycleLength !== null);
  const recentEpisodes = [...analysis.episodes].reverse();
  const rhythm = getFriendlyRhythmLabel(analysis.regularityLabel);

  const symptomLabel = (id: string) =>
    SYMPTOM_OPTIONS.find((s) => s.id === id)?.label ?? id;
  const moodLabel = (id: string) => MOOD_OPTIONS.find((m) => m.id === id)?.label ?? id;

  const maxCycleChart = Math.max(
    35,
    ...completedEpisodes.map((e) => e.cycleLength ?? 28)
  );

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
          Your Patterns
        </p>
        <h1 className="font-display text-3xl font-medium tracking-tight mt-0.5">
          Cycle Insights
        </h1>
      </header>

      {/* Friendly Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div
          className="rounded-3xl border p-4 sm:p-5"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
        >
          <div className="text-xs text-[var(--text-secondary)]">Typical Cycle</div>
          <div className="font-display text-2xl sm:text-3xl font-medium mt-1">
            {analysis.averageCycleLength} <span className="text-sm font-sans">days</span>
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-1">
            From one period to the next
          </div>
        </div>

        <div
          className="rounded-3xl border p-4 sm:p-5"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
        >
          <div className="text-xs text-[var(--text-secondary)]">Typical Period</div>
          <div className="font-display text-2xl sm:text-3xl font-medium mt-1">
            {analysis.averagePeriodLength} <span className="text-sm font-sans">days</span>
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-1">
            How long bleeding usually lasts
          </div>
        </div>

        <div
          className="rounded-3xl border p-4 sm:p-5"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
        >
          <div className="text-xs text-[var(--text-secondary)]">Your Rhythm</div>
          <div className="font-display text-xl sm:text-3xl font-medium mt-1">
            {rhythm.title}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-1">
            {rhythm.subtitle}
          </div>
        </div>

        <div
          className="rounded-3xl border p-4 sm:p-5"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
        >
          <div className="text-xs text-[var(--text-secondary)]">Days Checked In</div>
          <div className="font-display text-2xl sm:text-3xl font-medium mt-1">{totalLoggedDays}</div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-1">
            Total days you&apos;ve logged
          </div>
        </div>
      </div>

      {/* Recent Cycles Chart */}
      <section
        className="rounded-3xl border p-6"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
      >
        <div className="flex items-center gap-2 mb-1">
          <TrendingUp className="w-4 h-4 text-[var(--accent-rose)]" />
          <h2 className="font-display text-lg font-medium">How Long Each Cycle Lasted</h2>
        </div>
        <p className="text-xs text-[var(--text-secondary)] mb-4">
          A simple look at the number of days between your recent periods.
        </p>

        {completedEpisodes.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)] py-6 text-center">
            Once you log two periods, you&apos;ll see your cycle lengths compared here.
          </p>
        ) : (
          <div className="space-y-3">
            {completedEpisodes.slice(-8).map((ep) => {
              const len = ep.cycleLength ?? 28;
              const pct = Math.min(100, Math.round((len / maxCycleChart) * 100));
              return (
                <div key={ep.startDate} className="flex items-center gap-3">
                  <div className="w-24 shrink-0 text-xs text-[var(--text-secondary)]">
                    {formatShortDate(ep.startDate)}
                  </div>
                  <div
                    className="flex-1 h-7 rounded-full overflow-hidden flex items-center"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <div
                      className="h-full rounded-full flex items-center justify-end pr-3 text-xs font-semibold text-white transition-all"
                      style={{
                        width: `${Math.max(18, pct)}%`,
                        backgroundColor: 'var(--accent-rose)',
                      }}
                    >
                      {len} days
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* What You Notice Most */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section
          className="rounded-3xl border p-6"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
        >
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-[var(--accent-rose)]" />
            <h2 className="font-display text-lg font-medium">What You Notice Most</h2>
          </div>

          {topSymptoms.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)] py-4">
              Log how your body feels on any day to see your most common patterns here.
            </p>
          ) : (
            <div className="space-y-3">
              {topSymptoms.slice(0, 6).map((item) => {
                const phaseLabel = settings.discreetMode
                  ? PHASE_INFO[item.topPhase].discreetLabel
                  : PHASE_INFO[item.topPhase].label;
                return (
                  <div
                    key={item.symptom}
                    className="flex items-center justify-between p-3 rounded-2xl"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <div>
                      <div className="text-sm font-semibold">
                        {symptomLabel(item.symptom)}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        Most common during {phaseLabel}
                      </div>
                    </div>
                    <span
                      className="px-2.5 py-1 rounded-full text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                      }}
                    >
                      {item.count} {item.count === 1 ? 'day' : 'days'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section
          className="rounded-3xl border p-6"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
        >
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-[var(--accent-plum)]" />
            <h2 className="font-display text-lg font-medium">How You&apos;ve Felt</h2>
          </div>

          {topMoods.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)] py-4">
              Log your moods during daily check-ins to see them summarized here.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              {topMoods.map((m) => (
                <div
                  key={m.mood}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-2xl border"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-soft)',
                  }}
                >
                  <span className="text-sm font-medium">{moodLabel(m.mood)}</span>
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: 'var(--bg-card)' }}
                  >
                    {m.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Past Periods Table */}
      <section
        className="rounded-3xl border p-6"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
      >
        <div className="flex items-center gap-2 mb-4">
          <CalendarRange className="w-4 h-4 text-[var(--accent-sage)]" />
          <h2 className="font-display text-lg font-medium">Past Periods</h2>
        </div>

        {recentEpisodes.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)] py-4">
            Your logged periods will appear here.
          </p>
        ) : (
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full min-w-[400px] text-left text-sm">
              <thead>
                <tr
                  className="border-b text-xs uppercase tracking-wider text-[var(--text-secondary)]"
                  style={{ borderColor: 'var(--border-soft)' }}
                >
                  <th className="py-2.5 pr-4 font-semibold">Started</th>
                  <th className="py-2.5 pr-4 font-semibold">Ended</th>
                  <th className="py-2.5 pr-4 font-semibold">Lasted</th>
                  <th className="py-2.5 font-semibold">Heaviest Flow</th>
                </tr>
              </thead>
              <tbody>
                {recentEpisodes.map((ep) => (
                  <tr
                    key={ep.startDate}
                    className="border-b last:border-b-0"
                    style={{ borderColor: 'var(--border-soft)' }}
                  >
                    <td className="py-3 pr-4 font-medium">{formatShortDate(ep.startDate)}</td>
                    <td className="py-3 pr-4 text-[var(--text-secondary)]">
                      {formatShortDate(ep.endDate)}
                    </td>
                    <td className="py-3 pr-4">{ep.periodLength} days</td>
                    <td className="py-3 capitalize text-[var(--text-secondary)]">
                      {ep.peakFlow}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
