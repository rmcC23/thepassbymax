import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { name } = await req.json();
    const apiKey = Deno.env.get('DAILY_API_KEY');

    // Create a room via Daily.co REST API
    const slug = `max-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const dailyRes = await fetch('https://api.daily.co/v1/rooms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        name: slug,
        properties: {
          enable_chat: true,
          enable_screenshare: true,
          start_video_off: false,
          start_audio_off: false,
          exp: Math.floor(Date.now() / 1000) + 60 * 60 * 8 // 8 hour expiry
        }
      })
    });

    if (!dailyRes.ok) {
      const err = await dailyRes.text();
      return Response.json({ error: `Daily.co error: ${err}` }, { status: 500 });
    }

    const room = await dailyRes.json();
    return Response.json({
      daily_room_name: room.name,
      daily_room_url: room.url
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});