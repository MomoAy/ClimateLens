
import WorldMapLoader from "../components/WorldMapLoader";

export default function MapPage() {
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-10">
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-emerald-700">
          GEOGRAPHICAL VISUALIZATION
        </p>

        <h1 className="text-4xl font-bold text-[#183b32]">
          World Map
        </h1>

        <p className="mt-3 text-gray-600">
          Explore geographical climate information and discover
          climate patterns across different countries.
        </p>
      </div>

      <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm md:p-8">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-[#183b32]">
            Global Climate Map
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Explore the countries available in the climate dataset.
          </p>
        </div>

        <WorldMapLoader />
      </section>
    </div>
  );
}
