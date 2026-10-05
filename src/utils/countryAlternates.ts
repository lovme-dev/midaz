import { COUNTRY_DATA } from './gameSeoConfigs';

const BASE_URL = 'https://www.midazbuy.com';

/** Country pages' shared prerendered content is English, not the visitor's selected UI language. */
export const getCountryAlternates = (section = '') => [
  ...Object.keys(COUNTRY_DATA)
    .filter((code) => code !== 'XK') // Not an ISO 3166-1 country code accepted by Google hreflang.
    .map((code) => ({
      hreflang: `en-${code.toUpperCase()}`,
      href: `${BASE_URL}/midasbuy/${code.toLowerCase()}/buy/pubgm${section}`,
    })),
  { hreflang: 'x-default', href: `${BASE_URL}/midasbuy/us/buy/pubgm${section}` },
];