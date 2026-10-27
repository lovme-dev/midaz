import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { createHmac } from "https://deno.land/std@0.177.0/node/crypto.ts";
import { generateDummyEmail, generateDummyPhone } from "../_shared/orderIdentity.ts";
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';


interface PaymentRequest {
  amount: number;
  currency: string;
  originalAmount?: number;      // User's original amount in their currency
  originalCurrency?: string;    // User's original currency (USD, RUB, EUR etc.)
  orderId: string;
  customerEmail: string;
  customerName?: string;
  customerPhone?: string;
  productName: string;
  productType: string;
  productAmount?: string;       // Base+bonus amount format (e.g., "10+5")
  productCode?: string;         // Shop pack code (Elite Pass / Prime etc.)
  playerId?: string;
  packageId?: string;
  paymentMethodType?: "card" | "easypaisa" | "jazzcash";
  successUrl: string;
  cancelUrl: string;
}

const bytesToHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

const sha256 = async (value: string): Promise<string> => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return bytesToHex(new Uint8Array(digest));
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body: PaymentRequest = await req.json();
    if (body.paymentMethodType && !['card', 'easypaisa', 'jazzcash'].includes(body.paymentMethodType)) {
      return new Response(JSON.stringify({ success: false, error: 'Unsupported payment method' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Which XPay gateway this charge runs through.
    const isEasypaisa = body.paymentMethodType === "easypaisa" || body.paymentMethodType === "jazzcash";
    const walletName = body.paymentMethodType === "jazzcash" ? "JazzCash" : "Easypaisa";
    if (isEasypaisa && (body.productType !== 'pubg_uc' ||
      !['3350uc', '6720uc', '10904uc', '14668uc'].includes(body.packageId || '') ||
      body.currency?.toUpperCase() !== 'PKR' || !Number.isFinite(body.amount) || body.amount <= 0 || body.amount > 15390)) {
      return new Response(JSON.stringify({ success: false, error: `${walletName} is available only for the first four PUBG UC packages (PKR 3420–15390).` }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // The two payment methods belong to separate XPay accounts. Never fall back
    // from Easypaisa to the card account, because that account is not wallet-enabled.
    const XPAY_SECRET_KEY = Deno.env.get(
      isEasypaisa ? "EASYPAISA_XPAY_SECRET_KEY" : "XPAY_SECRET_KEY",
    );
    const XPAY_ACCOUNT_ID = Deno.env.get(
      isEasypaisa ? "EASYPAISA_XPAY_ACCOUNT_ID" : "XPAY_ACCOUNT_ID",
    );
    const XPAY_API_SIGNATURE_SECRET = Deno.env.get(
      isEasypaisa ? "EASYPAISA_XPAY_API_SIGNATURE_SECRET" : "XPAY_API_SIGNATURE_SECRET",
    );
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return new Response(JSON.stringify({ success: false, error: 'Payment service unavailable' }), {
        status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Server-side kill switch
    try {
      if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
        const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
        const { data: pm } = await admin
          .from("payment_method_settings")
          .select("enabled")
          .in("method_key", isEasypaisa ? [body.paymentMethodType || "easypaisa"] : ["xpay", "stripe_card"])
          .eq("enabled", true)
          .limit(1);
        if (!pm || pm.length === 0) {
          return new Response(
            JSON.stringify({
              success: false,
              error: isEasypaisa
                ? `${walletName} payments are currently disabled by the admin.`
                : "Card payments are currently disabled by the admin.",
            }),
            { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
      }
    } catch (_e) {}

    if (!XPAY_SECRET_KEY || !XPAY_ACCOUNT_ID || !XPAY_API_SIGNATURE_SECRET) {
      console.error("Missing XPay configuration", { method: isEasypaisa ? "easypaisa" : "card" });
      return new Response(JSON.stringify({
        success: false,
        error: isEasypaisa
          ? "Easypaisa payment account is not configured"
          : "Card payment account is not configured",
      }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Payment request received:", {
      orderId: body.orderId,
      amount: body.amount,
      currency: body.currency,
      productName: body.productName,
    });

    // Validate required fields
    if (!body.amount || !body.currency || !body.orderId || !body.customerEmail) {
      return new Response(JSON.stringify({ success: false, error: "Missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Anti card-testing: block repeated declined attempts from the same email
    // or player ID within a short window (bots cycling stolen cards).
    {
      const guard = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
      const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const email = String(body.customerEmail).trim().toLowerCase();
      let rawPid: any = (body as any).playerId;
      if (typeof rawPid === "string" && rawPid.trim().startsWith("{")) { try { rawPid = JSON.parse(rawPid); } catch (_) {} }
      const pid = String(rawPid?.id ?? rawPid ?? "").trim();
      const filters = [`customer_email.eq.${email}`];
      if (/^\d{5,15}$/.test(pid)) filters.push(`player_id->>id.eq.${pid}`);
      const { count } = await guard
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("status", "failed")
        .gte("created_at", since)
        .or(filters.join(","));
      if ((count ?? 0) >= 3) {
        console.warn("Blocked repeated failed attempts", { email, pid, count });
        return new Response(JSON.stringify({
          success: false,
          error: "Too many failed payment attempts. Please try again after 1 hour or use another payment method.",
        }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    }

    // XPay API base URL (LIVE production)
    const XPAY_API_BASE = "https://xstak-pay.xstak.com";

    // Gateway identity is intentionally anonymised: XPay never receives the
    // customer's real phone/email. A fresh random (but valid-looking) pair is
    // generated per order. The REAL email/name is stored in our own DB only.
    const gatewayPhone = generateDummyPhone();
    const gatewayEmail = generateDummyEmail();


    // XPay/Meezan Bank ONLY supports PKR for card processing
    // Convert all currencies to PKR before sending to XPay
    
    // Fallback exchange rates (50+ currencies) - used if API fails
    const fallbackRates: Record<string, number> = {
      PKR: 1,
      // Major currencies
      USD: 280.50, EUR: 305.00, GBP: 355.00, JPY: 1.85, CHF: 315.00,
      // Middle East
      AED: 76.40, SAR: 74.80, KWD: 912.00, QAR: 77.00, OMR: 729.00, BHD: 744.00, JOD: 396.00,
      // South Asia
      INR: 3.35, BDT: 2.55, NPR: 2.10, LKR: 0.87, AFN: 4.05, MVR: 18.20,
      // Southeast Asia
      IDR: 0.018, MYR: 63.00, PHP: 4.90, THB: 8.20, VND: 0.011, SGD: 208.00, MMK: 0.13, KHR: 0.069, LAK: 0.013,
      // East Asia
      CNY: 38.50, HKD: 36.00, TWD: 8.70, KRW: 0.21,
      // Central Asia
      KZT: 0.56, UZS: 0.022, KGS: 3.22, TJS: 25.80,
      // Europe
      RUB: 3.05, TRY: 8.20, PLN: 69.00, CZK: 12.00, HUF: 0.75, RON: 61.00, BGN: 156.00, UAH: 6.80, GEL: 103.00,
      // Africa
      EGP: 5.70, NGN: 0.18, KES: 2.18, ZAR: 15.30, GHS: 17.50, TZS: 0.11, UGX: 0.076, MAD: 28.00, DZD: 2.08, TND: 90.00,
      // Americas
      BRL: 47.50, MXN: 14.00, CAD: 197.00, AUD: 178.00, NZD: 163.00, CLP: 0.29, COP: 0.068, ARS: 0.27, PEN: 75.00, VES: 7.60,
      // Caribbean
      JMD: 1.80, TTD: 41.50, BBD: 140.00, BSD: 280.50, DOP: 4.70, HTG: 2.13,
      // Others
      ILS: 78.00, NOK: 25.50, SEK: 26.00, DKK: 41.00, ISK: 2.05, XOF: 0.47, XAF: 0.47,
    };

    const currency = body.currency.toUpperCase();
    let rate = fallbackRates[currency] || 280.50; // Default to USD rate

    // Try to get live exchange rates from free API (Frankfurter)
    try {
      if (currency !== 'PKR') {
        console.log(`Fetching live exchange rate for ${currency} to PKR...`);
        const liveRateResponse = await fetch(
          `https://api.frankfurter.dev/v1/latest?base=${currency}&symbols=PKR`
        );
        
        if (liveRateResponse.ok) {
          const liveRateData = await liveRateResponse.json();
          if (liveRateData.rates?.PKR) {
            rate = liveRateData.rates.PKR;
            console.log(`Live rate fetched: 1 ${currency} = ${rate} PKR`);
          }
        } else {
          console.log(`Live rate API failed, using fallback rate: ${rate}`);
        }
      }
    } catch (apiError) {
      console.log(`Exchange rate API error, using fallback rate: ${rate}`, apiError);
    }

    const amountInPKR = Math.round(body.amount * rate);

    console.log(`Currency conversion: ${body.amount} ${currency} -> ${amountInPKR} PKR (rate: ${rate})`);

    // A one-time return proof lets the success page safely finish guest orders
    // when a 3DS redirect unloads the original SDK callback. Only its hash is stored.
    const paymentReturnToken = bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
    const paymentReturnTokenHash = await sha256(paymentReturnToken);
    const successUrl = new URL(body.successUrl);
    successUrl.searchParams.set("paymentReturnToken", paymentReturnToken);

    // Create payment intent payload - XPay only accepts PKR
    const paymentPayload = {
      amount: amountInPKR,
      currency: "PKR", // Always PKR for XPay/Meezan Bank
      customer: {
        email: gatewayEmail,
        name: body.customerName || "Customer",
        phone: gatewayPhone,
      },
      metadata: {
        product_name: body.productName,
        product_type: body.productType,
        player_id: body.playerId || "",
        package_id: body.packageId || "",
        internal_order_id: body.orderId,
        original_currency: currency,
        original_amount: body.amount,
      },
      success_url: successUrl.toString(),
      // XPay expects a single string here: "card", "bank" (wallets like Easypaisa) or "token"
      payment_method_types: isEasypaisa ? "bank" : "card",
    };

    // Create HMAC signature
    const payloadString = JSON.stringify(paymentPayload);
    const hmac = createHmac("sha256", XPAY_API_SIGNATURE_SECRET);
    hmac.update(payloadString);
    const signature = hmac.digest("hex");

    console.log("Creating XPay payment intent...");

    // Call XPay API to create payment intent
    const xpayResponse = await fetch(`${XPAY_API_BASE}/public/v1/payment/intent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": XPAY_SECRET_KEY,
        "x-account-id": XPAY_ACCOUNT_ID,
        "x-signature": signature,
      },
      body: payloadString,
    });

    const xpayData = await xpayResponse.json();
    console.log("XPay response:", { status: xpayResponse.status, data: xpayData });

    if (!xpayResponse.ok) {
      console.error("XPay API error:", xpayData);
      return new Response(
        JSON.stringify({
          success: false,
          error: xpayData.message || "Failed to create payment intent",
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Initialize Supabase client to store order
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Get user from auth header if available
    const authHeader = req.headers.get("Authorization");
    let userId = null;

    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.replace("Bearer ", "");
      const { data: userData } = await supabase.auth.getUser(token);
      userId = userData?.user?.id;
    }

    // Create order in database - store ORIGINAL user currency for Admin Panel display
    // Use originalAmount/originalCurrency if provided, otherwise fallback to request values
    const userOriginalAmount = body.originalAmount || body.amount;
    const userOriginalCurrency = body.originalCurrency || currency;

    // `orders.package_id` is a uuid FK; catalogue ids like "3350uc" are not uuids.
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const packageIdForDb = body.packageId && uuidPattern.test(body.packageId) ? body.packageId : null;

    const { data: orderData, error: orderError } = await supabase
      .from("orders")
      .insert({
        user_id: userId || "00000000-0000-0000-0000-000000000000",
        transaction_id: body.orderId,
        payment_method: isEasypaisa ? `xpay_${body.paymentMethodType}` : "xpay_card",
        status: "pending",
        amount: Math.round(amountInPKR),     // NOT NULL integer column
        price: userOriginalAmount,           // Original user amount (e.g., 50 RUB)
        currency_code: userOriginalCurrency, // Original user currency (e.g., "RUB")
        pkr_amount: amountInPKR,             // Actual PKR charged
        exchange_rate: rate,                 // Exchange rate used
        product_name: body.productName,
        product_type: body.productType,
        product_amount: body.productAmount,  // Base+bonus format (e.g., "10+5")
        product_code: body.productCode ?? body.packageId ?? null,
        player_id: body.playerId,
        package_id: packageIdForDb,

        customer_email: body.customerEmail,
        customer_name: body.customerName || null,
        username: body.customerName || null,
        payment_return_token_hash: paymentReturnTokenHash,

      })
      .select()
      .single();

    if (orderError) {
      console.error("Failed to create order:", orderError);
      // Never let the card flow continue without an order record. Otherwise a
      // captured payment has nothing to reconcile into the admin panel.
      return new Response(
        JSON.stringify({ success: false, error: "Failed to initialize order record" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    } else {
      console.log("Order created:", orderData?.id);
    }

    // XPay response is nested: { success, data: { pi_client_secret, encryptionKey, ... } }
    const intentData = xpayData.data || xpayData;

    if (orderData?.id) {
      const { error: gatewayIdError } = await supabase
        .from("orders")
        .update({
          gateway_payment_id: intentData._id || null,
          gateway_order_id: intentData.order_id || intentData.orderId || null,
        })
        .eq("id", orderData.id);
      if (gatewayIdError) {
        console.error("Failed to persist XPay identifiers:", gatewayIdError);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        clientSecret: intentData.pi_client_secret,
        encryptionKey: intentData.encryptionKey,
        paymentIntentId: intentData._id,
        orderId: body.orderId,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("Payment creation error:", error);
    return new Response(JSON.stringify({ success: false, error: error.message || "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
