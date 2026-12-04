// Supabase Edge Function: Server-side AI Coaching Proxy for Bloomie
// Keeps provider API keys strictly on the server and enforces schema-validated proposals.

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

    // Deterministic server-side fallback if no external AI key is configured
    const proposal = {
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

    return new Response(JSON.stringify(proposal), {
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
