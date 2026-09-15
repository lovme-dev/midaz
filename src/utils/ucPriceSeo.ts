// Shared data/content helpers for the worldwide "PUBG UC price in {country}" pages.
// Imported by both the React page and the build-time prerenderer, so it must stay
// framework-free (no React, no DOM).

import { COUNTRY_DATA } from "./gameSeoConfigs";
import { convertCurrency } from "./exchangeRates";
import { ucPackages } from "../data/ucPackagesData";

export const UC_PRICE_BASE_PATH = "/pubg-uc-price-in-";
export const UC_PRICE_SITE_URL = "https://www.midazbuy.com";

export const toCountrySlug = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[''’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export interface UcPriceCountry {
  code: string;            // "PK"
  lowerCode: string;       // "pk"
  slug: string;            // "pakistan"
  name: string;            // "Pakistan"
  currency: string;        // "PKR"
  currencySymbol: string;
  language: string;        // "ur-PK"
  paymentMethods: string[];
  path: string;            // "/pubg-uc-price-in-pakistan"
}

const buildCountry = (code: string): UcPriceCountry => {
  const data = COUNTRY_DATA[code];
  const slug = toCountrySlug(data.name);
  return {
    code,
    lowerCode: code.toLowerCase(),
    slug,
    name: data.name,
    currency: data.currency,
    currencySymbol: data.currencySymbol,
    language: data.language,
    paymentMethods: data.paymentMethods,
    path: `${UC_PRICE_BASE_PATH}${slug}`,
  };
};

export const UC_PRICE_COUNTRIES: UcPriceCountry[] = Object.keys(COUNTRY_DATA)
  .map(buildCountry)
  .filter((c, i, arr) => arr.findIndex((x) => x.slug === c.slug) === i)
  .sort((a, b) => a.name.localeCompare(b.name));

export const getUcPriceCountryBySlug = (slug?: string): UcPriceCountry | undefined =>
  slug ? UC_PRICE_COUNTRIES.find((c) => c.slug === slug.toLowerCase()) : undefined;

export const getUcPriceCountryByCode = (code?: string): UcPriceCountry | undefined =>
  code ? UC_PRICE_COUNTRIES.find((c) => c.code === code.toUpperCase()) : undefined;

// ---------- pricing ----------

const roundLocal = (value: number, currency: string): number => {
  if (["JPY", "KRW", "VND", "IDR", "IRR", "IQD", "LBP", "UZS", "PKR", "NGN", "COP", "CLP", "KHR", "LAK", "MMK", "PYG", "TZS", "UGX", "RWF", "GNF", "KZT", "MNT"].includes(currency)) {
    return Math.round(value / 10) * 10;
  }
  if (value >= 100) return Math.round(value);
  return Math.round(value * 100) / 100;
};

export const formatLocalPrice = (value: number, currency: string): string => {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: value >= 100 ? 0 : 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString("en-US")}`;
  }
};

export interface UcPriceRow {
  id: string;
  total: number;
  base: number;
  bonus: number;
  price: number;
  originalPrice: number;
  discount: string;
  priceLabel: string;
  originalLabel: string;
}

export const getUcPriceRows = (country: UcPriceCountry): UcPriceRow[] =>
  ucPackages.map((pkg) => {
    const price =
      country.currency === "PKR"
        ? pkg.price
        : roundLocal(convertCurrency(pkg.price, "PKR", country.currency), country.currency);
    const originalPrice =
      country.currency === "PKR"
        ? pkg.originalPrice
        : roundLocal(convertCurrency(pkg.originalPrice, "PKR", country.currency), country.currency);
    return {
      id: pkg.id,
      total: pkg.baseAmount + pkg.bonusAmount,
      base: pkg.baseAmount,
      bonus: pkg.bonusAmount,
      price,
      originalPrice,
      discount: pkg.discount,
      priceLabel: formatLocalPrice(price, country.currency),
      originalLabel: formatLocalPrice(originalPrice, country.currency),
    };
  });

// ---------- copy ----------

export const ucPriceTitle = (c: UcPriceCountry): string =>
  `PUBG UC Price in ${c.name} (${c.currency}) 2026 | Midasbuy`;

export const ucPriceHeading = (c: UcPriceCountry): string =>
  `PUBG UC Price in ${c.name} — 2026 UC Price List`;

export const ucPriceDescription = (c: UcPriceCountry): string =>
  `Updated PUBG Mobile UC price list for ${c.name} in ${c.currency}. Top up UC with ${c.paymentMethods.slice(0, 2).join(" or ")} and get instant delivery to your PUBG Mobile ID.`.slice(0, 158);

export const ucPriceKeywords = (c: UcPriceCountry): string =>
  [
    `pubg uc price in ${c.name.toLowerCase()}`,
    `pubg mobile uc ${c.name.toLowerCase()}`,
    `midasbuy ${c.name.toLowerCase()}`,
    `midasbuy ${c.lowerCode}`,
    `uc top up ${c.name.toLowerCase()}`,
    `buy pubg uc ${c.name.toLowerCase()}`,
    `pubg uc price list ${c.currency.toLowerCase()}`,
    `cheap uc ${c.name.toLowerCase()}`,
  ].join(", ");

export const ucPriceIntro = (c: UcPriceCountry): string =>
  `Looking for the current PUBG Mobile UC price in ${c.name}? On Midasbuy you can top up Unknown Cash (UC) straight to your PUBG Mobile player ID and pay in ${c.currency}. Every pack below shows base UC, bonus UC and the final ${c.currency} price after discount. Payments accept ${c.paymentMethods.join(", ")}, and UC normally reaches your account within minutes.`;

export const ucPriceFaqs = (c: UcPriceCountry): Array<{ q: string; a: string }> => [
  {
    q: `How much does PUBG UC cost in ${c.name}?`,
    a: `The smallest pack starts from ${formatLocalPrice(getUcPriceRows(c)[0]?.price ?? 0, c.currency)} and larger packs give more bonus UC. The full ${c.currency} price list is shown in the table on this page.`,
  },
  {
    q: `Which payment methods work in ${c.name}?`,
    a: `${c.paymentMethods.join(", ")} are supported at checkout for players in ${c.name}.`,
  },
  {
    q: `How long does UC delivery take?`,
    a: `Most orders are delivered to your PUBG Mobile ID within a few minutes of a confirmed payment. Delayed orders can be tracked in your order centre.`,
  },
  {
    q: `Where do I find my PUBG Mobile player ID?`,
    a: `Open PUBG Mobile, tap your profile picture, and copy the numeric ID shown below your name. Enter that ID before paying.`,
  },
  {
    q: `Is topping up UC on Midasbuy safe in ${c.name}?`,
    a: `Yes. Top-ups need only your player ID — never your game password — and payments are processed on an encrypted checkout.`,
  },
];

export const ucPriceSteps = (c: UcPriceCountry): string[] => [
  `Open the Midasbuy ${c.name} store and enter your PUBG Mobile player ID.`,
  `Pick a UC package from the ${c.currency} price list above.`,
  `Choose ${c.paymentMethods.slice(0, 3).join(", ")} or card at checkout.`,
  `Complete payment and receive UC on your PUBG Mobile ID within minutes.`,
];

export const ucPriceStructuredData = (c: UcPriceCountry, pageUrl?: string) => {
  const rows = getUcPriceRows(c);
  const url = pageUrl ?? `${UC_PRICE_SITE_URL}${c.path}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Midasbuy", item: `${UC_PRICE_SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Countries", item: `${UC_PRICE_SITE_URL}/countries` },
          { "@type": "ListItem", position: 3, name: `PUBG UC Price in ${c.name}`, item: url },
        ],
      },
      {
        "@type": "ItemList",
        name: `PUBG Mobile UC price list in ${c.name} (${c.currency})`,
        itemListElement: rows.slice(0, 10).map((row, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: `${row.total} UC`,
          item: {
            "@type": "Product",
            name: `${row.total} PUBG Mobile UC`,
            category: "PUBG Mobile UC",
            offers: {
              "@type": "Offer",
              price: row.price,
              priceCurrency: c.currency,
              availability: "https://schema.org/InStock",
              url: `${UC_PRICE_SITE_URL}/midasbuy/${c.lowerCode}/buy/pubgm`,
            },
          },
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: ucPriceFaqs(c).map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
};

// Neighbouring markets used for internal linking between country pages.
export const getRelatedUcPriceCountries = (c: UcPriceCountry, count = 12): UcPriceCountry[] => {
  const index = UC_PRICE_COUNTRIES.findIndex((x) => x.code === c.code);
  const others = UC_PRICE_COUNTRIES.filter((_, i) => i !== index);
  const start = index % Math.max(others.length - count, 1);
  return others.slice(start, start + count);
};
