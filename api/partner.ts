import type { IncomingMessage, ServerResponse } from 'node:http';

const RELAY_BASE = 'https://ntfy.sh';

interface VercelRequest extends IncomingMessage {
  query?: Record<string, string | string[]>;
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const rawChannel = req.query?.channel;
  const channel = Array.isArray(rawChannel) ? rawChannel[0] : rawChannel;

  if (!channel || !/^[a-zA-Z0-9_-]{4,64}$/.test(channel)) {
    res.status(400).json({ error: 'Invalid channel' });
    return;
  }

  try {
    if (req.method === 'POST') {
      const payload =
        typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {});
      const upstream = await fetch(
        `${RELAY_BASE}/${encodeURIComponent(channel)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain' },
          body: payload,
        }
      );
      res.status(upstream.ok ? 200 : 502).json({ ok: upstream.ok });
      return;
    }

    if (req.method === 'GET') {
      const upstream = await fetch(
        `${RELAY_BASE}/${encodeURIComponent(channel)}/json?poll=1&since=72h`,
        { cache: 'no-store' }
      );
      if (!upstream.ok) {
        res.status(502).json({ items: [] });
        return;
      }
      const text = await upstream.text();
      res.status(200).json({ raw: text });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch {
    res.status(502).json({ error: 'Relay unavailable' });
  }
}
