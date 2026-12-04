// Supabase Edge Function: Secure AI Gateway for Milo (Google Gemini + Deterministic Fallback)
// API keys and model configuration are strictly server-side environment variables.

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await req.json();
    const completionRate = Number(body?.recentCompletionRate ?? 50);
    const objective = String(body?.objective ?? 'Personal growth').slice(0, 300);

    const geminiKey = Deno.env.get('GEMINI_API_KEY');
    const primaryModel = Deno.env.get('AI_PRIMARY_MODEL') ?? 'gemini-2.5-flash';
    const timeoutMs = Number(Deno.env.get('AI_REQUEST_TIMEOUT_MS') ?? 8000);

    if (geminiKey) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${primaryModel}:generateContent?key=${geminiKey}`;
        const prompt = `You are Milo, a warm, non-punitive red panda personal growth companion. User objective: "${objective}". Recent completion rate: ${completionRate}%. Return strict JSON with keys: recommendationType (one of recovery_plan, habit_stack, encouragement), suggestedAction, reason, evidenceRefs (array), confidence (0..1), requiresConfirmation (true).`;

        const aiResp = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              maxOutputTokens: Number(Deno.env.get('AI_MAX_TOKENS') ?? 400),
            },
          }),
        });
        clearTimeout(timer);

        if (aiResp.ok) {
          const json = await aiResp.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            const parsed = JSON.parse(text);
            if (parsed && parsed.requiresConfirmation === true && parsed.suggestedAction) {
              return new Response(JSON.stringify(parsed), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
              });
            }
          }
        }
      } catch {
        clearTimeout(timer);
        // Fall through to deterministic response
      }
    }

    const fallbackProposal = {
      recommendationType: completionRate < 40 ? 'recovery_plan' : 'encouragement',
      suggestedAction:
        completionRate < 40
          ? 'Scale one habit to a 2-minute minimum viable version today.'
          : 'Keep your current steady pace and celebrate small wins.',
      reason: `Based on your recent ${completionRate}% completion rate.`,
      evidenceRefs: [`recent_completion_rate:${completionRate}%`],
      confidence: 0.82,
      requiresConfirmation: true,
    };

    return new Response(JSON.stringify(fallbackProposal), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request payload' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
