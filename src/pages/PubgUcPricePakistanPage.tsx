import { Link } from "react-router-dom";
import { Check, Zap, ShieldCheck, CreditCard } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHelmet from "@/components/SEO/SEOHelmet";
import { ucPackages } from "@/data/ucPackages";

interface PageProps {
  onLogout: () => void;
}

const formatPkr = (value: number) =>
  `Rs ${value.toLocaleString("en-PK")}`;

const PubgUcPricePakistanPage = ({ onLogout }: PageProps) => {
  const rows = ucPackages.map((pkg) => ({
    id: pkg.id,
    total: pkg.baseAmount + pkg.bonusAmount,
    base: pkg.baseAmount,
    bonus: pkg.bonusAmount,
    price: pkg.price,
    originalPrice: pkg.originalPrice,
    discount: pkg.discount,
  }));

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Midasbuy",
            item: "https://www.midazbuy.com/",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "PUBG UC Price in Pakistan",
            item: "https://www.midazbuy.com/pubg-uc-price-in-pakistan",
          },
        ],
      },
      {
        "@type": "ItemList",
        name: "PUBG Mobile UC price list in Pakistan (PKR)",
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
              priceCurrency: "PKR",
              availability: "https://schema.org/InStock",
              url: "https://www.midazbuy.com/midasbuy/pk/buy/pubgm",
            },
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#13182B] text-white">
      <SEOHelmet
        title="PUBG UC Price in Pakistan | Midasbuy PK"
        description="Updated PUBG Mobile UC price list in Pakistan (PKR) on Midasbuy PK. Top up UC with JazzCash, EasyPaisa or card and get instant delivery to your PUBG ID."
        keywords="pubg uc price in pakistan, midasbuy pakistan, midasbuy pk, pubg uc pakistan, uc price list pakistan, pubg top up pakistan, midasbuy uc, pubg uc jazzcash, pubg uc easypaisa"
        canonicalUrl="/pubg-uc-price-in-pakistan"
        structuredData={structuredData}
      />

      <Header onLogout={onLogout} />

      <main className="max-w-5xl mx-auto px-4 py-10">
        <nav aria-label="Breadcrumb" className="text-sm text-gray-400 mb-4">
          <Link to="/" className="hover:text-white">Midasbuy</Link>
          <span className="mx-2">/</span>
          <span className="text-gray-300">PUBG UC Price in Pakistan</span>
        </nav>

        <h1 className="text-3xl md:text-4xl font-bold mb-4">
          PUBG UC Price in Pakistan (2026 Price List)
        </h1>

        <p className="text-gray-300 leading-relaxed mb-4">
          Looking for the current PUBG Mobile UC price in Pakistan? On Midasbuy PK you can
          top up Unknown Cash (UC) directly to your PUBG Mobile ID in Pakistani Rupees. Every
          package below shows the base UC, the bonus UC you receive, and the final price in PKR
          after discount. Payments work with JazzCash, EasyPaisa, bank transfer and debit or
          credit cards, and UC is delivered to your account within minutes.
        </p>

        <div className="grid sm:grid-cols-3 gap-3 my-6">
          {[
            { icon: Zap, title: "Instant delivery", text: "UC reaches your PUBG ID in minutes." },
            { icon: CreditCard, title: "Local payments", text: "JazzCash, EasyPaisa, bank and cards." },
            { icon: ShieldCheck, title: "Secure checkout", text: "Encrypted payment, order tracking." },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="bg-white/5 rounded-xl p-4 border border-white/10">
              <Icon className="w-5 h-5 text-yellow-400 mb-2" aria-hidden="true" />
              <h3 className="font-semibold mb-1">{title}</h3>
              <p className="text-sm text-gray-400">{text}</p>
            </div>
          ))}
        </div>

        <h2 className="text-2xl font-bold mt-10 mb-3">UC price list in Pakistani Rupees</h2>
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-sm">
            <caption className="sr-only">PUBG Mobile UC packages and prices in Pakistan</caption>
            <thead className="bg-white/10 text-left">
              <tr>
                <th scope="col" className="p-3">Total UC</th>
                <th scope="col" className="p-3">Base + Bonus</th>
                <th scope="col" className="p-3">Price (PKR)</th>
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
                    <span className="font-semibold">{formatPkr(row.price)}</span>{" "}
                    <span className="text-gray-500 line-through">{formatPkr(row.originalPrice)}</span>
                  </td>
                  <td className="p-3 text-green-400">{row.discount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Prices are shown in PKR and can change with promotions and events.
        </p>

        <div className="my-8">
          <Link
            to="/midasbuy/pk/buy/pubgm"
            className="inline-block bg-yellow-400 text-black font-bold px-6 py-3 rounded-lg hover:bg-yellow-300 transition-colors"
          >
            Buy PUBG UC in Pakistan
          </Link>
        </div>

        <h2 className="text-2xl font-bold mt-10 mb-3">How to top up PUBG UC in Pakistan</h2>
        <ol className="space-y-2 text-gray-300">
          {[
            "Open the Midasbuy PK store and enter your PUBG Mobile player ID.",
            "Pick a UC package from the price list above.",
            "Choose JazzCash, EasyPaisa, bank transfer or card at checkout.",
            "Complete the payment and receive UC on your PUBG ID within minutes.",
          ].map((step, i) => (
            <li key={i} className="flex gap-2">
              <Check className="w-5 h-5 text-green-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <h2 className="text-2xl font-bold mt-10 mb-3">Common questions</h2>
        <div className="space-y-4 text-gray-300">
          <div>
            <h3 className="font-semibold text-white">Where do I find my PUBG player ID?</h3>
            <p>Open PUBG Mobile, tap your profile picture, and copy the numeric ID shown under your name.</p>
          </div>
          <div>
            <h3 className="font-semibold text-white">How long does UC delivery take?</h3>
            <p>Most orders are delivered within a few minutes of a confirmed payment. Delayed orders can be tracked in your order centre.</p>
          </div>
          <div>
            <h3 className="font-semibold text-white">Which payment methods work in Pakistan?</h3>
            <p>JazzCash, EasyPaisa, bank transfer, and debit or credit cards are supported at checkout.</p>
          </div>
          <div>
            <h3 className="font-semibold text-white">Can I redeem a UC code here?</h3>
            <p>
              Yes — use the <Link to="/redeem" className="text-yellow-400 hover:underline">redeem page</Link> to enter a
              valid redeem code and receive the reward on your player ID.
            </p>
          </div>
        </div>

        <p className="text-gray-400 mt-10">
          More pages: <Link to="/midasbuy/pk/buy/pubgm" className="text-yellow-400 hover:underline">Midasbuy Pakistan store</Link>,{" "}
          <Link to="/faqs" className="text-yellow-400 hover:underline">FAQs</Link>,{" "}
          <Link to="/help-center" className="text-yellow-400 hover:underline">Help Center</Link>.
        </p>
      </main>

      <Footer />
    </div>
  );
};

export default PubgUcPricePakistanPage;
