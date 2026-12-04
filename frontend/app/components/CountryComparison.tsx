"use client";

import { useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Series, useApi, yearOf } from "../lib/api";
import { CountrySelect, IndicatorSelect, NoDataHint, useCatalog } from "./Pickers";
import { Empty, ErrorBox, Loading } from "./Status";

function seriesPath(country: string, indicator: string) {
  return `/series?${new URLSearchParams({ country, indicator })}`;
}

export default function CountryComparison() {
  const [first, setFirst] = useState("FRA");
  const [second, setSecond] = useState("IND");
  const [indicator, setIndicator] = useState("co2_per_capita");
  const catalog = useCatalog();
  const a = useApi<Series>(seriesPath(first, indicator));
  const b = useApi<Series>(seriesPath(second, indicator));

  if (catalog.loading) return <Loading />;
  if (catalog.error) return <ErrorBox message={catalog.error} />;

  const name = (code: string) => catalog.countries.find((c) => c.code === code)?.name ?? code;
  const rows = new Map<number, { year: number; a?: number; b?: number }>();
  for (const p of a.data?.points ?? []) rows.set(yearOf(p.period), { year: yearOf(p.period), a: p.value });
  for (const p of b.data?.points ?? []) {
    const year = yearOf(p.period);
    rows.set(year, { ...(rows.get(year) ?? { year }), b: p.value });
  }
  const data = [...rows.values()].sort((x, y) => x.year - y.year);
  const unit = a.data?.unit ?? b.data?.unit ?? "";
  const latest = (s: Series | null) => s?.points.at(-1);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <CountrySelect label="First country" value={first} onChange={setFirst} countries={catalog.countries} />
        <CountrySelect label="Second country" value={second} onChange={setSecond} countries={catalog.countries} />
        <IndicatorSelect value={indicator} onChange={setIndicator} indicators={catalog.indicators} />
      </div>

      {(a.loading || b.loading) && <Loading />}
      {(a.error || b.error) && <ErrorBox message={(a.error ?? b.error)!} />}
      {a.data && b.data && data.length === 0 && <Empty message={<NoDataHint indicator={indicator} />} />}

      {data.length > 0 && !a.loading && !b.loading && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { code: first, series: a.data, color: "text-emerald-700" },
              { code: second, series: b.data, color: "text-orange-600" },
            ].map(({ code, series, color }) => (
              <div key={code} className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                <p className="text-sm text-gray-500">{name(code)}, latest value</p>
                <p className={`mt-1 text-2xl font-bold ${color}`}>
                  {latest(series) ? `${latest(series)!.value.toLocaleString()} ${unit}` : "no data"}
                </p>
                {latest(series) && <p className="text-xs text-gray-400">{yearOf(latest(series)!.period)}</p>}
              </div>
            ))}
          </div>
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5eee9" />
                <XAxis dataKey="year" type="number" domain={["dataMin", "dataMax"]} tick={{ fill: "#64748b", fontSize: 12 }} />
                <YAxis tick={{ fill: "#64748b", fontSize: 12 }} />
                <Tooltip formatter={(value) => `${Number(value).toLocaleString()} ${unit}`} />
                <Legend />
                <Line dataKey="a" name={name(first)} stroke="#059669" strokeWidth={2.5} dot={false} />
                <Line dataKey="b" name={name(second)} stroke="#e07842" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
