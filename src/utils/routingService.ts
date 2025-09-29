/**
 * Routing service built on the public OSRM demo server.
 *
 * OSRM (Open Source Routing Machine) provides routing using OpenStreetMap data and
 * offers a public demo endpoint at https://router.project-osrm.org that can be used
 * for low-volume applications without an API key. The service has no guarantees on
 * uptime or rate limits, but it is completely free and sufficient for lightweight
 * hobby projects.
 */

export interface RouteResult {
  coordinates: [number, number][]; // array of [lat, lng]
  distance: number; // meters
  duration: number; // seconds
  raw?: unknown; // raw response for debugging
}

export interface RouteOptions {
  /** OSRM base URL. Defaults to https://router.project-osrm.org */
  baseUrl?: string;
  /** Routing profile. Defaults to 'foot'. */
  profile?: 'foot' | 'bike' | 'car';
  /** Additional query parameters appended to the request. */
  extraParams?: Record<string, string | number | boolean | undefined>;
  /** Request timeout in milliseconds. Defaults to 10s. */
  timeoutMs?: number;
}

type EnvRecord = Record<string, string | undefined>;

const DEFAULT_BASE_URL = 'https://router.project-osrm.org';
const DEFAULT_PROFILE = 'foot';
const DEFAULT_QUERY: Record<string, string> = {
  overview: 'full',
  steps: 'false',
  geometries: 'geojson',
  alternatives: 'false',
  annotations: 'distance,duration'
};

function getImportMetaEnv(): EnvRecord {
  if (typeof import.meta !== 'undefined') {
    const meta = import.meta as unknown as { env?: EnvRecord };
    return meta.env ?? {};
  }
  return {};
}

function normalizeBase(base: string | undefined): string {
  if (!base) return DEFAULT_BASE_URL;
  return base.endsWith('/') ? base.slice(0, -1) : base;
}

function buildQuery(extra: RouteOptions['extraParams']): string {
  const params = new URLSearchParams(DEFAULT_QUERY);
  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      if (value === undefined || value === null) continue;
      params.set(key, String(value));
    }
  }
  return params.toString();
}

function toLonLat(location: [number, number]): [number, number] {
  return [location[1], location[0]];
}

function toLatLngPairs(coordinates: [number, number][]): [number, number][] {
  return coordinates.map(([lon, lat]) => [lat, lon]);
}

async function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function getWalkingRoute(
  from: [number, number],
  to: [number, number],
  options: RouteOptions = {}
): Promise<RouteResult> {
  const env = getImportMetaEnv();
  const baseUrl = normalizeBase(options.baseUrl ?? env.VITE_OSRM_BASE_URL);
  const profile = options.profile ?? DEFAULT_PROFILE;
  const timeoutMs = typeof options.timeoutMs === 'number' ? options.timeoutMs : 10000;

  const [fromLon, fromLat] = toLonLat(from);
  const [toLon, toLat] = toLonLat(to);
  const coordinatePart = `${fromLon},${fromLat};${toLon},${toLat}`;
  const query = buildQuery(options.extraParams);
  const url = `${baseUrl}/route/v1/${profile}/${coordinatePart}?${query}`;

  const response = await fetchWithTimeout(
    url,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json'
      }
    },
    timeoutMs
  );

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '<no-body>');
    throw new Error(`OSRM request failed with status ${response.status}: ${errorBody}`);
  }

  const data = await response.json();
  const route = Array.isArray(data.routes) ? data.routes[0] : null;

  if (!route) {
    throw new Error('OSRM response did not include a route.');
  }

  const geometry = route.geometry ?? {};
  const coordsLngLat: [number, number][] = Array.isArray(geometry.coordinates) ? geometry.coordinates : [];

  if (coordsLngLat.length === 0) {
    throw new Error('OSRM route contains no geometry coordinates.');
  }

  const coordinates = toLatLngPairs(coordsLngLat);
  const distance = typeof route.distance === 'number' ? route.distance : NaN;
  const duration = typeof route.duration === 'number' ? route.duration : NaN;

  if (!Number.isFinite(distance) || !Number.isFinite(duration)) {
    throw new Error('OSRM route is missing distance/duration metadata.');
  }

  return {
    coordinates,
    distance,
    duration,
    raw: data
  };
}