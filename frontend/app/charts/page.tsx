
import ClimateChart from "../components/ClimateChart";

export default function ChartsPage() {
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-10">
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-emerald-700">
          DATA VISUALIZATION
        </p>

        <h1 className="text-4xl font-bold text-[#183b32]">
          Climate Charts
        </h1>

        <p className="mt-3 text-gray-600">
          Explore climate patterns and understand changes in temperature
          and other climate indicators over time.
        </p>
      </div>

      <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm md:p-8">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-[#183b32]">
            Historical Climate Trends
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Annual data from Our World in Data and NASA GISTEMP, served by the ClimateLens API
          </p>
        </div>

        <ClimateChart />
      </section>
    </div>
  );
}
