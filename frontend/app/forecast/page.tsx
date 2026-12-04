"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ErrorBox, Loading } from "../components/Status";
import { Forecast, Point, useApi, yearOf } from "../lib/api";

type Row = { year: number; history?: number; lstm?: number; linear?: number };

/** One row per year; both forecasts start from the last observed point so the lines connect. */
function toRows(forecast: Forecast): Row[] {
  const rows = new Map<number, Row>();
  const put = (points: Point[], key: "history" | "lstm" | "linear") => {
    for (const p of points) {
      const year = yearOf(p.period);
      rows.set(year, { ...(rows.get(year) ?? { year }), [key]: p.value });
    }
  };
  put(forecast.history, "history");
  put(forecast.forecasts.lstm, "lstm");
  put(forecast.forecasts.linear, "linear");

  const last = forecast.history[forecast.history.length - 1];
  if (last) {
    const row = rows.get(yearOf(last.period))!;
    row.lstm = last.value;
    row.linear = last.value;
  }
  return [...rows.values()].sort((a, b) => a.year - b.year);
}

export default function ForecastPage() {
  const forecast = useApi<Forecast>("/forecast?country=OWID_WRL&indicator=temperature_anomaly");
  const rows = forecast.data ? toRows(forecast.data) : [];
  const lastYear = forecast.data ? yearOf(forecast.data.history[forecast.data.history.length - 1].period) : 0;
  const lstmEnd = forecast.data?.forecasts.lstm.at(-1);
  const unit = forecast.data?.unit ?? "°C";

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-8">
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-emerald-700">
          CLIMATE PREDICTION
        </p>

        <h1 className="text-4xl font-bold text-[#183b32]">Climate Forecasts</h1>

        <p className="mt-3 max-w-2xl text-gray-600">
          Global surface temperature anomaly (NASA GISTEMP, relative to 1951–1980),
          with a 10-year forecast from a small LSTM and from a linear trend.
        </p>
      </div>

      <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-semibold text-amber-800">Model forecast for a class project, not a climate projection</p>
        <p className="mt-1 text-sm text-amber-700">
          The models only see past temperatures: no emissions scenario, no physics. Dashed lines are model outputs.
        </p>
      </div>

      {forecast.loading && <Loading />}
      {forecast.error && <ErrorBox message={forecast.error} />}

      {forecast.data && (
        <>
          <div className="mb-6 grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
              <p className="text-sm text-gray-500">Last observed year</p>
              <h3 className="mt-2 text-3xl font-bold text-[#183b32]">{lastYear}</h3>
              <p className="mt-2 text-sm text-gray-500">
                Anomaly: {forecast.data.history.at(-1)?.value.toFixed(2)} {unit}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
              <p className="text-sm text-gray-500">LSTM forecast for {lstmEnd ? yearOf(lstmEnd.period) : ""}</p>
              <h3 className="mt-2 text-3xl font-bold text-emerald-700">
                {lstmEnd?.value.toFixed(2)} {unit}
              </h3>
              <p className="mt-2 text-sm text-gray-500">Recursive, one year at a time</p>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
              <p className="text-sm text-gray-500">Generated</p>
              <h3 className="mt-2 text-xl font-bold text-[#183b32]">
                {new Date(forecast.data.generated_at).toLocaleDateString()}
              </h3>
              <p className="mt-2 text-sm text-gray-500">by python -m ml</p>
            </div>
          </div>

          <section className="mb-6 rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#183b32]">Temperature anomaly, 1880–{rows.at(-1)?.year}</h2>
            <p className="mb-5 mt-1 text-sm text-gray-500">Observed (solid) and forecast (dashed), in {unit}</p>
            <div className="h-96">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rows} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5eee9" />
                  <XAxis dataKey="year" type="number" domain={["dataMin", "dataMax"]} tick={{ fill: "#64748b", fontSize: 12 }} />
                  <YAxis tick={{ fill: "#64748b", fontSize: 12 }} />
                  <Tooltip formatter={(value) => `${Number(value).toFixed(2)} ${unit}`} />
                  <Legend />
                  <ReferenceLine x={lastYear} stroke="#94a3b8" strokeDasharray="2 4" />
                  <Line dataKey="history" name="Observed" stroke="#183b32" strokeWidth={2} dot={false} connectNulls={false} />
                  <Line dataKey="lstm" name="LSTM forecast" stroke="#059669" strokeWidth={2.5} strokeDasharray="6 4" dot={false} />
                  <Line dataKey="linear" name="Linear trend forecast" stroke="#e07842" strokeWidth={2.5} strokeDasharray="6 4" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#183b32]">Model errors on 2011–2025</h2>
            <p className="mb-4 mt-1 text-sm text-gray-500">Trained on years up to 2010, scored on the test years ({unit})</p>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase tracking-wide text-emerald-800">
                  <th className="p-3">Model</th>
                  <th className="p-3 text-right">MAE</th>
                  <th className="p-3 text-right">RMSE</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(forecast.data.test_metrics).map(([model, m]) => (
                  <tr key={model} className="border-b border-gray-100">
                    <td className="p-3 font-medium">{model}</td>
                    <td className="p-3 text-right font-mono">{m.mae.toFixed(3)}</td>
                    <td className="p-3 text-right font-mono">{m.rmse.toFixed(3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
