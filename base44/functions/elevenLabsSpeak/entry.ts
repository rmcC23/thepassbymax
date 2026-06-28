/**
 * elevenLabsSpeak
 * Streams ElevenLabs TTS audio for a given text + voice/emotion config.
 * Returns audio/mpeg stream directly for low-latency playback.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Max's voice ID on ElevenLabs — "Adam" is warm, confident, energetic
// Users can override via voiceModelId param
const DEFAULT_VOICE_ID = "pNInz6obpgDQGcFmaJgB"; // Adam

// Emotion → voice_settings mapping
const EMOTION_SETTINGS = {
  friendly:      { stability: 0.45, similarity_boost: 0.80, style: 0.35, use_speaker_boost: true },
  professional:  { stability: 0.65, similarity_boost: 0.85, style: 0.15, use_speaker_boost: true },
  excited:       { stability: 0.30, similarity_boost: 0.75, style: 0.65, use_speaker_boost: true },
  urgent:        { stability: 0.55, similarity_boost: 0.90, style: 0.50, use_speaker_boost: true },
  celebratory:   { stability: 0.25, similarity_boost: 0.75, style: 0.80, use_speaker_boost: true },
  empathetic:    { stability: 0.60, similarity_boost: 0.80, style: 0.25, use_speaker_boost: true },
  default:       { stability: 0.50, similarity_boost: 0.82, style: 0.30, use_speaker_boost: true },
};

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { text, emotion = "friendly", voiceId } = await req.json();

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return Response.json({ error: 'text is required' }, { status: 400 });
    }

    const apiKey = Deno.env.get("ELEVENLABS_API_KEY");
    if (!apiKey) {
      return Response.json({ error: 'ElevenLabs API key not configured' }, { status: 500 });
    }

    const selectedVoiceId = voiceId || DEFAULT_VOICE_ID;
    const voiceSettings = EMOTION_SETTINGS[emotion] || EMOTION_SETTINGS.default;

    // Call ElevenLabs streaming TTS
    const elResponse = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${selectedVoiceId}/stream`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          'Accept': 'audio/mpeg',
        },
        body: JSON.stringify({
          text: text.trim(),
          model_id: "eleven_turbo_v2_5", // lowest latency model
          voice_settings: voiceSettings,
          optimize_streaming_latency: 3, // max latency optimization
        }),
      }
    );

    if (!elResponse.ok) {
      const errText = await elResponse.text();
      console.error('ElevenLabs error:', elResponse.status, errText);
      return Response.json({ error: 'ElevenLabs API error', details: errText }, { status: 502 });
    }

    // Stream the audio directly back to the client
    return new Response(elResponse.body, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Transfer-Encoding': 'chunked',
        'Cache-Control': 'no-cache',
      },
    });

  } catch (error) {
    console.error('elevenLabsSpeak error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});