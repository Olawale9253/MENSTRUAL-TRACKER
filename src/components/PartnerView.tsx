import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Baby,
  CalendarHeart,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  HeartHandshake,
  Send,
  Sparkles,
  Sun,
} from 'lucide-react';
import { PartnerFeedback, PartnerSnapshot, PregnancyChanceLevel } from '../types/cycle';
import { MOOD_OPTIONS, PHASE_INFO, SYMPTOM_OPTIONS } from '../utils/constants';
import { computePregnancyChanceForDate } from '../utils/cycleEngine';
import { buildPartnerFeedbackUrl } from '../utils/partnerLink';
import { sendPartnerEvent } from '../utils/partnerRelay';
import {
  addDays,
  diffDays,
  formatLongDate,
  formatMonthYear,
  formatShortDate,
  getMonthGrid,
  getTodayKey,
  getWeekdayLabels,
  parseDateKey,
} from '../utils/date';

interface PartnerViewProps {
  snapshot: PartnerSnapshot;
  isPreview?: boolean;
  onSendFeedback?: (feedback: PartnerFeedback) => void;
  onExit: () => void;
}

function getChanceBadgeStyle(chance: PregnancyChanceLevel) {
  switch (chance) {
    case 'Peak':
      return {
        bg: 'var(--accent-rose-soft)',
        color: 'var(--accent-rose)',
        note: 'Peak fertile window around ovulation',
      };
    case 'High':
      return {
        bg: 'var(--accent-amber-soft)',
        color: 'var(--accent-amber)',
        note: 'High fertility window',
      };
    case 'Medium':
      return {
        bg: 'var(--accent-amber-soft)',
        color: 'var(--accent-amber)',
        note: 'Moderate fertility window',
      };
    default:
      return {
        bg: 'var(--bg-subtle)',
        color: 'var(--text-secondary)',
        note: 'Outside fertile window',
      };
  }
}

const QUICK_CARING_NOTES = [
  'Thinking of you, Angel',
  'Bringing you warm tea & snacks',
  "I've got dinner tonight, rest up",
  'Sending you the biggest hug today',
];

export const PartnerView: React.FC<PartnerViewProps> = ({
  snapshot,
  isPreview = false,
  onSendFeedback,
  onExit,
}) => {
  const todayKey = getTodayKey();
  const initialDate = parseDateKey(todayKey);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [senderName, setSenderName] = useState(snapshot.partnerName || '');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [feedbackSent, setFeedbackSent] = useState<string | null>(null);
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const viewNotifiedRef = useRef(false);

  useEffect(() => {
    if (isPreview || !snapshot.channelId || viewNotifiedRef.current) return;
    viewNotifiedRef.current = true;
    void sendPartnerEvent(snapshot.channelId, {
      id: `view-${Date.now()}`,
      type: 'viewed',
      partnerName: snapshot.partnerName || 'Your Partner',
      message: 'Viewed your cycle',
      viewedAt: new Date().toISOString(),
    });
  }, [isPreview, snapshot.channelId, snapshot.partnerName]);

  const periodSet = useMemo(() => new Set(snapshot.periodDates), [snapshot.periodDates]);

  const { predictedPeriodDates, predictedFertileDates, predictedOvulationDates } =
    useMemo(() => {
      const pDates = new Set<string>();
      const fDates = new Set<string>();
      const oDates = new Set<string>();

      if (snapshot.nextPeriodStart) {
        for (let cycleIdx = 0; cycleIdx < 3; cycleIdx++) {
          const pStart = addDays(
            snapshot.nextPeriodStart,
            cycleIdx * snapshot.avgCycle
          );
          for (let d = 0; d < snapshot.avgPeriod; d++) {
            pDates.add(addDays(pStart, d));
          }
          if (snapshot.fertileStart && snapshot.fertileEnd) {
            const fStart = addDays(snapshot.fertileStart, cycleIdx * snapshot.avgCycle);
            const ov = snapshot.ovulationDate
              ? addDays(snapshot.ovulationDate, cycleIdx * snapshot.avgCycle)
              : null;
            if (ov) oDates.add(ov);
            for (let d = 0; d <= 6; d++) {
              const fd = addDays(fStart, d);
              if (!pDates.has(fd)) fDates.add(fd);
            }
          }
        }
      }

      return {
        predictedPeriodDates: pDates,
        predictedFertileDates: fDates,
        predictedOvulationDates: oDates,
      };
    }, [snapshot]);

  const cells = getMonthGrid(viewYear, viewMonth, 'monday');
  const weekdays = getWeekdayLabels('monday');
  const phaseInfo = snapshot.phase ? PHASE_INFO[snapshot.phase] : null;

  const selectedChance: PregnancyChanceLevel | undefined = snapshot.pregnancyChance
    ? computePregnancyChanceForDate(selectedDate, {
        predictedPeriodDates,
        predictedFertileDates,
        predictedOvulationDates,
        isOnPeriod: periodSet.has(selectedDate),
      })
    : undefined;

  const daysUntilPeriod = snapshot.nextPeriodStart
    ? diffDays(todayKey, snapshot.nextPeriodStart)
    : null;

  const symptomLabels = (snapshot.symptoms ?? []).map(
    (id) => SYMPTOM_OPTIONS.find((s) => s.id === id)?.label ?? id
  );
  const moodLabels = (snapshot.moods ?? []).map(
    (id) => MOOD_OPTIONS.find((m) => m.id === id)?.label ?? id
  );

  const supportTips: string[] = [];
  if (snapshot.symptoms?.includes('cramps') || snapshot.symptoms?.includes('backache')) {
    supportTips.push(
      'She is experiencing physical discomfort today. Bring her a warm heating pad, ginger or chamomile tea, and take dinner or chores off her plate.'
    );
  }
  if (snapshot.symptoms?.includes('fatigue') || (snapshot.energy !== undefined && snapshot.energy <= 2)) {
    supportTips.push(
      'Her energy is low today. Offer a cozy, low-pressure evening together and handle small errands for her.'
    );
  }
  if (snapshot.symptoms?.includes('cravings')) {
    supportTips.push(
      'Surprise her with her favorite comfort snack or dark chocolate.'
    );
  }
  if (snapshot.moods?.includes('anxious') || snapshot.moods?.includes('sensitive') || snapshot.moods?.includes('irritable')) {
    supportTips.push(
      'She may be feeling a little extra sensitive today. Listen with patience, offer a warm hug, and keep things calm.'
    );
  }

  if (snapshot.phase === 'menstrual') {
    supportTips.push(
      `${snapshot.name} is on her period right now. Prioritize her comfort with warmth, gentle affection, and plenty of time to rest.`
    );
  } else if (snapshot.phase === 'follicular') {
    supportTips.push(
      `${snapshot.name}'s energy is rising! It's a great time to plan a fun date, go for a walk together, or cheer on her plans.`
    );
  } else if (snapshot.phase === 'ovulation') {
    supportTips.push(
      `${snapshot.name} is in her peak glow days. Compliment her, plan a lively evening together, and enjoy her upbeat energy.`
    );
  } else if (snapshot.phase === 'luteal') {
    supportTips.push(
      `${snapshot.name} is in her wind-down days before her next period. Be extra gentle, help protect her evening rest, and keep stress low.`
    );
  } else if (supportTips.length === 0) {
    supportTips.push(
      'Send a thoughtful check-in message, bring her a warm drink, and let her know you appreciate her.'
    );
  }

  const todayChanceStyle = snapshot.pregnancyChance
    ? getChanceBadgeStyle(snapshot.pregnancyChance)
    : null;

  const handleSendCaringFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = feedbackMsg.trim();
    if (!trimmed || sendingFeedback) return;

    setSendingFeedback(true);
    const partnerLabel = senderName.trim() || 'Your Partner';
    const feedbackItem: PartnerFeedback = {
      id: `fb-${Date.now()}`,
      type: 'feedback',
      partnerName: partnerLabel,
      message: trimmed,
      viewedAt: new Date().toISOString(),
      read: false,
    };

    onSendFeedback?.(feedbackItem);

    if (isPreview) {
      setFeedbackSent(`Caring note added to ${snapshot.name}'s Care inbox!`);
      setFeedbackMsg('');
      setSendingFeedback(false);
      return;
    }

    const delivered = snapshot.channelId
      ? await sendPartnerEvent(snapshot.channelId, feedbackItem)
      : false;

    if (delivered) {
      setFeedbackSent(`Delivered automatically to ${snapshot.name}!`);
      setFeedbackMsg('');
      setSendingFeedback(false);
      return;
    }

    // Fallback if offline/blocked
    const fbUrl = buildPartnerFeedbackUrl(partnerLabel, trimmed);
    const shareText = `${partnerLabel} viewed your HerFlow cycle and sent a caring note: "${trimmed}"`;
    try {
      await navigator.clipboard.writeText(`${shareText}\n${fbUrl}`);
      setFeedbackSent('Caring note copied! You can paste it in chat for her.');
    } catch {
      setFeedbackSent('Caring note saved!');
    }
    setFeedbackMsg('');
    setSendingFeedback(false);
  };

  return (
    <div
      className="min-h-[100dvh] py-6 px-4 sm:px-8"
      style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}
    >
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Banner */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-rose-soft)',
                color: 'var(--accent-rose)',
              }}
            >
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-rose)]">
                {isPreview ? 'Partner View Preview' : 'HerFlow Partner Companion'}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-medium">
                {snapshot.partnerName
                  ? `Hi ${snapshot.partnerName}, caring for ${snapshot.name}`
                  : `Caring for ${snapshot.name}`}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="self-start sm:self-auto px-4 py-2 rounded-full border text-xs font-semibold hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-soft)',
            }}
          >
            {isPreview ? 'Back to My App' : 'Open My Own Tracker'}
          </button>
        </header>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Cycle Status */}
          <div
            className="rounded-3xl border p-5 space-y-2"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
              <CalendarHeart className="w-4 h-4 text-[var(--accent-rose)]" />
              Cycle Status
            </div>
            <div className="font-display text-2xl font-medium">
              {snapshot.cycleDay ? `Day ${snapshot.cycleDay}` : 'Cycle Shared'}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {phaseInfo ? phaseInfo.label : 'Cycle rhythm overview'}
              {daysUntilPeriod !== null && daysUntilPeriod >= 0
                ? ` · Next period in ~${daysUntilPeriod}d`
                : ''}
            </p>
          </div>

          {/* Pregnancy Chance */}
          {snapshot.pregnancyChance && todayChanceStyle && (
            <div
              className="rounded-3xl border p-5 space-y-2"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                <Baby className="w-4 h-4 text-[var(--accent-amber)]" />
                Pregnancy Chance Today
              </div>
              <div className="flex items-center gap-2.5">
                <span
                  className="font-display text-2xl font-medium"
                  style={{ color: todayChanceStyle.color }}
                >
                  {snapshot.pregnancyChance}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">{todayChanceStyle.note}</p>
            </div>
          )}

          {/* How She's Feeling */}
          <div
            className="rounded-3xl border p-5 space-y-2 sm:col-span-2 lg:col-span-1"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
              <Sparkles className="w-4 h-4 text-[var(--accent-plum)]" />
              How She&apos;s Feeling
            </div>
            {snapshot.energy !== undefined || moodLabels.length > 0 || symptomLabels.length > 0 ? (
              <div className="space-y-2">
                {snapshot.energy !== undefined && (
                  <div className="text-sm font-semibold">
                    Energy: {snapshot.energy} / 5
                  </div>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {moodLabels.map((m) => (
                    <span
                      key={m}
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                      style={{
                        backgroundColor: 'var(--accent-plum-soft)',
                        color: 'var(--accent-plum)',
                      }}
                    >
                      {m}
                    </span>
                  ))}
                  {symptomLabels.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                      style={{
                        backgroundColor: 'var(--accent-rose-soft)',
                        color: 'var(--accent-rose)',
                      }}
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">
                No specific mood or symptoms shared for today.
              </p>
            )}
          </div>
        </div>

        {/* How to Support Her Today */}
        <section
          className="rounded-3xl border p-5 sm:p-6 space-y-3"
          style={{
            backgroundColor: 'var(--accent-rose-soft)',
            borderColor: 'var(--border-soft)',
          }}
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-rose)]">
            <Sun className="w-4 h-4" />
            How You Can Support {snapshot.name} Today
          </div>
          <ul className="space-y-1.5 text-sm text-[var(--text-primary)]">
            {supportTips.map((tip, idx) => (
              <li key={idx} className="leading-relaxed">
                {tip}
              </li>
            ))}
          </ul>
        </section>

        {/* Partner Cycle Calendar */}
        <section
          className="rounded-3xl border p-4 sm:p-6 space-y-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-medium">
                {formatMonthYear(viewYear, viewMonth)}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Tap any day to see cycle status and pregnancy chance
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-full border p-1" style={{ borderColor: 'var(--border-soft)' }}>
              <button
                type="button"
                onClick={() => {
                  if (viewMonth === 0) {
                    setViewYear((y) => y - 1);
                    setViewMonth(11);
                  } else {
                    setViewMonth((m) => m - 1);
                  }
                }}
                className="p-1.5 rounded-full hover:bg-[var(--bg-subtle)] cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (viewMonth === 11) {
                    setViewYear((y) => y + 1);
                    setViewMonth(0);
                  } else {
                    setViewMonth((m) => m + 1);
                  }
                }}
                className="p-1.5 rounded-full hover:bg-[var(--bg-subtle)] cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {weekdays.map((day) => (
              <div
                key={day}
                className="text-center text-[10px] sm:text-[11px] font-semibold uppercase text-[var(--text-secondary)] py-1"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {cells.map((cell) => {
              const isLoggedPeriod = periodSet.has(cell.dateKey);
              const isPredPeriod =
                !isLoggedPeriod && predictedPeriodDates.has(cell.dateKey);
              const isOv =
                !isLoggedPeriod && predictedOvulationDates.has(cell.dateKey);
              const isFertile =
                !isLoggedPeriod && predictedFertileDates.has(cell.dateKey);
              const isSelected = cell.dateKey === selectedDate;
              const isToday = cell.dateKey === todayKey;

              let bg = 'var(--bg-subtle)';
              let border = '1px solid transparent';
              if (isLoggedPeriod) {
                bg = 'var(--accent-rose-soft)';
                border = '1px solid var(--accent-rose)';
              } else if (isPredPeriod) {
                bg = 'transparent';
                border = '1.5px dashed var(--accent-rose)';
              } else if (isOv || isFertile) {
                bg = 'var(--accent-amber-soft)';
              }

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateKey)}
                  className={`min-h-[44px] sm:min-h-[58px] p-1 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                    !cell.inCurrentMonth ? 'opacity-35' : ''
                  } ${isSelected ? 'ring-2 ring-[var(--text-primary)]' : ''}`}
                  style={{ backgroundColor: bg, border }}
                >
                  <span
                    className={`text-xs sm:text-sm font-semibold ${
                      isToday ? 'underline underline-offset-2' : ''
                    }`}
                  >
                    {cell.dayNumber}
                  </span>
                  <div className="h-2 flex items-center gap-1">
                    {isLoggedPeriod && (
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: 'var(--accent-rose)' }}
                      />
                    )}
                    {isOv && (
                      <span
                        className="w-2 h-2 rounded-full ring-2 ring-[var(--accent-amber)]"
                        style={{ backgroundColor: 'var(--bg-card)' }}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Day Details */}
          <div
            className="p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <div>
              <div className="text-xs font-semibold text-[var(--text-secondary)]">
                {formatLongDate(selectedDate)}
              </div>
              <div className="text-sm font-medium mt-0.5">
                {periodSet.has(selectedDate)
                  ? 'Logged Period Day'
                  : predictedPeriodDates.has(selectedDate)
                    ? 'Predicted Period Day'
                    : predictedOvulationDates.has(selectedDate)
                      ? 'Estimated Ovulation Day'
                      : predictedFertileDates.has(selectedDate)
                        ? 'Estimated Fertile Window'
                        : 'Regular Cycle Day'}
              </div>
            </div>
            {selectedChance && (
              <div className="text-xs font-semibold px-3 py-1.5 rounded-full self-start sm:self-auto" style={{ backgroundColor: 'var(--bg-card)' }}>
                Pregnancy Chance: <span style={{ color: getChanceBadgeStyle(selectedChance).color }}>{selectedChance}</span>
              </div>
            )}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[var(--text-secondary)] pt-1">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: 'var(--accent-rose)' }} />
              Period
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-dashed" style={{ borderColor: 'var(--accent-rose)' }} />
              Predicted Period
            </div>
            {snapshot.fertileStart && (
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: 'var(--accent-amber-soft)' }} />
                Fertile Window
              </div>
            )}
          </div>
        </section>

        {/* Send Caring Feedback */}
        <section
          className="rounded-3xl border p-5 sm:p-6 space-y-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
        >
          <div className="flex items-center gap-2.5">
            <Heart className="w-4 h-4 text-[var(--accent-rose)]" />
            <div>
              <h2 className="font-display text-lg font-medium">
                Send Caring Feedback to {snapshot.name}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Let her know you checked in on her cycle and send a sweet note back.
              </p>
            </div>
          </div>

          {feedbackSent && (
            <div
              className="px-4 py-3 rounded-2xl border text-xs sm:text-sm font-medium flex items-center gap-2"
              style={{
                backgroundColor: 'var(--accent-sage-soft)',
                borderColor: 'var(--accent-sage)',
              }}
            >
              <Check className="w-4 h-4 shrink-0 text-[var(--accent-sage)]" />
              {feedbackSent}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {QUICK_CARING_NOTES.map((note) => (
              <button
                key={note}
                type="button"
                onClick={() => setFeedbackMsg(note)}
                className="px-3 py-1.5 rounded-full border text-xs font-medium hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                style={{
                  backgroundColor:
                    feedbackMsg === note ? 'var(--accent-rose-soft)' : 'var(--bg-subtle)',
                  borderColor:
                    feedbackMsg === note ? 'var(--accent-rose)' : 'var(--border-soft)',
                }}
              >
                {note}
              </button>
            ))}
          </div>

          <form onSubmit={handleSendCaringFeedback} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Your name"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-rose)]"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-soft)',
                }}
              />
              <input
                type="text"
                placeholder={`Write something sweet for ${snapshot.name}...`}
                value={feedbackMsg}
                onChange={(e) => setFeedbackMsg(e.target.value)}
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-rose)]"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-soft)',
                }}
              />
            </div>
            <button
              type="submit"
              disabled={!feedbackMsg.trim() || sendingFeedback}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold text-white shadow-xs hover:opacity-95 disabled:opacity-50 transition-opacity cursor-pointer"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              <Send className="w-3.5 h-3.5" />
              {sendingFeedback ? 'Delivering...' : 'Send Caring Feedback'}
            </button>
          </form>
        </section>

        <footer className="text-center text-xs text-[var(--text-secondary)] pb-6">
          Shared from {snapshot.name}&apos;s HerFlow Cycle Sanctuary ({formatShortDate(snapshot.updatedAt.slice(0, 10))})
        </footer>
      </div>
    </div>
  );
};
