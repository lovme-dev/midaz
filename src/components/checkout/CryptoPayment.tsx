import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Loader2, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export const CRYPTO_COINS = [
  { name: 'USDT (TRC-20)', code: 'usdttrc20', network: 'TRON' },
  { name: 'USDT (BEP-20)', code: 'usdtbsc', network: 'BNB Smart Chain' },
  { name: 'USDT (Polygon)', code: 'usdtmatic', network: 'Polygon' },
  { name: 'USDT (ERC-20)', code: 'usdterc20', network: 'Ethereum' },
  { name: 'USDC (ERC-20)', code: 'usdc', network: 'Ethereum' },
  { name: 'USDC (Polygon)', code: 'usdcmatic', network: 'Polygon' },
  { name: 'USDC (BEP-20)', code: 'usdcbsc', network: 'BNB Smart Chain' },
  { name: 'Bitcoin (BTC)', code: 'btc', network: 'Bitcoin' },
  { name: 'Ethereum (ETH)', code: 'eth', network: 'Ethereum' },
  { name: 'Litecoin (LTC)', code: 'ltc', network: 'Litecoin' },
  { name: 'Bitcoin Cash', code: 'bch', network: 'Bitcoin Cash' },
  { name: 'Tron (TRX)', code: 'trx', network: 'TRON' },
  { name: 'Dash', code: 'dash', network: 'Dash' },
  { name: 'Polygon (MATIC)', code: 'maticmainnet', network: 'Polygon' },
  { name: 'Dai', code: 'dai', network: 'Ethereum' },
  { name: 'Shiba Inu (ERC-20)', code: 'shib', network: 'Ethereum' },
  { name: 'Dogecoin', code: 'doge', network: 'Dogecoin' },
  { name: 'Ripple (XRP)', code: 'xrp', network: 'XRP Ledger (memo required)' },
  { name: 'The Open Network (TON)', code: 'ton', network: 'TON (memo required)' },
];

/** First package is below the crypto gateway minimum. */
export const isCryptoPackageEligible = (packageId?: string, pkrPrice?: number) =>
  packageId !== '3350uc' && (pkrPrice ?? 0) >= 4000;

const CoinIcon = ({ code, name }: { code: string; name: string }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="w-8 h-8 rounded-full bg-[#2a3042] text-[10px] font-bold flex items-center justify-center">
        {name.slice(0, 3).toUpperCase()}
      </span>
    );
  }
  return <img src={`https://nowpayments.io/images/coins/${code}.svg`} alt={name} className="w-8 h-8" onError={() => setFailed(true)} />;
};

interface Props {
  payload: Record<string, unknown>;
  displayPrice: string;
  onDone: () => void;
}

type Pay = { paymentId: string; address: string; amount: number; coin: string; memo: string | null; usd: number; status: string; expiresAt: string };

const STATUS_LABEL: Record<string, string> = {
  waiting: 'Waiting for payment', confirming: 'Confirming', confirmed: 'Confirming', sending: 'Confirming',
  partially_paid: 'Partially paid', finished: 'Payment complete', failed: 'Payment failed', expired: 'Expired', refunded: 'Refunded',
};

const CryptoPayment = ({ payload, displayPrice, onDone }: Props) => {
  const [coin, setCoin] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pay, setPay] = useState<Pay | null>(null);
  const [qr, setQr] = useState('');
  const [now, setNow] = useState(Date.now());
  const [paid, setPaid] = useState<number | null>(null);

  const copy = (v: string) => { navigator.clipboard.writeText(v); toast({ title: 'Copied' }); };

  const start = async () => {
    if (!coin) return;
    setLoading(true);
    const { data, error } = await supabase.functions.invoke('crypto-payment', { body: { action: 'create', payCurrency: coin, ...payload } });
    setLoading(false);
    const msg = (data as any)?.error || (error as any)?.context?.error;
    if (error || msg) {
      let text = msg;
      try { text = text || (await (error as any)?.context?.json?.())?.error; } catch { /* ignore */ }
      toast({ title: 'Crypto payment', description: text || 'Could not start payment. Try again.', variant: 'destructive' });
      return;
    }
    setPay(data as Pay);
  };

  useEffect(() => {
    if (pay?.address) QRCode.toDataURL(pay.address, { margin: 1, width: 200 }).then(setQr);
  }, [pay?.address]);

  useEffect(() => {
    if (!pay) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    const poll = setInterval(async () => {
      const { data } = await supabase.functions.invoke('crypto-payment', { body: { action: 'status', paymentId: pay.paymentId } });
      if (data?.status) {
        setPay((p) => (p ? { ...p, status: data.status } : p));
        if (data.actually_paid != null) setPaid(Number(data.actually_paid));
      }
    }, 15000);
    return () => { clearInterval(t); clearInterval(poll); };
  }, [pay?.paymentId]);

  if (pay) {
    const left = Math.max(0, new Date(pay.expiresAt).getTime() - now);
    const mm = String(Math.floor(left / 60000)).padStart(2, '0');
    const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
    const meta = CRYPTO_COINS.find((c) => c.code === pay.coin);
    if (pay.status === 'finished') {
      return (
        <div className="text-center py-6 space-y-3">
          <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto" />
          <div className="font-semibold">Payment complete</div>
          <div className="text-sm text-gray-400">{displayPrice} received.</div>
          <button onClick={onDone} className="w-full bg-[#307bf5] rounded-lg py-2.5 font-medium">Continue</button>
        </div>
      );
    }
    return (
      <div className="space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-400">Status</span>
          <span className="font-medium text-[#F0B90B]">{STATUS_LABEL[pay.status] || pay.status}</span>
        </div>
        {left > 0 && <div className="flex justify-between"><span className="text-gray-400">Time left</span><span className="tabular-nums">{mm}:{ss}</span></div>}
        {qr && <img src={qr} alt="Deposit address QR" className="mx-auto rounded bg-white p-1 w-44 h-44" />}
        <p className="text-center font-bold">Send only on {meta?.network}</p>
        <Field label="Exact amount" value={`${pay.amount} ${pay.coin.toUpperCase()}`} raw={String(pay.amount)} onCopy={copy} />
        <Field label="Address" value={pay.address} raw={pay.address} onCopy={copy} />
        {pay.memo && <Field label="Memo / Tag (required)" value={pay.memo} raw={pay.memo} onCopy={copy} />}
        {pay.status === 'partially_paid' && paid != null && (
          <div className="text-amber-400 text-xs space-y-1 border border-amber-500/40 rounded p-2">
            <div>Received: <b>{paid} {pay.coin.toUpperCase()}</b></div>
            <div>Remaining: <b>{Math.max(0, pay.amount - paid).toFixed(8)} {pay.coin.toUpperCase()}</b></div>
            <div>Send the remaining amount to the same address within 1 hour. Otherwise your received amount is safe and will go to refund review by our team.</div>
          </div>
        )}
        <p className="text-xs text-gray-400">The QR contains only the address. Type the exact amount yourself in your wallet app.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="text-xs text-gray-400">Choose a coin — you pay {displayPrice} (about converted to USD at checkout)</div>
      <div className="grid gap-2 max-h-64 overflow-y-auto pr-1">
        {CRYPTO_COINS.map((c) => (
          <button
            key={c.code}
            type="button"
            onClick={() => setCoin(c.code)}
            className={`flex items-center gap-3 p-2 rounded-lg border text-left ${coin === c.code ? 'border-[#307bf5] bg-[#1c2133]' : 'border-[#2a3042]'}`}
          >
            <CoinIcon code={c.code} name={c.name} />
            <div className="min-w-0"><div className="text-sm">{c.name}</div><div className="text-[11px] text-gray-500">{c.network}</div></div>
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={!coin || loading}
        onClick={start}
        className="w-full bg-[#307bf5] disabled:opacity-50 rounded-lg py-2.5 font-medium flex items-center justify-center gap-2"
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin" />} Proceed to Pay
      </button>
    </div>
  );
};

const Field = ({ label, value, raw, onCopy }: { label: string; value: string; raw: string; onCopy: (v: string) => void }) => (
  <div>
    <div className="text-[11px] text-gray-400">{label}</div>
    <div className="flex items-center gap-2 bg-[#0f1322] rounded p-2">
      <span className="break-all flex-1 font-mono text-xs">{value}</span>
      <button type="button" onClick={() => onCopy(raw)} aria-label={`Copy ${label}`}><Copy className="w-4 h-4" /></button>
    </div>
  </div>
);

export default CryptoPayment;
