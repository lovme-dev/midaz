import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-nowpayments-sig, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const API = "https://api.nowpayments.io/v1";
const COINS = new Set([
  "usdttrc20", "usdtbsc", "usdtmatic", "usdterc20", "usdc", "usdcmatic", "usdcbsc", "btc", "eth", "ltc",
  "bch", "trx", "dash", "maticmainnet", "dai", "shib", "doge", "xrp", "ton",
]);
// First package (3350 UC / PKR 3420) is too small for the crypto gateway.
const BLOCKED_PACKAGES = new Set(["3350uc"]);
const MIN_PKR = 4000;
const MIN_USD = 10;
const MAX_USD = 20000;

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const apiKey = () => Deno.env.get("NOWPAYMENTS_API_KEY") || "";

let fxCache: { at: number; rates: Record<string, number> } | null = null;
async function usdRates(): Promise<Record<string, number>> {
  if (fxCache && Date.now() - fxCache.at < 3600_000) return fxCache.rates;
  const r = await fetch("https://open.er-api.com/v6/latest/USD");
  const d = await r.json();
  if (!d?.rates?.PKR) throw new Error("FX unavailable");
  fxCache = { at: Date.now(), rates: d.rates };
  return d.rates;
}

async function fetchPayment(id: string) {
  const r = await fetch(`${API}/payment/${encodeURIComponent(id)}`, { headers: { "x-api-key": apiKey() } });
  if (!r.ok) throw new Error(`Gateway status ${r.status}`);
  return await r.json();
}

function sortKeys(v: any): any {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === "object") {
    return Object.keys(v).sort().reduce((a: any, k) => { a[k] = sortKeys(v[k]); return a; }, {});
  }
  return v;
}
async function hmac512(msg: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Re-fetches truth from the gateway and syncs our records. Idempotent. */
async function sync(paymentId: string) {
  const { data: cp } = await supabase.from("crypto_payments").select("*").eq("gateway_payment_id", paymentId).maybeSingle();
  if (!cp) return null;
  const p = await fetchPayment(paymentId);
  const status = String(p.payment_status || "waiting");
  let notes = cp.notes;
  if (String(p.order_id) !== cp.gateway_order_id) notes = "Order ID mismatch — admin review";
  else if (String(p.pay_currency).toLowerCase() !== cp.pay_currency) notes = "Coin mismatch — admin review";

  const paidAmt = Number(p.actually_paid || 0);
  const isPartial = status === "partially_paid" || (["failed", "expired"].includes(status) && paidAmt > 0);
  const partialSince = isPartial ? (cp.partial_since || new Date().toISOString()) : cp.partial_since;
  await supabase.from("crypto_payments").update({ status, actually_paid: p.actually_paid ?? null, notes, partial_since: partialSince }).eq("id", cp.id);

  const notify = async (order: any, reason: string) => {
    try {
      await supabase.functions.invoke("notify-admin-new-order", {
        body: { event_type: "order_cancelled", order_details: { order_id: order.id, package_name: order.product_name, price: order.price, player_id: order.player_id, currency_code: order.currency_code, reason } },
      });
    } catch (e) { console.error("notify failed", e); }
  };
  const loadOrder = async () => (await supabase.from("orders").select("id,status,product_name,price,player_id,currency_code").eq("id", cp.order_id).maybeSingle()).data;

  const finished = status === "finished" && !notes;
  const partialExpired = isPartial && !notes && Date.now() - new Date(partialSince!).getTime() >= 3600_000;
  const failed = ["failed", "expired", "refunded"].includes(status) && !isPartial;

  if (finished || partialExpired) {
    // Idempotent: only a still-pending order moves forward (the .eq guard blocks duplicate webhooks).
    const order = await loadOrder();
    if (order && order.status === "pending") {
      const reason = finished ? null
        : `Partial crypto payment: received ${paidAmt} of ${p.pay_amount} ${String(p.pay_currency).toUpperCase()} (gateway ${paymentId}). Not paid in full within 1 hour — refund/credit by admin.`;
      const { data: moved } = await supabase.from("orders")
        .update({ status: "cancelled", ...(reason ? { refund_reason: reason } : {}) })
        .eq("id", order.id).eq("status", "pending").select("id");
      if (moved?.length) {
        if (reason) await supabase.from("crypto_payments").update({ notes: "Partial — sent to admin refund review" }).eq("id", cp.id);
        await notify(order, reason || "paid");
      }
    }
  } else if (failed && cp.status !== status) {
    await supabase.from("orders").update({ status: "failed" }).eq("id", cp.order_id).eq("status", "pending");
  }
  return { status: isPartial ? "partially_paid" : status, actually_paid: p.actually_paid, pay_amount: p.pay_amount, notes, partial_since: partialSince };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const raw = await req.text();
    const sigHeader = req.headers.get("x-nowpayments-sig");

    // ---- IPN callback (trigger only) ----
    if (sigHeader) {
      const secret = Deno.env.get("NOWPAYMENTS_IPN_SECRET") || "";
      const body = JSON.parse(raw);
      const expected = await hmac512(JSON.stringify(sortKeys(body)), secret);
      if (!secret || expected !== sigHeader) return json({ error: "bad signature" }, 401);
      await sync(String(body.payment_id));
      return json({ ok: true });
    }

    const body = raw ? JSON.parse(raw) : {};
    const action = body.action;

    if (action === "sweep") {
      const { data: pend } = await supabase.from("crypto_payments").select("gateway_payment_id")
        .in("status", ["waiting", "confirming", "confirmed", "sending", "partially_paid", "expired", "failed"])
        .is("notes", null).gte("created_at", new Date(Date.now() - 3 * 86400_000).toISOString()).limit(50);
      for (const r of pend || []) { try { await sync(r.gateway_payment_id); } catch (e) { console.error(e); } }
      return json({ ok: true, checked: pend?.length || 0 });
    }

    // Signed-in user optional: guests may pay with a valid email (like card checkout)
    const GUEST_ID = "00000000-0000-0000-0000-000000000000";
    const auth = req.headers.get("Authorization") || "";
    const { data: u } = await supabase.auth.getUser(auth.replace("Bearer ", ""));
    const user = u?.user || null;

    if (action === "status") {
      const { data: cp } = await supabase.from("crypto_payments").select("gateway_payment_id,user_id").eq("gateway_payment_id", String(body.paymentId)).maybeSingle();
      if (!cp) return json({ error: "Not found" }, 404);
      // Signed-in users may only read their own payments; guests prove knowledge of the gateway payment id
      if (user && cp.user_id !== user.id && cp.user_id !== GUEST_ID) return json({ error: "Not found" }, 404);
      return json(await sync(cp.gateway_payment_id));
    }

    if (action !== "create") return json({ error: "Unknown action" }, 400);
    if (!apiKey()) return json({ error: "Crypto payment is not configured yet." }, 503);

    const { data: setting } = await supabase.from("payment_method_settings").select("enabled").eq("method_key", "crypto").maybeSingle();
    if (setting && !setting.enabled) return json({ error: "Crypto payment is under maintenance." }, 403);

    const coin = String(body.payCurrency || "").toLowerCase();
    const pkr = Number(body.pkrAmount);
    if (!COINS.has(coin)) return json({ error: "Unsupported coin" }, 400);
    if (BLOCKED_PACKAGES.has(String(body.packageId)) || !Number.isFinite(pkr) || pkr < MIN_PKR)
      return json({ error: "This package is too small for crypto payment. Please choose a bigger package." }, 400);
    if (!body.playerId || !body.productName) return json({ error: "Missing order details" }, 400);

    // Guests must provide a valid email; signed-in users fall back to their account email
    const customerEmail = String(user?.email || body.customerEmail || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail))
      return json({ error: "A valid email is required to pay with crypto." }, 400);
    const orderUserId = user?.id || GUEST_ID;

    const rates = await usdRates();
    const usd = Math.round((pkr / rates.PKR) * 100) / 100;
    if (usd < MIN_USD || usd > MAX_USD) return json({ error: `Amount must be between $${MIN_USD} and $${MAX_USD}.` }, 400);

    const minR = await fetch(`${API}/min-amount?currency_from=${coin}&currency_to=${coin}&fiat_equivalent=usd`, { headers: { "x-api-key": apiKey() } });
    const minD = await minR.json().catch(() => ({}));
    if (minD?.fiat_equivalent && usd < Number(minD.fiat_equivalent))
      return json({ error: `Minimum for this coin is about $${Math.ceil(Number(minD.fiat_equivalent))}. Choose another coin.` }, 400);

    const gatewayOrderId = "QTX" + Array.from(crypto.getRandomValues(new Uint8Array(12))).map((b) => b % 10).join("");
    const pr = await fetch(`${API}/payment`, {
      method: "POST",
      headers: { "x-api-key": apiKey(), "Content-Type": "application/json" },
      body: JSON.stringify({
        price_amount: usd, price_currency: "usd", pay_currency: coin, order_id: gatewayOrderId,
        order_description: String(body.productName).slice(0, 100),
        ipn_callback_url: `${Deno.env.get("SUPABASE_URL")}/functions/v1/crypto-payment`, is_fixed_rate: true,
      }),
    });
    const p = await pr.json();
    if (!pr.ok || !p.payment_id) {
      console.error("gateway create failed", p);
      return json({ error: p?.message || "Could not create crypto payment" }, 502);
    }

    const userAmount = Number(body.displayAmount) || null;
    const userCurrency = String(body.displayCurrency || "USD").slice(0, 8);
    const { data: order, error: oe } = await supabase.from("orders").insert({
      user_id: orderUserId, transaction_id: gatewayOrderId, payment_method: "crypto", status: "pending",
      amount: Math.round(pkr), price: userAmount ?? pkr, currency_code: userAmount ? userCurrency : "PKR",
      pkr_amount: pkr, exchange_rate: rates.PKR, product_name: body.productName, product_type: body.productType,
      product_amount: body.productAmount, product_code: body.productCode ?? body.packageId ?? null,
      player_id: body.playerId, username: body.customerName || null,
      customer_email: customerEmail, customer_name: body.customerName || null,
      gateway_payment_id: String(p.payment_id), gateway_order_id: gatewayOrderId,
    }).select("id").single();
    if (oe) { console.error(oe); return json({ error: "Failed to create order" }, 500); }

    await supabase.from("crypto_payments").insert({
      order_id: order.id, user_id: orderUserId, gateway_payment_id: String(p.payment_id), gateway_order_id: gatewayOrderId,
      pay_currency: coin, pay_amount: p.pay_amount, pay_address: p.pay_address, payin_extra_id: p.payin_extra_id || null,
      usd_amount: usd, user_amount: userAmount, user_currency: userCurrency, status: p.payment_status || "waiting",
      expires_at: p.expiration_estimate_date || new Date(Date.now() + 20 * 60_000).toISOString(),
    });

    return json({
      paymentId: String(p.payment_id), orderId: order.id, address: p.pay_address, amount: p.pay_amount,
      coin, memo: p.payin_extra_id || null, usd, status: p.payment_status || "waiting",
      expiresAt: p.expiration_estimate_date || new Date(Date.now() + 20 * 60_000).toISOString(),
    });
  } catch (e) {
    console.error(e);
    return json({ error: (e as Error).message || "Server error" }, 500);
  }
});
