
import CSVExport from "../components/CSVExport";

export default function ExportPage() {
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-10">
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-emerald-700">
          DATA MANAGEMENT
        </p>

        <h1 className="text-4xl font-bold text-[#183b32]">
          Data Export
        </h1>

        <p className="mt-3 text-gray-600">
          Export climate information and download available
          datasets for further analysis.
        </p>
      </div>

      <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm md:p-8">
        <h2 className="mb-2 text-xl font-bold text-[#183b32]">
          Download Climate Data
        </h2>

        <p className="mb-6 text-sm text-gray-500">
          Export your available climate data in CSV format.
        </p>

        <CSVExport />
      </section>
    </div>
  );
}
