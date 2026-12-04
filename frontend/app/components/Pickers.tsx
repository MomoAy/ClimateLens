"use client";

import { Country, Indicator, useApi } from "../lib/api";

const selectClass =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-[#183b32] outline-none focus:border-emerald-600";

export function useCatalog() {
  const countries = useApi<Country[]>("/countries");
  const indicators = useApi<Indicator[]>("/indicators");
  return {
    countries: countries.data ?? [],
    indicators: indicators.data ?? [],
    loading: countries.loading || indicators.loading,
    error: countries.error ?? indicators.error,
  };
}

export function CountrySelect({
  label,
  value,
  onChange,
  countries,
}: {
  label: string;
  value: string;
  onChange: (code: string) => void;
  countries: Country[];
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-gray-700">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={selectClass}>
        {countries.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name}
            {c.kind !== "country" ? ` (${c.kind})` : ""}
          </option>
        ))}
      </select>
    </label>
  );
}

export function IndicatorSelect({
  value,
  onChange,
  indicators,
}: {
  value: string;
  onChange: (code: string) => void;
  indicators: Indicator[];
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-gray-700">Indicator</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={selectClass}>
        {indicators.map((i) => (
          <option key={i.code} value={i.code}>
            {i.name} ({i.unit})
          </option>
        ))}
      </select>
    </label>
  );
}

export function NoDataHint({ indicator }: { indicator: string }) {
  return (
    <>
      No data for this country and indicator.
      {indicator === "temperature_anomaly" && " The temperature anomaly is only available for World."}
    </>
  );
}
