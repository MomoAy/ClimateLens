
import CountryComparison from "../components/CountryComparison";

export default function ComparePage() {
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-10">
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-emerald-700">
          COMPARATIVE ANALYSIS
        </p>

        <h1 className="text-4xl font-bold text-[#183b32]">
          Country Comparison
        </h1>

        <p className="mt-3 text-gray-600">
          Compare climate indicators across different countries
          and understand their differences.
        </p>
      </div>

      <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm md:p-8">
        <h2 className="mb-2 text-xl font-bold text-[#183b32]">
          Compare Countries
        </h2>

        <p className="mb-6 text-sm text-gray-500">
          Select countries and explore their climate data side by side.
        </p>

        <CountryComparison />
      </section>
    </div>
  );
}
