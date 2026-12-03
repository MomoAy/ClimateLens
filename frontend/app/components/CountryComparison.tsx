
"use client";

import { useState } from "react";
import { climateData } from "../data/climateData";

export default function CountryComparison() {
  const [country1, setCountry1] = useState("Latvia");
  const [country2, setCountry2] = useState("India");

  const first = climateData.find(
    (item) => item.country === country1
  );

  const second = climateData.find(
    (item) => item.country === country2
  );

  return (
    <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold text-[#183b32]">
        Compare Countries
      </h2>

      <p className="mt-2 text-sm text-gray-500">
        Compare temperature and rainfall between two countries.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            First country
          </label>

          <select
            value={country1}
            onChange={(e) => setCountry1(e.target.value)}
            className="w-full rounded-xl border border-gray-200 p-3 text-sm"
          >
            {climateData.map((item) => (
              <option key={item.country} value={item.country}>
                {item.country}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Second country
          </label>

          <select
            value={country2}
            onChange={(e) => setCountry2(e.target.value)}
            className="w-full rounded-xl border border-gray-200 p-3 text-sm"
          >
            {climateData.map((item) => (
              <option key={item.country} value={item.country}>
                {item.country}
              </option>
            ))}
          </select>
        </div>
      </div>

      {first && second && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="p-3">Climate indicator</th>
                <th className="p-3">{first.country}</th>
                <th className="p-3">{second.country}</th>
              </tr>
            </thead>

            <tbody>
              <tr className="border-b border-gray-100">
                <td className="p-3 font-medium">Temperature</td>
                <td className="p-3">{first.temperature} °C</td>
                <td className="p-3">{second.temperature} °C</td>
              </tr>

              <tr>
                <td className="p-3 font-medium">Annual rainfall</td>
                <td className="p-3">{first.rainfall} mm</td>
                <td className="p-3">{second.rainfall} mm</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
        Illustrative sample data only. Not verified climate observations.
      </p>
    </div>
  );
}
