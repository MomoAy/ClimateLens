
"use client";

import { useState } from "react";
import { climateData } from "../data/climateData";

const countries = [
  "Latvia",
  "India",
  "France",
  "Germany",
  "United States",
  "United Kingdom",
  "Japan",
  "Brazil",
  "Australia",
  "Canada",
];

export default function CountrySearch() {
  const [search, setSearch] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("");

  const filteredCountries = countries.filter((country) =>
    country.toLowerCase().includes(search.toLowerCase())
  );

  const selectedData = climateData.find(
    (item) => item.country === selectedCountry
  );

  return (
    <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold text-[#183b32]">
        Search Countries
      </h2>

      <p className="mt-2 text-sm text-gray-500">
        Find a country to explore its climate information.
      </p>

      <input
        type="text"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setSelectedCountry("");
        }}
        placeholder="Type a country name..."
        className="mt-5 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
      />

      <div className="mt-4 space-y-2">
        {filteredCountries.length > 0 ? (
          filteredCountries.map((country) => (
            <button
              key={country}
              onClick={() => {
                setSelectedCountry(country);
                setSearch(country);
              }}
              className="block w-full rounded-lg bg-gray-50 px-4 py-3 text-left text-sm font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-800"
            >
              {country}
            </button>
          ))
        ) : (
          <p className="py-3 text-sm text-gray-500">
            No countries found.
          </p>
        )}
      </div>

      {selectedCountry && (
        <div className="mt-6 rounded-xl border border-emerald-100 bg-emerald-50 p-5">
          <h3 className="text-lg font-bold text-[#183b32]">
            {selectedCountry}
          </h3>

          {selectedData ? (
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-white p-4">
                <p className="text-sm text-gray-500">Temperature</p>
                <p className="mt-1 text-2xl font-bold text-[#176b52]">
                  {selectedData.temperature} °C
                </p>
              </div>

              <div className="rounded-lg bg-white p-4">
                <p className="text-sm text-gray-500">Annual Rainfall</p>
                <p className="mt-1 text-2xl font-bold text-[#176b52]">
                  {selectedData.rainfall} mm
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-gray-600">
              Climate data is not available for this country yet.
            </p>
          )}
        </div>
      )}

      <p className="mt-4 text-xs text-amber-700">
        Sample data for interface testing only, not verified climate observations.
      </p>
    </div>
  );
}
