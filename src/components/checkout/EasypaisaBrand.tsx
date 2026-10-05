import easypaisaAsset from '@/assets/easypaisa-logo.png.asset.json';

export const easypaisaLogoUrl = easypaisaAsset.url;

export const EasypaisaBrand = ({ className = '' }: { className?: string }) => (
  <span className={`easypaisa-brand inline-flex shrink-0 items-center justify-center rounded px-2 py-1.5 ${className}`}>
    <img src={easypaisaLogoUrl} alt="Easypaisa" width={1920} height={404} className="h-auto w-full object-contain" />
  </span>
);