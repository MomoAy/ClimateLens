
"use client";

import dynamic from "next/dynamic";

const WorldMap = dynamic(() => import("./WorldMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] items-center justify-center rounded-xl bg-gray-100">
      Loading world map...
    </div>
  ),
});

export default function WorldMapLoader() {
  return <WorldMap />;
}
