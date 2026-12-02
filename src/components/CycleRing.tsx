import React from 'react';
import { CycleAnalysis, UserSettings } from '../types/cycle';
import { PHASE_INFO } from '../utils/constants';

interface CycleRingProps {
  analysis: CycleAnalysis;
  settings: UserSettings;
  onLogToday: () => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
}

export const CycleRing: React.FC<CycleRingProps> = ({
  analysis,
  settings,
  onLogToday,
}) => {
  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 112;
  const strokeWidth = 14;

  const totalDays = Math.max(analysis.averageCycleLength, analysis.currentCycleDay ?? 1);
  const periodDays = Math.min(analysis.averagePeriodLength, totalDays);
  const ovulationDay = Math.max(periodDays + 2, totalDays - 14);
  const fertileStartDay = Math.max(periodDays + 1, ovulationDay - 4);
  const fertileEndDay = Math.min(totalDays, ovulationDay + 1);

  const dayToAngle = (day: number) => ((day - 1) / totalDays) * 360;

  const menstrualEndAngle = (periodDays / totalDays) * 360 - 3;
  const follicularStartAngle = (periodDays / totalDays) * 360 + 3;
  const fertileStartAngle = dayToAngle(fertileStartDay) + 2;
  const fertileEndAngle = (fertileEndDay / totalDays) * 360 - 2;
  const lutealStartAngle =
    (settings.showFertilityPredictions ? (fertileEndDay / totalDays) * 360 : fertileStartAngle) + 3;
  const lutealEndAngle = 357;

  const currentDay = analysis.currentCycleDay;
  const markerAngle = currentDay
    ? ((Math.min(currentDay, totalDays) - 0.5) / totalDays) * 360
    : 0;
  const markerPos = polarToCartesian(cx, cy, radius, markerAngle);

  const phaseMeta = analysis.currentPhase ? PHASE_INFO[analysis.currentPhase] : null;
  const phaseLabel = phaseMeta
    ? settings.discreetMode
      ? phaseMeta.discreetLabel
      : phaseMeta.label
    : 'Ready to Track';

  const getStatusSubtitle = () => {
    if (!analysis.currentCycleDay) {
      return 'Log your last period start to unlock cycle predictions';
    }
    if (analysis.isOnPeriodToday) {
      return settings.discreetMode ? 'Active rest window' : 'Period active today';
    }
    if (analysis.daysUntilNextPeriod === null) return '';
    if (analysis.daysUntilNextPeriod === 0) {
      return settings.discreetMode ? 'Cycle transition expected today' : 'Period expected today';
    }
    if (analysis.daysUntilNextPeriod < 0) {
      const late = Math.abs(analysis.daysUntilNextPeriod);
      return settings.discreetMode
        ? `${late}d past typical cycle length`
        : `${late} day${late === 1 ? '' : 's'} past expected start`;
    }
    return settings.discreetMode
      ? `${analysis.daysUntilNextPeriod} days until next cycle`
      : `${analysis.daysUntilNextPeriod} day${analysis.daysUntilNextPeriod === 1 ? '' : 's'} until next period`;
  };

  return (
    <div className="relative flex flex-col items-center justify-center w-full max-w-[260px] sm:max-w-[280px] mx-auto">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full h-auto aspect-square overflow-visible select-none"
        aria-label="Cycle progress ring"
      >
        {/* Background track */}
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke="var(--border-soft)"
          strokeWidth={strokeWidth}
          strokeOpacity={0.45}
        />

        {/* Menstrual arc */}
        {menstrualEndAngle > 4 && (
          <path
            d={describeArc(cx, cy, radius, 2, menstrualEndAngle)}
            fill="none"
            stroke="var(--accent-rose)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        )}

        {/* Follicular arc */}
        {settings.showFertilityPredictions && fertileStartAngle > follicularStartAngle + 4 && (
          <path
            d={describeArc(cx, cy, radius, follicularStartAngle, fertileStartAngle - 4)}
            fill="none"
            stroke="var(--accent-sage)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        )}

        {/* Fertile / Ovulation arc */}
        {settings.showFertilityPredictions && fertileEndAngle > fertileStartAngle + 4 && (
          <path
            d={describeArc(cx, cy, radius, fertileStartAngle, fertileEndAngle)}
            fill="none"
            stroke="var(--accent-amber)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        )}

        {/* Non-fertility follicular+ovulation arc if fertility hidden */}
        {!settings.showFertilityPredictions && lutealStartAngle > follicularStartAngle + 4 && (
          <path
            d={describeArc(cx, cy, radius, follicularStartAngle, lutealStartAngle - 4)}
            fill="none"
            stroke="var(--accent-sage)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        )}

        {/* Luteal arc */}
        {lutealEndAngle > lutealStartAngle + 4 && (
          <path
            d={describeArc(cx, cy, radius, lutealStartAngle, lutealEndAngle)}
            fill="none"
            stroke="var(--accent-plum)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        )}

        {/* Current Day Marker */}
        {currentDay && (
          <g>
            <circle
              cx={markerPos.x}
              cy={markerPos.y}
              r={11}
              fill="var(--bg-card)"
              stroke={phaseMeta?.accentColor ?? 'var(--accent-rose)'}
              strokeWidth={4}
            />
          </g>
        )}
      </svg>

      {/* Center Content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 sm:px-10">
        {currentDay ? (
          <>
            <span
              className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-1.5"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: phaseMeta?.accentColor ?? 'var(--text-secondary)',
              }}
            >
              {phaseLabel}
            </span>
            <div className="font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-none">
              Day {currentDay}
            </div>
            <p className="text-xs mt-2 leading-snug max-w-[165px] text-[var(--text-secondary)]">
              {getStatusSubtitle()}
            </p>
          </>
        ) : (
          <>
            <div className="font-display text-2xl font-medium">Welcome</div>
            <p className="text-xs mt-1.5 mb-3 text-[var(--text-secondary)] max-w-[160px]">
              {getStatusSubtitle()}
            </p>
            <button
              type="button"
              onClick={onLogToday}
              className="text-xs font-medium px-3.5 py-1.5 rounded-full text-white shadow-sm cursor-pointer transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              Log First Day
            </button>
          </>
        )}
      </div>
    </div>
  );
};
