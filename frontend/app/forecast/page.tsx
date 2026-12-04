
"use client";

import { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const forecastData: Record<
  string,
  { month: string; temperature: number; rainfall: number }[]
> = {
  Latvia: [
    { month: "Jan", temperature: -2, rainfall: 42 },
    { month: "Feb", temperature: 0, rainfall: 38 },
    { month: "Mar", temperature: 4, rainfall: 40 },
    { month: "Apr", temperature: 9, rainfall: 45 },
    { month: "May", temperature: 15, rainfall: 55 },
    { month: "Jun", temperature: 19, rainfall: 70 },
    { month: "Jul", temperature: 21, rainfall: 75 },
    { month: "Aug", temperature: 20, rainfall: 78 },
    { month: "Sep", temperature: 15, rainfall: 65 },
    { month: "Oct", temperature: 9, rainfall: 60 },
    { month: "Nov", temperature: 4, rainfall: 55 },
    { month: "Dec", temperature: 0, rainfall: 48 },
  ],
  India: [
    { month: "Jan", temperature: 20, rainfall: 15 },
    { month: "Feb", temperature: 23, rainfall: 20 },
    { month: "Mar", temperature: 28, rainfall: 25 },
    { month: "Apr", temperature: 33, rainfall: 30 },
    { month: "May", temperature: 36, rainfall: 55 },
    { month: "Jun", temperature: 32, rainfall: 180 },
    { month: "Jul", temperature: 29, rainfall: 290 },
    { month: "Aug", temperature: 28, rainfall: 260 },
    { month: "Sep", temperature: 28, rainfall: 170 },
    { month: "Oct", temperature: 27, rainfall: 80 },
    { month: "Nov", temperature: 24, rainfall: 30 },
    { month: "Dec", temperature: 21, rainfall: 15 },
  ],
  France: [
    { month: "Jan", temperature: 5, rainfall: 55 },
    { month: "Feb", temperature: 6, rainfall: 48 },
    { month: "Mar", temperature: 9, rainfall: 52 },
    { month: "Apr", temperature: 12, rainfall: 55 },
    { month: "May", temperature: 16, rainfall: 65 },
    { month: "Jun", temperature: 20, rainfall: 60 },
    { month: "Jul", temperature: 23, rainfall: 55 },
    { month: "Aug", temperature: 22, rainfall: 60 },
    { month: "Sep", temperature: 19, rainfall: 58 },
    { month: "Oct", temperature: 14, rainfall: 65 },
    { month: "Nov", temperature: 9, rainfall: 60 },
    { month: "Dec", temperature: 6, rainfall: 58 },
  ],
};

export default function ForecastPage() {
  const [selectedCountry, setSelectedCountry] = useState("Latvia");

  const data = forecastData[selectedCountry];
  const averageTemperature =
    data.reduce((sum, item) => sum + item.temperature, 0) / data.length;
  const totalRainfall = data.reduce(
    (sum, item) => sum + item.rainfall,
    0
  );

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-8">
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-emerald-700">
          CLIMATE PREDICTION
        </p>

        <h1 className="text-4xl font-bold text-[#183b32]">
          Climate Forecasts
        </h1>

        <p className="mt-3 max-w-2xl text-gray-600">
          Explore illustrative future climate trends for different
          countries through temperature and rainfall visualizations.
        </p>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
        <div>
          <h2 className="font-semibold text-[#183b32]">
            Select a country
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Choose a country to explore its sample forecast.
          </p>
        </div>

        <select
          value={selectedCountry}
          onChange={(e) => setSelectedCountry(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-[#183b32] outline-none focus:border-emerald-600"
        >
          {Object.keys(forecastData).map((country) => (
            <option key={country} value={country}>
              {country}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-semibold text-amber-800">
          Illustrative sample data — not actual model predictions
        </p>
        <p className="mt-1 text-sm text-amber-700">
          These values are for frontend demonstration only. They will
          be replaced with predictions from the project's forecasting
          model when the backend integration is ready.
        </p>
      </div>

      <div className="mb-6 grid gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">Selected country</p>
          <h3 className="mt-2 text-2xl font-bold text-[#183b32]">
            {selectedCountry}
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Sample forecast overview
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">
            Average temperature
          </p>
          <h3 className="mt-2 text-3xl font-bold text-emerald-700">
            {averageTemperature.toFixed(1)}°C
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Average across 12 sample months
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">
            Total rainfall
          </p>
          <h3 className="mt-2 text-3xl font-bold text-blue-700">
            {totalRainfall} mm
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Sum of sample monthly values
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[#183b32]">
            Temperature Forecast
          </h2>
          <p className="mb-5 mt-1 text-sm text-gray-500">
            Monthly sample temperature (°C)
          </p>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="temperature"
                  name="Temperature"
                  stroke="#059669"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[#183b32]">
            Rainfall Forecast
          </h2>
          <p className="mb-5 mt-1 text-sm text-gray-500">
            Monthly sample rainfall (mm)
          </p>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="rainfall"
                  name="Rainfall"
                  stroke="#2563eb"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
