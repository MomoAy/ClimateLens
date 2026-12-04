"use client";

import { FormEvent, useState } from "react";
import { SearchResult, fetchApi } from "../lib/api";
import { Empty, ErrorBox, Loading } from "./Status";

type Mode = "hybrid" | "keyword" | "semantic";

const MODES: { value: Mode; label: string; help: string }[] = [
  { value: "hybrid", label: "Hybrid", help: "Keywords + meaning (recommended)" },
  { value: "keyword", label: "Keyword", help: "Exact words, PostgreSQL full-text" },
  { value: "semantic", label: "Semantic", help: "Meaning, sentence embeddings" },
];

const EXAMPLES = ["drought Europe", "precipitation deficit", "\"sea level rise\"", "ice melting at the poles"];

/**
 * The API wraps matched words in <mark>...</mark>. Everything else is plain
 * text: with a capturing split, odd indexes are the highlighted words, and
 * React escapes every piece.
 */
function Headline({ text }: { text: string }) {
  const parts = text.split(/<mark>([\s\S]*?)<\/mark>/);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <mark key={index} className="rounded bg-emerald-100 px-0.5 font-semibold text-emerald-900">
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </>
  );
}

export default function DocumentSearch() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<Mode>("hybrid");
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [searched, setSearched] = useState<{ query: string; mode: Mode } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runSearch(q: string, m: Mode) {
    const trimmed = q.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ q: trimmed, mode: m, k: "10" });
      setResults(await fetchApi<SearchResult[]>(`/search?${params}`));
      setSearched({ query: trimmed, mode: m });
    } catch (e) {
      setResults(null);
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    runSearch(query, mode);
  }

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search climate articles, e.g. drought Europe or "sea level rise"'
            className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="rounded-xl bg-[#176b52] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#12563f] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Searching..." : "Search"}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              title={m.help}
              onClick={() => {
                setMode(m.value);
                if (searched) runSearch(query, m.value);
              }}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                mode === m.value
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-gray-100 text-gray-500 hover:bg-gray-200"
              }`}
            >
              {mode === m.value ? "✓ " : ""}
              {m.label}
            </button>
          ))}
          <span className="self-center text-xs text-gray-400">
            {MODES.find((m) => m.value === mode)?.help}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
          Try:
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setQuery(example);
                runSearch(example, mode);
              }}
              className="rounded-full border border-emerald-100 px-3 py-1 text-emerald-800 hover:bg-emerald-50"
            >
              {example}
            </button>
          ))}
        </div>
      </form>

      {loading && <Loading label="Searching the Wikipedia corpus..." />}
      {!loading && error && <ErrorBox message={error} />}
      {!loading && !error && results !== null && results.length === 0 && (
        <Empty message={`No passage matches "${searched?.query}" in ${searched?.mode} mode.`} />
      )}

      {!loading && !error && results !== null && results.length > 0 && (
        <div className="space-y-4">
          <p className="text-sm text-gray-500">
            {results.length} passages for <strong>&quot;{searched?.query}&quot;</strong> ({searched?.mode} mode)
          </p>
          <ol className="space-y-4">
            {results.map((result, index) => (
              <li
                key={result.chunk_id}
                className="rounded-xl border border-emerald-100 bg-white p-5 shadow-sm transition hover:border-emerald-300"
              >
                <div className="flex items-start justify-between gap-4">
                  <a
                    href={result.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#183b32] hover:text-emerald-700 hover:underline"
                  >
                    {index + 1}. {result.document_title} ↗
                  </a>
                  <span className="shrink-0 rounded-lg bg-emerald-50 px-2 py-1 font-mono text-xs text-emerald-800">
                    score {result.score.toFixed(3)}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-gray-600">
                  <Headline text={result.headline} />
                </p>
              </li>
            ))}
          </ol>
          <p className="text-xs text-gray-400">
            Texts from Wikipedia, CC BY-SA 4.0. Scores are only comparable within one search.
          </p>
        </div>
      )}
    </div>
  );
}
