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

    // Easypaisa may run on a separate XPay account. Use its own credentials when
    // they are configured, otherwise fall back to the shared XPay credentials.
    const easypaisaPublishable = Deno.env.get('EASYPAISA_XPAY_PUBLISHABLE_KEY');
    const easypaisaAccountId = Deno.env.get('EASYPAISA_XPAY_ACCOUNT_ID');
    const easypaisaHmac = Deno.env.get('EASYPAISA_XPAY_API_SIGNATURE_SECRET');
    const useEasypaisaCreds =
      method === 'easypaisa' && !!easypaisaPublishable && !!easypaisaAccountId && !!easypaisaHmac;

    // XPay's browser element currently requires this gateway configuration.
    const publishableKey = useEasypaisaCreds
      ? easypaisaPublishable
      : (Deno.env.get('XPAY_PUBLISHABLE_KEY') || Deno.env.get('XPAY_PUBLIC_KEY'));
    const accountId = useEasypaisaCreds ? easypaisaAccountId : Deno.env.get('XPAY_ACCOUNT_ID');
    const hmacSecret = useEasypaisaCreds ? easypaisaHmac : Deno.env.get('XPAY_API_SIGNATURE_SECRET');

    if (!publishableKey || !accountId || !hmacSecret) {
      console.error('Missing XPay configuration', {
        method,
        publishableKey: !!publishableKey,
        accountId: !!accountId,
        hmacSecret: !!hmacSecret,
      });
      return new Response(
        JSON.stringify({ success: false, error: 'Payment service not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('[XPay Config] Returning config for frontend', { method, dedicatedEasypaisa: useEasypaisaCreds });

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
