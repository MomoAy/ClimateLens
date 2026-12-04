
"use client";

import { climateData } from "../data/climateData";

export default function CSVExport() {
  const downloadCSV = () => {
    const headers = ["Country", "Temperature (C)", "Annual Rainfall (mm)"];

    const rows = climateData.map((item) => [
      item.country,
      item.temperature,
      item.rainfall,
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "climate-data.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold text-[#183b32]">
        Download Climate Data
      </h2>

      <p className="mt-2 text-sm text-gray-500">
        Export the country climate information as a CSV file.
      </p>

      <button
        onClick={downloadCSV}
        className="mt-5 rounded-xl bg-[#176b52] px-6 py-3 font-semibold text-white hover:bg-[#12563f]"
      >
        Download CSV
      </button>

      <p className="mt-3 text-xs text-amber-700">
        Sample data for interface testing only, not verified climate observations.
      </p>
    </div>
  );
}
