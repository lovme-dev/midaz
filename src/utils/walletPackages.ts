import { ucPackages } from '@/data/ucPackagesData';

/** Catalogue identity, not an editable display price, determines wallet eligibility. */
export const isWalletPackageEligible = (packageId?: string, productType = 'pubg_uc') =>
  productType === 'pubg_uc' && ucPackages.slice(0, 4).some(pkg => pkg.id === packageId);