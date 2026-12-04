"use client";

import { useEffect, useState } from "react";

// ---- Types: the JSON contract of backend/api/README.md ----

export interface Country {
  code: string;
  name: string;
  kind: "country" | "region" | "world";
  continent: string | null;
}

export interface Indicator {
  code: string;
  name: string;
  unit: string;
  frequency: string;
  description: string | null;
  source: string;
}

export interface Point {
  period: string; // ISO date, e.g. "2020-01-01"
  value: number;
}

export interface Series {
  country: string;
  indicator: string;
  unit: string;
  points: Point[];
}

export interface MapData {
  indicator: string;
  year: number;
  unit: string;
  values: { country: string; value: number }[];
}

export interface SearchResult {
  chunk_id: number;
  document_title: string;
  url: string;
  text: string;
  headline: string;
  score: number;
}

export interface Forecast {
  country: string;
  indicator: string;
  unit: string;
  generated_at: string;
  history: Point[];
  forecasts: { lstm: Point[]; linear: Point[] };
  test_metrics: Record<string, { mae: number; rmse: number }>;
}

// ---- Fetching ----

export async function fetchApi<T>(path: string): Promise<T> {
  const response = await fetch(`/api${path}`);
  if (!response.ok) {
    let detail = `${response.status} ${response.statusText}`;
    try {
      const body = await response.json();
      if (typeof body.detail === "string") detail = body.detail;
    } catch {
      // not JSON: keep the status text
    }
    throw new Error(detail);
  }
  return response.json() as Promise<T>;
}

export function yearOf(period: string): number {
  return Number(period.slice(0, 4));
}

/** Fetch `path` whenever it changes; `null` means "nothing to fetch yet". */
export function useApi<T>(path: string | null) {
  // Result of the last finished request, tagged with its path: while it does
  // not match the current path, the current request is still loading.
  const [state, setState] = useState<{ path: string | null; data: T | null; error: string | null }>({
    path: null,
    data: null,
    error: null,
  });

  useEffect(() => {
    if (path === null) return;
    let cancelled = false;
    fetchApi<T>(path)
      .then((data) => {
        if (!cancelled) setState({ path, data, error: null });
      })
      .catch((error: Error) => {
        if (!cancelled) setState({ path, data: null, error: error.message });
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  const current = path !== null && state.path === path;
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: path !== null && !current,
    // Last data received, even for an older path: lets a page keep showing it
    // while the next request loads, instead of flashing a loading box.
    latest: state.data,
  };
}
