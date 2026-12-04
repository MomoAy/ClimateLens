"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { MapData, useApi } from "../lib/api";
import { formatValue, NO_DATA, quantileBreaks, STEPS } from "./mapScale";
import { useCatalog } from "./Pickers";
import { Empty, ErrorBox, Loading } from "./Status";

// Indicators available per country (temperature_anomaly is world-only).
const MAP_INDICATORS = ["co2", "co2_per_capita"];
const MIN_YEAR = 1950;
const MAX_YEAR = 2024;

// Leaflet needs `window`: load the map in the browser only.
const ChoroplethMap = dynamic(() => import("./ChoroplethMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[460px] items-center justify-center rounded-xl bg-gray-50 text-sm text-gray-500">
      Loading world map...
    </div>
  ),
});

/** Light to dark emerald, by share of the maximum value. */
function shade(ratio: number) {
  return STEPS[Math.min(STEPS.length - 1, Math.floor(ratio * STEPS.length))];
}

export default function CountryRanking() {
  const [indicator, setIndicator] = useState("co2");
  const [year, setYear] = useState(2022);
  const catalog = useCatalog();
  const map = useApi<MapData>(`/map?${new URLSearchParams({ indicator, year: String(year) })}`);

  // While the next year loads, keep the previous table on screen (dimmed):
  // the bars then slide to their new length instead of the table blinking.
  const shown = map.data ?? map.latest;
  const names = new Map(catalog.countries.map((c) => [c.code, c.name]));
  const values = [...(shown?.values ?? [])].sort((a, b) => b.value - a.value);
  const max = values[0]?.value ?? 1;
  const unit = shown?.unit ?? "";

  // Stable between renders: the map only restyles when the data changes.
  const byCode = useMemo(() => new Map((shown?.values ?? []).map((v) => [v.country, v.value])), [shown]);
  const breaks = useMemo(() => quantileBreaks([...byCode.values()]), [byCode]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-gray-700">Indicator</span>
          <select
            value={indicator}
            onChange={(e) => setIndicator(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-[#183b32] outline-none focus:border-emerald-600"
          >
            {catalog.indicators
              .filter((i) => MAP_INDICATORS.includes(i.code))
              .map((i) => (
                <option key={i.code} value={i.code}>
                  {i.name} ({i.unit})
                </option>
              ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-gray-700">
            Year: <strong className="text-emerald-700">{year}</strong>
          </span>
          <input
            type="range"
            min={MIN_YEAR}
            max={MAX_YEAR}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="mt-3 w-full accent-emerald-600"
          />
        </label>
      </div>

      {((map.loading && !shown) || catalog.loading) && <Loading />}
      {map.error && <ErrorBox message={map.error} />}
      {catalog.error && <ErrorBox message={catalog.error} />}
      {map.data && values.length === 0 && <Empty message={`No country data for ${year}.`} />}

      {values.length > 0 && !catalog.loading && (
        <div className={`space-y-6 transition-opacity duration-300 ${map.loading ? "opacity-60" : "opacity-100"}`}>
          <ChoroplethMap values={byCode} breaks={breaks} unit={unit} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-600">
            <span className="font-medium">{unit}</span>
            {STEPS.map((color, i) => (
              <span key={color} className="flex items-center gap-1.5">
                <span className="h-3 w-5 rounded-sm" style={{ backgroundColor: color }} />
                {i === 0 ? `< ${formatValue(breaks[0])}` : `≥ ${formatValue(breaks[i - 1])}`}
              </span>
            ))}
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-5 rounded-sm" style={{ backgroundColor: NO_DATA }} />
              No data
            </span>
          </div>
          <p className="text-xs text-gray-400">
            Each color holds one eighth of the countries. Borders: Natural Earth (public domain).
          </p>
          <p className="text-sm text-gray-500">
            {values.length} countries in {shown?.year}, sorted by value ({unit})
          </p>
          <div className="max-h-[560px] overflow-y-auto rounded-xl border border-emerald-100">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-emerald-50 text-xs uppercase tracking-wide text-emerald-800">
                <tr>
                  <th className="w-12 p-3">#</th>
                  <th className="p-3">Country</th>
                  <th className="w-1/2 p-3">Value</th>
                </tr>
              </thead>
              <tbody>
                {values.map((v, index) => {
                  const ratio = max > 0 ? v.value / max : 0;
                  return (
                    <tr key={v.country} className="border-t border-gray-100 transition-colors hover:bg-emerald-50/50">
                      <td className="p-3 text-gray-400">{index + 1}</td>
                      <td className="p-3 font-medium text-[#183b32]">{names.get(v.country) ?? v.country}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <div className="h-3 flex-1 rounded-full bg-gray-100">
                            <div
                              className="h-3 rounded-full transition-[width,background-color] duration-500 ease-out"
                              style={{ width: `${Math.max(ratio * 100, 0.5)}%`, backgroundColor: shade(ratio) }}
                            />
                          </div>
                          <span className="w-24 text-right font-mono text-xs text-gray-600">
                            {formatValue(v.value)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
