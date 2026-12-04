"use client";

import { useState } from "react";
import { Series, fetchApi, yearOf } from "../lib/api";
import { CountrySelect, IndicatorSelect, useCatalog } from "./Pickers";
import { ErrorBox, Loading } from "./Status";

export default function CSVExport() {
  const [country, setCountry] = useState("FRA");
  const [indicator, setIndicator] = useState("co2");
  const [downloading, setDownloading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const catalog = useCatalog();

  if (catalog.loading) return <Loading />;
  if (catalog.error) return <ErrorBox message={catalog.error} />;

  async function downloadCSV() {
    setDownloading(true);
    setError(null);
    setMessage(null);
    try {
      const series = await fetchApi<Series>(`/series?${new URLSearchParams({ country, indicator })}`);
      if (series.points.length === 0) {
        setMessage("No data for this country and indicator: nothing to export.");
        return;
      }
      const lines = [
        `country,indicator,year,value,unit`,
        ...series.points.map(
          (p) => `${series.country},${series.indicator},${yearOf(p.period)},${p.value},"${series.unit}"`
        ),
      ];
      const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `climatelens_${series.indicator}_${series.country}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      setMessage(`${series.points.length} rows exported.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <CountrySelect label="Country" value={country} onChange={setCountry} countries={catalog.countries} />
        <IndicatorSelect value={indicator} onChange={setIndicator} indicators={catalog.indicators} />
      </div>

      <button
        onClick={downloadCSV}
        disabled={downloading}
        className="rounded-xl bg-[#176b52] px-6 py-3 font-semibold text-white hover:bg-[#12563f] disabled:opacity-50"
      >
        {downloading ? "Preparing..." : "Download CSV"}
      </button>

      {message && <p className="text-sm text-emerald-700">{message}</p>}
      {error && <ErrorBox message={error} />}
      <p className="text-xs text-gray-400">
        Columns: country, indicator, year, value, unit. Sources: Our World in Data (CC BY 4.0), NASA GISTEMP.
      </p>
    </div>
  );
}
