// Package data lives in ucPackagesData.ts so build-time scripts can import it
// without pulling in browser-only helpers.
export type { UCPackage } from "./ucPackagesData";
export { ucPackages } from "./ucPackagesData";
import type { UCPackage } from "./ucPackagesData";
import { ucPackages } from "./ucPackagesData";

// Admin-only test package for QA'ing real card payments cheaply.
// Only injected into the visible list when the current user has the admin role.
export const adminTestPackage: UCPackage = {
  id: "admin-test-100uc",
  baseAmount: 100,
  bonusAmount: 0,
  discount: "-98%",
  price: 10,
  originalPrice: 510,
  bonusPercent: "0%",
  image: "/lovable-uploads/6b0727f0-f8bd-4223-9e36-ffd7671fc90d.png",
};

export const getPackageById = (id: string): UCPackage | undefined => {
  if (id === adminTestPackage.id) return adminTestPackage;
  return ucPackages.find(pkg => pkg.id === id);
};

// VIP Coin "Extra for you" reward count. Scales with package size:
// smallest package = x20, and each larger tier adds +10 (x30, x40, ..., x180).
// Admin test package always returns x20.
export const getVipCoinCount = (input: { id?: string; baseAmount?: number; ucAmount?: number } | string | number): number => {
  let idx = -1;
  if (typeof input === 'string') {
    if (input === adminTestPackage.id) return 20;
    idx = ucPackages.findIndex(p => p.id === input);
  } else if (typeof input === 'number') {
    idx = ucPackages.findIndex(p => p.baseAmount === input);
  } else if (input && typeof input === 'object') {
    if (input.id === adminTestPackage.id) return 20;
    if (input.id) idx = ucPackages.findIndex(p => p.id === input.id);
    if (idx < 0 && input.baseAmount != null) idx = ucPackages.findIndex(p => p.baseAmount === input.baseAmount);
    if (idx < 0 && input.ucAmount != null) idx = ucPackages.findIndex(p => p.baseAmount === input.ucAmount);
  }
  if (idx < 0) return 20;
  return 20 + idx * 10;
};

// Get currently selected country from localStorage
export const getSelectedCountry = (): { code: string; currency: string } => {
  try {
    const savedCountry = localStorage.getItem('selectedCountry');
    if (savedCountry) {
      const country = JSON.parse(savedCountry);
      return { code: country.code, currency: country.currency };
    }
  } catch (error) {
    console.error('Error getting selected country:', error);
  }
  return { code: 'pk', currency: 'PKR' };
};

export const setupCountryChangeListener = (callback: () => void) => {
  const handleStorageChange = (e: StorageEvent) => {
    if (e.key === 'selectedCountry') {
      callback();
    }
  };
  
  const handleCustomEvent = () => {
    callback();
  };
  
  window.addEventListener('storage', handleStorageChange);
  window.addEventListener('countryChanged', handleCustomEvent);
  
  return () => {
    window.removeEventListener('storage', handleStorageChange);
    window.removeEventListener('countryChanged', handleCustomEvent);
  };
};

export const triggerCountryChangeEvent = () => {
  const event = new CustomEvent('countryChanged');
  window.dispatchEvent(event);
};
