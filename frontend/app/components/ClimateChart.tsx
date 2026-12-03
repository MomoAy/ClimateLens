
"use client";

import { useState } from "react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const monthlyData = [
  { month: "Jan", temperature: 2, rainfall: 36 },
  { month: "Feb", temperature: 3, rainfall: 48 },
  { month: "Mar", temperature: 7, rainfall: 43 },
  { month: "Apr", temperature: 12, rainfall: 60 },
  { month: "May", temperature: 17, rainfall: 55 },
  { month: "Jun", temperature: 21, rainfall: 72 },
  { month: "Jul", temperature: 23, rainfall: 66 },
  { month: "Aug", temperature: 22, rainfall: 82 },
  { month: "Sep", temperature: 17, rainfall: 69 },
  { month: "Oct", temperature: 12, rainfall: 56 },
  { month: "Nov", temperature: 7, rainfall: 44 },
  { month: "Dec", temperature: 3, rainfall: 39 },
];

export default function ClimateChart() {
  const [showTemperature, setShowTemperature] = useState(true);
  const [showRainfall, setShowRainfall] = useState(true);

  return (
    <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-[#183b32]">
          Climate Trends
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Explore monthly temperature and rainfall patterns
        </p>
      </div>

      <div className="mb-5 flex flex-wrap gap-3">
        <button
          onClick={() => setShowTemperature(!showTemperature)}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            showTemperature
              ? "bg-orange-100 text-orange-800"
              : "bg-gray-100 text-gray-500"
          }`}
        >
          {showTemperature ? "✓ " : ""}Temperature
        </button>

        <button
          onClick={() => setShowRainfall(!showRainfall)}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            showRainfall
              ? "bg-sky-100 text-sky-800"
              : "bg-gray-100 text-gray-500"
          }`}
        >
          {showRainfall ? "✓ " : ""}Rainfall
        </button>
      </div>

      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={monthlyData}
            margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5eee9" />

            <XAxis
              dataKey="month"
              tick={{ fill: "#64748b", fontSize: 12 }}
            />

            {showTemperature && (
              <YAxis
                yAxisId="temperature"
                tick={{ fill: "#64748b", fontSize: 12 }}
                label={{
                  value: "Temperature (°C)",
                  angle: -90,
                  position: "insideLeft",
                  fill: "#64748b",
                }}
              />
            )}

            {showRainfall && (
              <YAxis
                yAxisId="rainfall"
                orientation="right"
                tick={{ fill: "#64748b", fontSize: 12 }}
                label={{
                  value: "Rainfall (mm)",
                  angle: 90,
                  position: "insideRight",
                  fill: "#64748b",
                }}
              />
            )}

            <Tooltip />
            <Legend />

            {showTemperature && (
              <Line
                yAxisId="temperature"
                type="monotone"
                dataKey="temperature"
                name="Temperature (°C)"
                stroke="#e07842"
                strokeWidth={3}
                dot={{ r: 4 }}
                activeDot={{ r: 7 }}
              />
            )}

            {showRainfall && (
              <Line
                yAxisId="rainfall"
                type="monotone"
                dataKey="rainfall"
                name="Rainfall (mm)"
                stroke="#2686bd"
                strokeWidth={3}
                dot={{ r: 4 }}
                activeDot={{ r: 7 }}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {!showTemperature && !showRainfall && (
        <p className="mt-3 text-center text-sm text-gray-500">
          Select a measurement above to display the chart.
        </p>
      )}

      <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
        Illustrative demo data for interface development only. These values are not verified climate observations.
      </p>
    </div>
  );
}
