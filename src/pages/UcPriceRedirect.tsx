import { Navigate, useParams } from "react-router-dom";
import { getUcPriceCountryBySlug } from "@/utils/ucPriceSeo";

/**
 * The old "/pubg-uc-price-in-{country}" pages were merged into the country store
 * page, so these URLs now consolidate into that page instead of competing with it.
 */
const UcPriceRedirect = ({ fixedSlug }: { fixedSlug?: string }) => {
  const { countrySlug } = useParams();
  const slug = fixedSlug ?? countrySlug;
  const country = getUcPriceCountryBySlug(slug);

  return <Navigate to={country ? `/midasbuy/${country.lowerCode}/buy/pubgm` : "/countries"} replace />;
};

export default UcPriceRedirect;
