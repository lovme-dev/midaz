import { Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHelmet from "@/components/SEO/SEOHelmet";
import { UC_PRICE_COUNTRIES, UC_PRICE_SITE_URL } from "@/utils/ucPriceSeo";

interface PageProps {
  onLogout: () => void;
}

const UcPricesHubPage = ({ onLogout }: PageProps) => {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "PUBG Mobile UC Prices by Country",
    url: `${UC_PRICE_SITE_URL}/pubg-uc-prices`,
    hasPart: UC_PRICE_COUNTRIES.map((c) => ({
      "@type": "WebPage",
      name: `PUBG UC Price in ${c.name}`,
      url: `${UC_PRICE_SITE_URL}${c.path}`,
    })),
  };

  return (
    <div className="min-h-screen bg-[#13182B] text-white">
      <SEOHelmet
        title="PUBG UC Price by Country | Midasbuy Global Price List"
        description={`Compare PUBG Mobile UC prices in ${UC_PRICE_COUNTRIES.length} countries. Local currency price lists, payment methods and instant UC delivery to your PUBG Mobile ID.`}
        keywords="pubg uc price, pubg uc price list, midasbuy uc price, pubg uc price by country, buy pubg uc online"
        canonicalUrl="/pubg-uc-prices"
        structuredData={structuredData}
      />

      <Header onLogout={onLogout} />

      <main className="max-w-6xl mx-auto px-4 py-10">
        <h1 className="text-3xl md:text-4xl font-bold mb-4">PUBG UC Price by Country</h1>
        <p className="text-gray-300 leading-relaxed mb-8 max-w-3xl">
          Midasbuy serves PUBG Mobile players in {UC_PRICE_COUNTRIES.length} countries. Choose your
          country below to see the full UC price list in your local currency, the payment methods
          available where you live, and how fast UC arrives on your player ID.
        </p>

        <ul className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-2 text-sm">
          {UC_PRICE_COUNTRIES.map((c) => (
            <li key={c.code}>
              <Link to={c.path} className="text-yellow-400 hover:underline">
                {c.name} <span className="text-gray-500">({c.currency})</span>
              </Link>
            </li>
          ))}
        </ul>

        <p className="text-gray-400 mt-10">
          Also see the{" "}
          <Link to="/countries" className="text-yellow-400 hover:underline">country store directory</Link>,{" "}
          <Link to="/faqs" className="text-yellow-400 hover:underline">FAQs</Link> and{" "}
          <Link to="/help-center" className="text-yellow-400 hover:underline">Help Center</Link>.
        </p>
      </main>

      <Footer />
    </div>
  );
};

export default UcPricesHubPage;
