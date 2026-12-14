import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const REGISTRY_URL = 'https://woblhnyiwpsieakcdvvd.supabase.co/functions/v1/redeem-registry';
const SITE = 'midazbuy.com';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const redeemCode = String(body?.redeem_code ?? '').trim().slice(0, 24);
    const username = String(body?.username ?? 'Guest').slice(0, 200);
    const playerId = String(body?.player_id ?? `Coupon: ${username}`).slice(0, 200);

    if (!redeemCode) {
      return new Response(JSON.stringify({ success: false, error: 'invalid_redeem_code' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const sharedSecret = Deno.env.get('REDEEM_REGISTRY_SHARED_SECRET');
    if (!sharedSecret) {
      console.error('REDEEM_REGISTRY_SHARED_SECRET is not configured');
      return new Response(JSON.stringify({ success: false, error: 'registry_not_configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let result: {
      ok?: boolean;
      success?: boolean;
      duplicate?: boolean;
      status?: string;
      source_site?: string;
      valid_format?: boolean;
    } | null = null;
    try {
      const registryResponse = await fetch(REGISTRY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-site-key': sharedSecret, 'x-site-id': SITE },
        body: JSON.stringify({ action: 'submit', redeem_code: redeemCode, username, player_id: playerId, site: SITE }),
        signal: AbortSignal.timeout(5000),
      });
      const registryText = await registryResponse.text();
      if (registryResponse.ok) result = JSON.parse(registryText);
      else console.error(`Registry submit failed [${registryResponse.status}]: ${registryText}`);
    } catch (e) {
      console.error('Registry unreachable, using local duplicate check:', (e as Error).message);
    }

    // Fallback: the registry is down, so use this site's own duplicate/spam check.
    if (!result) {
      const local = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
      const { data, error } = await local.rpc('submit_redeem_code', {
        p_player_id: playerId, p_redeem_code: redeemCode, p_username: username,
      });
      if (error) throw error;
      const r = data as { success: boolean; duplicate: boolean; status: string };
      return new Response(JSON.stringify({
        success: r.success, duplicate: r.duplicate, status: r.status, source_site: SITE,
        notify_admins: r.success && !r.duplicate && r.status === 'pending',
      }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const status = result.status ?? 'pending';
    const duplicate = result.duplicate === true;

    // Keep a display-only local copy so this site's admin panel shows the code.
    // The central registry stays the single source of truth.
    try {
      const supabase = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      );

      const { data: existing } = await supabase
        .from('redeem_codes')
        .select('id')
        .ilike('redeem_code', redeemCode)
        .maybeSingle();

      if (existing?.id) {
        await supabase
          .from('redeem_codes')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('id', existing.id);
      } else {
        await supabase.from('redeem_codes').insert({
          redeem_code: redeemCode,
          player_id: playerId,
          username,
          status,
          notes: result.source_site && result.source_site !== SITE ? `from ${result.source_site}` : null,
        });
      }
    } catch (mirrorError) {
      console.error('Local mirror failed (non-fatal):', mirrorError);
    }

    return new Response(
      JSON.stringify({
        success: result.success ?? !duplicate,
        duplicate,
        status,
        source_site: result.source_site ?? null,
        // Notify only when this code was first registered by THIS site.
        // If the registry says it came from another site, that site already notified.
        notify_admins:
          !duplicate &&
          status === 'pending' &&
          (!result.source_site || result.source_site === SITE),
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    console.error('redeem-submit error:', error);
    return new Response(JSON.stringify({ success: false, error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
