import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const REGISTRY_URL = 'https://woblhnyiwpsieakcdvvd.supabase.co/functions/v1/redeem-registry';
const SITE = 'midazbuy.com';
const ALLOWED_STATUSES = ['pending', 'approved', 'already_used', 'invalid', 'rejected'];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();

    if (!roleData) {
      return new Response(JSON.stringify({ error: 'Admin access required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json().catch(() => ({}));
    const id = body?.id ? String(body.id) : null;
    const status = String(body?.status ?? '');
    const notes = body?.notes ? String(body.notes).slice(0, 500) : 'marked by admin';
    let redeemCode = body?.redeem_code ? String(body.redeem_code).trim() : '';

    if (!ALLOWED_STATUSES.includes(status)) {
      return new Response(JSON.stringify({ error: 'invalid_status' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!redeemCode && id) {
      const { data: row } = await supabase
        .from('redeem_codes')
        .select('redeem_code')
        .eq('id', id)
        .maybeSingle();
      redeemCode = row?.redeem_code ?? '';
    }

    if (!redeemCode) {
      return new Response(JSON.stringify({ error: 'invalid_redeem_code' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const sharedSecret = Deno.env.get('REDEEM_REGISTRY_SHARED_SECRET');
    if (!sharedSecret) {
      return new Response(JSON.stringify({ error: 'registry_not_configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const registryResponse = await fetch(REGISTRY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-site-key': sharedSecret, 'x-site-id': SITE },
      body: JSON.stringify({
        action: 'update_status',
        redeem_code: redeemCode,
        status,
        site: SITE,
        notes,
      }),
    });

    const registryText = await registryResponse.text();
    if (!registryResponse.ok) {
      console.error(`Registry update_status failed [${registryResponse.status}]: ${registryText}`);
      return new Response(
        JSON.stringify({ error: 'registry_error', status: registryResponse.status, details: registryText }),
        { status: registryResponse.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Update the local display copy as well
    const localUpdate = {
      status,
      reviewed_at: new Date().toISOString(),
      reviewed_by: user.id,
      updated_at: new Date().toISOString(),
    };
    if (id) {
      await supabase.from('redeem_codes').update(localUpdate).eq('id', id);
    } else {
      await supabase.from('redeem_codes').update(localUpdate).ilike('redeem_code', redeemCode);
    }

    return new Response(JSON.stringify({ success: true, status }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('redeem-set-status error:', error);
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
