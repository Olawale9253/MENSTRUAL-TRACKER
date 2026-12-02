import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { CycleAnalysis, DailyLog, UserSettings } from '../types/cycle';
import {
  formatMonthYear,
  getMonthGrid,
  getWeekdayLabels,
  parseDateKey,
} from '../utils/date';

interface CalendarViewProps {
  todayKey: string;
  logs: Record<string, DailyLog>;
  analysis: CycleAnalysis;
  settings: UserSettings;
  onSelectDate: (dateKey: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  todayKey,
  logs,
  analysis,
  settings,
  onSelectDate,
}) => {
  const initialDate = parseDateKey(todayKey);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  const cells = getMonthGrid(viewYear, viewMonth, settings.weekStartsOn);
  const weekdays = getWeekdayLabels(settings.weekStartsOn);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const t = parseDateKey(todayKey);
    setViewYear(t.getFullYear());
    setViewMonth(t.getMonth());
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            Cycle Calendar
          </p>
          <h1 className="font-display text-3xl font-medium tracking-tight">
            {formatMonthYear(viewYear, viewMonth)}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={goToday}
            className="px-3.5 py-2 rounded-full border text-xs font-semibold hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-soft)',
            }}
          >
            Today
          </button>
          <div
            className="flex items-center rounded-full border p-1"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-soft)',
            }}
          >
            <button
              type="button"
              onClick={goPrevMonth}
              className="p-1.5 rounded-full hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              className="p-1.5 rounded-full hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onSelectDate(todayKey)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white shadow-xs hover:opacity-95 transition-opacity cursor-pointer"
            style={{ backgroundColor: 'var(--accent-rose)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            Log
          </button>
        </div>
      </header>

      {/* Calendar Grid Card */}
      <div
        className="rounded-3xl border p-3 sm:p-6"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-soft)',
        }}
      >
        {/* Weekday Header */}
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 mb-2">
          {weekdays.map((day) => (
            <div
              key={day}
              className="text-center text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider py-1 text-[var(--text-secondary)]"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Day Cells */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {cells.map((cell) => {
            const log = logs[cell.dateKey];
            const isToday = cell.dateKey === todayKey;
            const hasFlow = log && log.flow !== 'none';
            const isSpotting = log?.flow === 'spotting';
            const isPredictedPeriod =
              !hasFlow && analysis.predictedPeriodDates.has(cell.dateKey);
            const isPredictedOvulation =
              !hasFlow &&
              settings.showFertilityPredictions &&
              analysis.predictedOvulationDates.has(cell.dateKey);
            const isPredictedFertile =
              !hasFlow &&
              settings.showFertilityPredictions &&
              analysis.predictedFertileDates.has(cell.dateKey);

            const hasSymptomsOrNotes =
              log &&
              (log.symptoms.length > 0 ||
                log.moods.length > 0 ||
                log.notes.trim().length > 0 ||
                log.bbtCelsius !== undefined);

            let bgColor = 'var(--bg-subtle)';
            let borderStyle = '1px solid transparent';
            if (hasFlow && !isSpotting) {
              bgColor = 'var(--accent-rose-soft)';
              borderStyle = '1px solid var(--accent-rose)';
            } else if (isPredictedPeriod) {
              bgColor = 'transparent';
              borderStyle = '1.5px dashed var(--accent-rose)';
            } else if (isPredictedOvulation || isPredictedFertile) {
              bgColor = 'var(--accent-amber-soft)';
            }

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => onSelectDate(cell.dateKey)}
                className={`relative min-h-[48px] sm:min-h-[72px] p-1 sm:p-2 rounded-xl sm:rounded-2xl flex flex-col items-center justify-between transition-all hover:scale-[1.02] cursor-pointer min-w-0 ${
                  !cell.inCurrentMonth ? 'opacity-40' : ''
                } ${isToday ? 'ring-2 ring-[var(--text-primary)]' : ''}`}
                style={{
                  backgroundColor: bgColor,
                  border: borderStyle,
                }}
              >
                <span
                  className={`text-xs sm:text-sm font-semibold ${
                    isToday ? 'underline underline-offset-2' : ''
                  }`}
                >
                  {cell.dayNumber}
                </span>

                {/* Indicators */}
                <div className="flex items-center gap-1 h-3">
                  {hasFlow && (
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{
                        backgroundColor: isSpotting
                          ? 'var(--accent-amber)'
                          : 'var(--accent-rose)',
                      }}
                      title={`Flow: ${log.flow}`}
                    />
                  )}
                  {isPredictedOvulation && (
                    <span
                      className="w-2 h-2 rounded-full ring-2 ring-[var(--accent-amber)]"
                      style={{ backgroundColor: 'var(--bg-card)' }}
                      title="Estimated Ovulation"
                    />
                  )}
                  {hasSymptomsOrNotes && (
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: 'var(--accent-plum)' }}
                      title="Symptoms or notes logged"
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div
          className="mt-5 pt-4 border-t flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-secondary)]"
          style={{ borderColor: 'var(--border-soft)' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            />
            <span>{settings.discreetMode ? 'Logged Cycle' : 'Logged Period'}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="w-3 h-3 rounded-full border-2 border-dashed"
              style={{ borderColor: 'var(--accent-rose)' }}
            />
            <span>{settings.discreetMode ? 'Predicted Window' : 'Predicted Period'}</span>
          </div>
          {settings.showFertilityPredictions && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: 'var(--accent-amber-soft)' }}
                />
                <span>{settings.discreetMode ? 'Peak Days' : 'Fertile Window'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full ring-2 ring-[var(--accent-amber)]"
                  style={{ backgroundColor: 'var(--bg-card)' }}
                />
                <span>{settings.discreetMode ? 'Peak Day' : 'Est. Ovulation'}</span>
              </div>
            </>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: 'var(--accent-plum)' }}
            />
            <span>Symptoms / Notes</span>
          </div>
        </div>
      </div>
    </div>
  );
};
