import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Which gateway config the browser element needs: "card" (default) or "easypaisa".
    let method = 'card';
    try {
      if (req.method === 'POST') {
        const body = await req.json();
        if (body?.method === 'easypaisa') method = 'easypaisa';
      } else {
        const url = new URL(req.url);
        if (url.searchParams.get('method') === 'easypaisa') method = 'easypaisa';
      }
    } catch (_e) {
      // no body -> card defaults
    }

    // Card and Easypaisa are separate XPay accounts. Easypaisa must never fall
    // back to the card account because wallet access is enabled per account.
    const easypaisaPublishable = Deno.env.get('EASYPAISA_XPAY_PUBLISHABLE_KEY');
    const easypaisaAccountId = Deno.env.get('EASYPAISA_XPAY_ACCOUNT_ID');
    const easypaisaHmac = Deno.env.get('EASYPAISA_XPAY_API_SIGNATURE_SECRET');
    const publishableKey = method === 'easypaisa'
      ? easypaisaPublishable
      : (Deno.env.get('XPAY_PUBLISHABLE_KEY') || Deno.env.get('XPAY_PUBLIC_KEY'));
    const accountId = method === 'easypaisa' ? easypaisaAccountId : Deno.env.get('XPAY_ACCOUNT_ID');
    const hmacSecret = method === 'easypaisa' ? easypaisaHmac : Deno.env.get('XPAY_API_SIGNATURE_SECRET');

    if (!publishableKey || !accountId || !hmacSecret) {
      console.error('Missing XPay configuration', {
        method,
        publishableKey: !!publishableKey,
        accountId: !!accountId,
        hmacSecret: !!hmacSecret,
      });
      return new Response(
        JSON.stringify({
          success: false,
          error: method === 'easypaisa'
            ? 'Easypaisa payment account is not configured'
            : 'Card payment account is not configured',
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('[XPay Config] Returning dedicated config for frontend', { method });

    return new Response(
      JSON.stringify({
        success: true,
        method,
        publishableKey,
        accountId,
        hmacSecret,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('XPay config error:', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
