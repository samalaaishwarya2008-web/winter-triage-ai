export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:8000';

export const MEDICAL_DISCLAIMER =
  'WinterTriage AI combines a scikit-learn RandomForestClassifier trained on synthetic respiratory profiles with deterministic triage rules for educational wellness guidance. It is not a medical diagnosis—always consult a qualified clinician or emergency services for urgent concerns.';

// Symptom chip UI definitions matching exact backend model feature keys.
export const SYMPTOM_CHIPS = [
  { id: 'sore_throat', label: 'Sore Throat', redFlag: false },
  { id: 'mild_fever', label: 'Mild Fever', redFlag: false },
  { id: 'high_fever', label: 'High Fever >3 days', redFlag: false, yellowFlag: true },
  { id: 'dry_cough', label: 'Dry Cough', redFlag: false },
  { id: 'wet_cough', label: 'Wet Cough', redFlag: false },
  { id: 'body_ache', label: 'Body Ache', redFlag: false },
  { id: 'runny_nose', label: 'Runny Nose', redFlag: false },
  { id: 'nasal_congestion', label: 'Nasal Congestion', redFlag: false },
  { id: 'fatigue', label: 'Fatigue', redFlag: false },
  { id: 'headache', label: 'Headache', redFlag: false },
  { id: 'chest_tightness', label: 'Chest Tightness', redFlag: true },
  { id: 'trouble_breathing', label: 'Trouble Breathing', redFlag: true },
];

export const EXISTING_CONDITIONS = [
  { id: 'none', label: 'None', hint: 'Standard risk' },
  { id: 'asthma', label: 'Asthma', hint: 'YELLOW caution' },
  { id: 'diabetes', label: 'Diabetes', hint: 'YELLOW caution' },
];

export const TIER_STYLES = {
  GREEN: {
    badge: 'GREEN · Self-Care',
    accentBg: 'bg-emerald-50/92 dark:bg-emerald-950/75 backdrop-blur-md',
    accentBorder: 'border-emerald-300 dark:border-emerald-400/55',
    accentText: 'text-emerald-900 dark:text-emerald-200',
    badgeBg: 'bg-emerald-600 dark:bg-emerald-500',
    badgeText: 'text-white dark:text-slate-950',
    ring: 'ring-emerald-500/20 dark:ring-emerald-400/25',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
    pill: 'bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-400/40',
  },
  YELLOW: {
    badge: 'YELLOW · Book Visit / Telehealth',
    accentBg: 'bg-amber-50/92 dark:bg-amber-950/75 backdrop-blur-md',
    accentBorder: 'border-amber-300 dark:border-amber-400/60',
    accentText: 'text-amber-950 dark:text-amber-200',
    badgeBg: 'bg-amber-500 dark:bg-amber-400',
    badgeText: 'text-slate-950',
    ring: 'ring-amber-500/20 dark:ring-amber-400/25',
    dot: 'bg-amber-500 dark:bg-amber-400',
    pill: 'bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/40',
  },
  RED: {
    badge: 'RED · Emergency Override',
    accentBg: 'bg-rose-50/95 dark:bg-rose-950/80 backdrop-blur-md',
    accentBorder: 'border-rose-300 dark:border-rose-400/70',
    accentText: 'text-rose-950 dark:text-rose-200',
    badgeBg: 'bg-rose-600 dark:bg-rose-500',
    badgeText: 'text-white',
    ring: 'ring-rose-500/25 dark:ring-rose-500/30',
    dot: 'bg-rose-600 dark:bg-rose-400',
    pill: 'bg-rose-100 text-rose-900 border border-rose-300 dark:bg-rose-500/20 dark:text-rose-200 dark:border-rose-400/45',
  },
};

// =========================================================================
// Real OpenStreetMap / Overpass / Nominatim / OSRM network helpers (5 km)
// =========================================================================

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

export function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function formatDistance(km) {
  if (!Number.isFinite(km)) return '—';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export function formatDuration(seconds) {
  if (!Number.isFinite(seconds)) return '—';
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

export async function fetchNearbyHospitals(lat, lng, radiusMeters = 5000) {
  const query = `[out:json][timeout:15];
(
  node["amenity"="hospital"](around:${radiusMeters},${lat},${lng});
  way["amenity"="hospital"](around:${radiusMeters},${lat},${lng});
  relation["amenity"="hospital"](around:${radiusMeters},${lat},${lng});
  node["amenity"="clinic"](around:${radiusMeters},${lat},${lng});
  way["amenity"="clinic"](around:${radiusMeters},${lat},${lng});
);
out center 25;`;

  let lastError = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 14000);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`Overpass API returned HTTP ${res.status}`);
      const json = await res.json();
      const elements = Array.isArray(json?.elements) ? json.elements : [];
      const seen = new Set();
      const parsed = [];

      for (const el of elements) {
        const elLat = el.lat ?? el.center?.lat;
        const elLng = el.lon ?? el.center?.lon;
        if (typeof elLat !== 'number' || typeof elLng !== 'number') continue;
        const tags = el.tags || {};
        const name =
          tags.name ||
          tags['name:en'] ||
          (tags.amenity === 'hospital' ? 'Hospital' : 'Medical Clinic');
        const key = `${name.toLowerCase()}-${elLat.toFixed(3)}-${elLng.toFixed(3)}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const addressParts = [
          tags['addr:housenumber'],
          tags['addr:street'],
          tags['addr:city'] || tags['addr:suburb'],
        ].filter(Boolean);

        parsed.push({
          id: `${el.type}-${el.id}`,
          name,
          amenity: tags.amenity || 'hospital',
          emergency: tags.emergency === 'yes',
          phone: tags.phone || tags['contact:phone'] || null,
          address:
            addressParts.join(', ') ||
            (tags.amenity === 'hospital' ? 'Hospital facility' : 'Medical clinic'),
          lat: elLat,
          lng: elLng,
          distanceKm: haversineKm(lat, lng, elLat, elLng),
        });
      }

      return parsed
        .sort((a, b) => {
          if (a.amenity === 'hospital' && b.amenity !== 'hospital' && a.distanceKm < b.distanceKm + 1) {
            return -1;
          }
          if (b.amenity === 'hospital' && a.amenity !== 'hospital' && b.distanceKm < a.distanceKm + 1) {
            return 1;
          }
          return a.distanceKm - b.distanceKm;
        })
        .slice(0, 10);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Unable to reach Overpass API.');
}

export async function geocodeLocation(query) {
  const trimmed = (query || '').trim();
  if (!trimmed) throw new Error('Enter a city, neighborhood, or postal code.');

  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(trimmed)}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Nominatim lookup failed (HTTP ${res.status}).`);
  const results = await res.json();
  if (!Array.isArray(results) || results.length === 0) {
    throw new Error('Location not found on OpenStreetMap. Try a city or postal code.');
  }
  return {
    lat: parseFloat(results[0].lat),
    lng: parseFloat(results[0].lon),
    label: results[0].display_name,
  };
}

export async function fetchOsrmRoute(origin, destination) {
  const coords = `${origin.lng},${origin.lat};${destination.lng},${destination.lat}`;
  const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`OSRM returned HTTP ${res.status}`);
    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route?.geometry?.coordinates?.length) {
      throw new Error('No drivable road route returned.');
    }
    return {
      coordinates: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      distanceKm: route.distance / 1000,
      durationSeconds: route.duration,
    };
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

export function buildGoogleMapsDirectionsUrl(origin, destination) {
  if (origin && destination) {
    return `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&travelmode=driving`;
  }
  if (origin) {
    return `https://www.google.com/maps/search/hospital+near+${origin.lat},${origin.lng}`;
  }
  return 'https://www.google.com/maps/search/nearest+hospital';
}
