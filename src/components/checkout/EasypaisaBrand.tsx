import easypaisaAsset from '@/assets/easypaisa-oct10.png.asset.json';
import jazzcashAsset from '@/assets/jazzcash-oct10.png.asset.json';

export const easypaisaLogoUrl = easypaisaAsset.url;
export const jazzcashLogoUrl = jazzcashAsset.url;

export const JazzCashBrand = ({ className = '' }: { className?: string }) => (
  <span className={`easypaisa-brand inline-flex shrink-0 items-center justify-center rounded px-1.5 py-1 ${className}`}>
    <img src={jazzcashLogoUrl} alt="JazzCash" width={90} height={60} className="h-8 w-full object-contain" />
  </span>
);

export const EasypaisaBrand = ({ className = '' }: { className?: string }) => (
  <span className={`easypaisa-brand inline-flex shrink-0 items-center justify-center rounded px-1.5 py-1 ${className}`}>
    <img src={easypaisaLogoUrl} alt="Easypaisa" width={90} height={60} className="h-8 w-full object-contain" />
  </span>
);