import { PartnerFeedback } from '../types/cycle';

const RELAY_BASE = 'https://ntfy.sh';

function parseNtfyLines(text: string): PartnerFeedback[] {
  const lines = text.split('\n').filter((l) => l.trim().length > 0);
  const results: PartnerFeedback[] = [];

  for (const line of lines) {
    try {
      const envelope = JSON.parse(line) as {
        event?: string;
        message?: string;
        time?: number;
      };
      if (envelope.event !== 'message' || !envelope.message) continue;
      const parsed = JSON.parse(envelope.message) as Partial<PartnerFeedback>;
      if (!parsed.id || !parsed.type) continue;
      results.push({
        id: parsed.id,
        type: parsed.type,
        partnerName: parsed.partnerName || 'Your Partner',
        message: parsed.message || '',
        viewedAt:
          parsed.viewedAt ||
          new Date((envelope.time ?? Date.now() / 1000) * 1000).toISOString(),
        read: false,
      });
    } catch {
      // Ignore malformed lines
    }
  }

  return results.reverse();
}

export async function sendPartnerEvent(
  channelId: string,
  payload: {
    id: string;
    type: 'viewed' | 'feedback';
    partnerName: string;
    message: string;
    viewedAt: string;
  }
): Promise<boolean> {
  if (!channelId) return false;
  const body = JSON.stringify(payload);

  // Try same-origin Vercel API first (avoids iOS Safari third-party blocking)
  try {
    const apiRes = await fetch(
      `/api/partner?channel=${encodeURIComponent(channelId)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body,
      }
    );
    if (apiRes.ok) return true;
  } catch {
    // Fall through to direct relay
  }

  try {
    const res = await fetch(`${RELAY_BASE}/${encodeURIComponent(channelId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body,
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchPartnerEvents(
  channelId: string
): Promise<PartnerFeedback[]> {
  if (!channelId) return [];

  // Try same-origin Vercel API first
  try {
    const apiRes = await fetch(
      `/api/partner?channel=${encodeURIComponent(channelId)}`,
      { cache: 'no-store' }
    );
    if (apiRes.ok) {
      const data = (await apiRes.json()) as { raw?: string };
      if (typeof data.raw === 'string') {
        return parseNtfyLines(data.raw);
      }
    }
  } catch {
    // Fall through to direct relay
  }

  try {
    const res = await fetch(
      `${RELAY_BASE}/${encodeURIComponent(channelId)}/json?poll=1&since=72h`,
      { cache: 'no-store' }
    );
    if (!res.ok) return [];
    const text = await res.text();
    return parseNtfyLines(text);
  } catch {
    return [];
  }
}
