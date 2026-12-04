
import DocumentSearch from "../components/DocumentSearch";

export default function SearchPage() {
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-10">
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-emerald-700">
          CLIMATE INFORMATION
        </p>

        <h1 className="text-4xl font-bold text-[#183b32]">
          Climate Search
        </h1>

        <p className="mt-3 text-gray-600">
          Search 166 Wikipedia articles about climate, split into
          about 6,000 passages, by keywords, by meaning, or both.
        </p>
      </div>

      <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm md:p-8">
        <h2 className="mb-2 text-xl font-bold text-[#183b32]">
          Search Climate Articles
        </h2>

        <p className="mb-6 text-sm text-gray-500">
          Hybrid mode combines keyword and semantic rankings (Reciprocal Rank Fusion).
        </p>

        <DocumentSearch />
      </section>
    </div>
  );
}
