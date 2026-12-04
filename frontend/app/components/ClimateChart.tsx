"use client";

import { useState } from "react";
import {
  CartesianGrid,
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

export default function ClimateChart() {
  const [country, setCountry] = useState("FRA");
  const [indicator, setIndicator] = useState("co2");
  const catalog = useCatalog();
  const series = useApi<Series>(
    `/series?${new URLSearchParams({ country, indicator })}`
  );

  if (catalog.loading) return <Loading />;
  if (catalog.error) return <ErrorBox message={catalog.error} />;

  const data = series.data?.points.map((p) => ({ year: yearOf(p.period), value: p.value })) ?? [];
  const unit = series.data?.unit ?? "";
  const indicatorName = catalog.indicators.find((i) => i.code === indicator)?.name ?? indicator;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <CountrySelect label="Country" value={country} onChange={setCountry} countries={catalog.countries} />
        <IndicatorSelect value={indicator} onChange={setIndicator} indicators={catalog.indicators} />
      </div>

      {series.loading && <Loading />}
      {series.error && <ErrorBox message={series.error} />}
      {series.data && data.length === 0 && <Empty message={<NoDataHint indicator={indicator} />} />}

      {data.length > 0 && (
        <>
          <p className="text-sm text-gray-500">
            {indicatorName}, {data[0].year}–{data[data.length - 1].year} ({data.length} years)
          </p>
          <div className="h-96 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5eee9" />
                <XAxis dataKey="year" type="number" domain={["dataMin", "dataMax"]} tick={{ fill: "#64748b", fontSize: 12 }} />
                <YAxis
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  label={{ value: unit, angle: -90, position: "insideLeft", fill: "#64748b", fontSize: 12 }}
                />
                <Tooltip formatter={(value) => [`${Number(value).toLocaleString()} ${unit}`, indicatorName]} />
                <Line type="monotone" dataKey="value" stroke="#059669" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-gray-400">
            Source: {catalog.indicators.find((i) => i.code === indicator)?.source}
          </p>
        </>
      )}
    </div>
  );
}
