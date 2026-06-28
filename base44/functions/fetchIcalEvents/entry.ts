import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Minimal iCal parser — handles VEVENT blocks
function parseIcal(text) {
  const events = [];
  const eventBlocks = text.split('BEGIN:VEVENT').slice(1);

  for (const block of eventBlocks) {
    const end = block.indexOf('END:VEVENT');
    const body = block.substring(0, end);

    const get = (key) => {
      // Handle folded lines (lines starting with whitespace continue previous line)
      const unfolded = body.replace(/\r?\n[ \t]/g, '');
      const lines = unfolded.split(/\r?\n/);
      for (const line of lines) {
        // Match key or key;PARAMS
        if (line.startsWith(key + ':') || line.startsWith(key + ';')) {
          const idx = line.indexOf(':');
          return line.substring(idx + 1).trim();
        }
      }
      return '';
    };

    const parseDate = (raw) => {
      if (!raw) return null;
      // All-day: YYYYMMDD
      if (/^\d{8}$/.test(raw)) {
        return `${raw.slice(0,4)}-${raw.slice(4,6)}-${raw.slice(6,8)}`;
      }
      // DateTime: YYYYMMDDTHHmmssZ
      const m = raw.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/);
      if (m) {
        return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${raw.endsWith('Z') ? 'Z' : ''}`;
      }
      return raw;
    };

    const dtstart = get('DTSTART');
    const dtend = get('DTEND');
    const summary = get('SUMMARY').replace(/\\,/g, ',').replace(/\\n/g, ' ').replace(/\\/g, '');
    const description = get('DESCRIPTION').replace(/\\,/g, ',').replace(/\\n/g, '\n').replace(/\\/g, '');
    const location = get('LOCATION').replace(/\\,/g, ',').replace(/\\/g, '');
    const uid = get('UID');

    if (summary && dtstart) {
      events.push({
        uid,
        title: summary,
        description,
        location,
        start: parseDate(dtstart),
        end: parseDate(dtend),
        allDay: /^\d{8}$/.test(dtstart),
      });
    }
  }

  return events;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { ical_url } = await req.json();
    if (!ical_url) return Response.json({ error: 'ical_url is required' }, { status: 400 });

    const res = await fetch(ical_url, {
      headers: { 'User-Agent': 'ThePass/1.0 iCal Fetcher' }
    });

    if (!res.ok) {
      return Response.json({ error: `Failed to fetch iCal feed: ${res.status} ${res.statusText}` }, { status: 502 });
    }

    const text = await res.text();
    const events = parseIcal(text);

    return Response.json({ events, count: events.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});