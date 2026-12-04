"use client";

import type { Feature, FeatureCollection } from "geojson";
import type { Layer, Path, PathOptions } from "leaflet";
import { useEffect, useMemo, useRef, useState } from "react";
import { GeoJSON, MapContainer } from "react-leaflet";
import { colorOf, formatValue } from "./mapScale";

// Country borders: Natural Earth 1:110m (public domain), trimmed to
// { code: ISO3, name } and served by Next from public/.
const GEO_URL = "/countries.geo.json";
let geoPromise: Promise<FeatureCollection> | null = null;
function loadGeo() {
  geoPromise ??= fetch(GEO_URL).then((r) => r.json());
  return geoPromise;
}

type Props = {
  values: Map<string, number>;
  breaks: number[];
  unit: string;
};

export default function ChoroplethMap({ values, breaks, unit }: Props) {
  const [geo, setGeo] = useState<FeatureCollection | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadGeo().then((data) => {
      if (!cancelled) setGeo(data);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // A new function when the data changes: react-leaflet then calls setStyle,
  // and the CSS transition on `fill` fades each country to its new color.
  const style = useMemo(
    () =>
      (feature?: Feature): PathOptions => ({
        fillColor: colorOf(values.get(feature?.properties?.code), breaks),
        fillOpacity: 1,
        color: "#ffffff",
        weight: 0.6,
      }),
    [values, breaks],
  );

  // Leaflet handlers are bound once per country: they read the current data
  // through refs, updated after each render.
  const current = useRef({ values, unit, style });
  useEffect(() => {
    current.current = { values, unit, style };
  }, [values, unit, style]);

  const onEachFeature = (feature: Feature, layer: Layer) => {
    const { code, name } = feature.properties as { code: string; name: string };
    layer.bindTooltip(() => {
      const value = current.current.values.get(code);
      return `<strong>${name}</strong><br/>${
        value === undefined ? "No data" : `${formatValue(value)} ${current.current.unit}`
      }`;
    }, { sticky: true });
    layer.on({
      mouseover: () => (layer as Path).setStyle({ weight: 2, color: "#183b32" }),
      mouseout: () => (layer as Path).setStyle(current.current.style(feature)),
    });
  };

  return (
    <div className="h-[460px] w-full overflow-hidden rounded-xl border border-emerald-100 [&_path]:transition-[fill] [&_path]:duration-500">
      {geo ? (
        <MapContainer
          center={[25, 10]}
          zoom={2}
          minZoom={1}
          maxBounds={[[-70, -200], [90, 200]]}
          scrollWheelZoom={false}
          attributionControl={false}
          style={{ height: "100%", width: "100%", background: "#f0f7f3" }}
        >
          <GeoJSON data={geo} style={style} onEachFeature={onEachFeature} />
        </MapContainer>
      ) : (
        <div className="flex h-full items-center justify-center bg-gray-50 text-sm text-gray-500">
          Loading world map...
        </div>
      )}
    </div>
  );
}
