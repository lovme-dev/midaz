import { Link, useParams, Navigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Check, Zap, ShieldCheck, CreditCard } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHelmet from "@/components/SEO/SEOHelmet";
import {
  UC_PRICE_COUNTRIES,
  getUcPriceCountryBySlug,
  getUcPriceRows,
  getRelatedUcPriceCountries,
  ucPriceDescription,
  ucPriceFaqs,
  ucPriceHeading,
  ucPriceIntro,
  ucPriceKeywords,
  ucPriceStructuredData,
  ucPriceSteps,
  ucPriceTitle,
  UC_PRICE_SITE_URL,
} from "@/utils/ucPriceSeo";

interface PageProps {
  onLogout: () => void;
}

const UcPriceCountryPage = ({ onLogout }: PageProps) => {
  const { countrySlug } = useParams<{ countrySlug: string }>();
  const country = getUcPriceCountryBySlug(countrySlug);

  if (!country) {
    return <Navigate to="/pubg-uc-prices" replace />;
  }

  const rows = getUcPriceRows(country);
  const faqs = ucPriceFaqs(country);
  const steps = ucPriceSteps(country);
  const related = getRelatedUcPriceCountries(country);

  return (
    <div className="min-h-screen bg-[#13182B] text-white">
      <SEOHelmet
        title={ucPriceTitle(country)}
        description={ucPriceDescription(country)}
        keywords={ucPriceKeywords(country)}
        canonicalUrl={country.path}
        structuredData={ucPriceStructuredData(country)}
      />
      <Helmet>
        <html lang={country.language.split("-")[0]} />
        {UC_PRICE_COUNTRIES.map((c) => (
          <link
            key={c.code}
            rel="alternate"
            hrefLang={c.language.toLowerCase()}
            href={`${UC_PRICE_SITE_URL}${c.path}`}
          />
        ))}
        <link rel="alternate" hrefLang="x-default" href={`${UC_PRICE_SITE_URL}/pubg-uc-prices`} />
      </Helmet>

      <Header onLogout={onLogout} />

      <main className="max-w-5xl mx-auto px-4 py-10">
        <nav aria-label="Breadcrumb" className="text-sm text-gray-400 mb-4">
          <Link to="/" className="hover:text-white">Midasbuy</Link>
          <span className="mx-2">/</span>
          <Link to="/pubg-uc-prices" className="hover:text-white">UC Prices</Link>
          <span className="mx-2">/</span>
          <span className="text-gray-300">{country.name}</span>
        </nav>

        <h1 className="text-3xl md:text-4xl font-bold mb-4">{ucPriceHeading(country)}</h1>

        <p className="text-gray-300 leading-relaxed mb-4">{ucPriceIntro(country)}</p>

        <div className="grid sm:grid-cols-3 gap-3 my-6">
          {[
            { icon: Zap, title: "Instant delivery", text: `UC reaches your PUBG ID in minutes in ${country.name}.` },
            { icon: CreditCard, title: "Local payments", text: country.paymentMethods.slice(0, 3).join(", ") },
            { icon: ShieldCheck, title: "Secure checkout", text: "Encrypted payment and full order tracking." },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="bg-white/5 rounded-xl p-4 border border-white/10">
              <Icon className="w-5 h-5 text-yellow-400 mb-2" aria-hidden="true" />
              <h3 className="font-semibold mb-1">{title}</h3>
              <p className="text-sm text-gray-400">{text}</p>
            </div>
          ))}
        </div>

        <h2 className="text-2xl font-bold mt-10 mb-3">
          UC price list in {country.currency}
        </h2>
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-sm">
            <caption className="sr-only">
              PUBG Mobile UC packages and prices in {country.name}
            </caption>
            <thead className="bg-white/10 text-left">
              <tr>
                <th scope="col" className="p-3">Total UC</th>
                <th scope="col" className="p-3">Base + Bonus</th>
                <th scope="col" className="p-3">Price ({country.currency})</th>
                <th scope="col" className="p-3">Discount</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-white/10">
                  <td className="p-3 font-semibold">{row.total.toLocaleString()} UC</td>
                  <td className="p-3 text-gray-400">
                    {row.base.toLocaleString()} + {row.bonus.toLocaleString()}
                  </td>
                  <td className="p-3">
                    <span className="font-semibold">{row.priceLabel}</span>{" "}
                    <span className="text-gray-500 line-through">{row.originalLabel}</span>
                  </td>
                  <td className="p-3 text-green-400">{row.discount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Prices are shown in {country.currency} and can change with exchange rates, promotions and events.
        </p>

        <div className="my-8">
          <Link
            to={`/midasbuy/${country.lowerCode}/buy/pubgm`}
            className="inline-block bg-yellow-400 text-black font-bold px-6 py-3 rounded-lg hover:bg-yellow-300 transition-colors"
          >
            Buy PUBG UC in {country.name}
          </Link>
        </div>

        <h2 className="text-2xl font-bold mt-10 mb-3">How to top up PUBG UC in {country.name}</h2>
        <ol className="space-y-2 text-gray-300">
          {steps.map((step, i) => (
            <li key={i} className="flex gap-2">
              <Check className="w-5 h-5 text-green-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <h2 className="text-2xl font-bold mt-10 mb-3">Common questions</h2>
        <div className="space-y-4 text-gray-300">
          {faqs.map((faq) => (
            <div key={faq.q}>
              <h3 className="font-semibold text-white">{faq.q}</h3>
              <p>{faq.a}</p>
            </div>
          ))}
        </div>

        <h2 className="text-2xl font-bold mt-10 mb-3">UC prices in other countries</h2>
        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
          {related.map((c) => (
            <li key={c.code}>
              <Link to={c.path} className="text-yellow-400 hover:underline">
                PUBG UC price in {c.name}
              </Link>
            </li>
          ))}
          <li>
            <Link to="/pubg-uc-prices" className="text-gray-300 hover:underline">
              View all {UC_PRICE_COUNTRIES.length} countries
            </Link>
          </li>
        </ul>

        <p className="text-gray-400 mt-10">
          More pages:{" "}
          <Link to={`/midasbuy/${country.lowerCode}/buy/pubgm`} className="text-yellow-400 hover:underline">
            Midasbuy {country.name} store
          </Link>
          ,{" "}
          <Link to="/faqs" className="text-yellow-400 hover:underline">FAQs</Link>,{" "}
          <Link to="/help-center" className="text-yellow-400 hover:underline">Help Center</Link>.
        </p>
      </main>

      <Footer />
    </div>
  );
};

export default UcPriceCountryPage;
