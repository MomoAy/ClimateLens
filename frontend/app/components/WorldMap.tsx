
"use client";

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
} from "react-leaflet";

import { climateData } from "../data/climateData";

const locations = [
  { country: "Latvia", position: [56.9496, 24.1052] as [number, number] },
  { country: "India", position: [28.6139, 77.2090] as [number, number] },
  { country: "France", position: [48.8566, 2.3522] as [number, number] },
  { country: "Germany", position: [52.5200, 13.4050] as [number, number] },
  { country: "Japan", position: [35.6762, 139.6503] as [number, number] },
];

export default function WorldMap() {
  return (
    <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold text-[#183b32]">
        Explore the World
      </h2>

      <p className="mt-2 mb-5 text-sm text-gray-500">
        Click a country marker to explore its climate information.
      </p>

      <div className="h-[420px] w-full overflow-hidden rounded-xl">
        <MapContainer
          center={[25, 15]}
          zoom={3}
          scrollWheelZoom={false}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
  attribution="Tiles &copy; Esri"
  url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
/>

          {locations.map((location) => {
            const data = climateData.find(
              (item) => item.country === location.country
            );

            return (
              <CircleMarker
                key={location.country}
                center={location.position}
                radius={8}
                pathOptions={{
                  color: "#176b52",
                  fillColor: "#26866a",
                  fillOpacity: 0.8,
                }}
              >
                <Popup>
                  <div className="min-w-[150px]">
                    <h3 className="font-bold text-[#183b32]">
                      {location.country}
                    </h3>

                    {data ? (
                      <div className="mt-2 space-y-1 text-sm">
                        <p>
                          Temperature: <strong>{data.temperature} °C</strong>
                        </p>
                        <p>
                          Annual Rainfall: <strong>{data.rainfall} mm</strong>
                        </p>
                      </div>
                    ) : (
                      <p className="mt-2 text-sm">
                        Climate data not available.
                      </p>
                    )}
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      <p className="mt-3 text-xs text-amber-700">
        Sample climate values for interface testing only, not verified climate observations.
      </p>
    </div>
  );
}
