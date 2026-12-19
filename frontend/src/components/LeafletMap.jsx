import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertCircle,
  Car,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  Search,
} from 'lucide-react';
import {
  buildGoogleMapsDirectionsUrl,
  fetchNearbyHospitals,
  fetchOsrmRoute,
  formatDistance,
  formatDuration,
  geocodeLocation,
} from '../lib/config';

const DEFAULT_CENTER = [28.6139, 77.209];

function createUserIcon() {
  return L.divIcon({
    className: '',
    html: '<div class="wt-user-pin" aria-label="Your live location"></div>',
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

function createHospitalIcon(selected) {
  return L.divIcon({
    className: '',
    html: `<div class="wt-hospital-pin${selected ? ' selected' : ''}">+</div>`,
    iconSize: selected ? [38, 38] : [30, 30],
    iconAnchor: selected ? [19, 19] : [15, 15],
    popupAnchor: [0, -18],
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default function LeafletMap({ isRed, initialEnvLocation }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);
  const routeLayerRef = useRef(null);

  const [query, setQuery] = useState('');
  const [origin, setOrigin] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);

  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);
  const [loadingHospitals, setLoadingHospitals] = useState(false);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [routeError, setRouteError] = useState('');

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const center =
      initialEnvLocation?.lat != null && initialEnvLocation?.lon != null
        ? [initialEnvLocation.lat, initialEnvLocation.lon]
        : DEFAULT_CENTER;

    const map = L.map(mapContainerRef.current, {
      center,
      zoom: 13,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const timer = setTimeout(() => map.invalidateSize(), 150);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      routeLayerRef.current = null;
    };
  }, [initialEnvLocation?.lat, initialEnvLocation?.lon]);

  const loadHospitals = useCallback(async (nextOrigin) => {
    setLoadingHospitals(true);
    setStatusError('');
    setRouteError('');
    setRouteInfo(null);
    setSelectedHospital(null);
    setHospitals([]);

    try {
      const results = await fetchNearbyHospitals(nextOrigin.lat, nextOrigin.lng, 5000);
      setHospitals(results);
      if (results.length > 0) {
        setSelectedHospital(results[0]);
      } else {
        setStatusError(
          'No hospitals or clinics found within 5 km on OpenStreetMap. Use Google Maps directions below.'
        );
      }
    } catch {
      setStatusError(
        'Overpass API could not be reached right now (rate limit or network issue). Use Google Maps Directions below.'
      );
    } finally {
      setLoadingHospitals(false);
    }
  }, []);

  useEffect(() => {
    const routeLayer = routeLayerRef.current;
    const map = mapRef.current;
    if (!routeLayer || !map) return;

    routeLayer.clearLayers();
    setRouteInfo(null);
    setRouteError('');

    if (!origin || !selectedHospital) return;

    let cancelled = false;
    setLoadingRoute(true);

    fetchOsrmRoute(origin, selectedHospital)
      .then((route) => {
        if (cancelled || !routeLayerRef.current || !mapRef.current) return;

        L.polyline(route.coordinates, {
          color: '#ffffff',
          weight: 9,
          opacity: 0.95,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(routeLayerRef.current);

        const roadLine = L.polyline(route.coordinates, {
          color: isRed ? '#e11d48' : '#0f766e',
          weight: 5,
          opacity: 0.95,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(routeLayerRef.current);

        setRouteInfo({
          distanceKm: route.distanceKm,
          durationSeconds: route.durationSeconds,
        });

        mapRef.current.fitBounds(roadLine.getBounds(), { padding: [52, 52], maxZoom: 15 });
      })
      .catch(() => {
        if (cancelled || !routeLayerRef.current || !mapRef.current) return;
        const straight = L.polyline(
          [
            [origin.lat, origin.lng],
            [selectedHospital.lat, selectedHospital.lng],
          ],
          { color: '#64748b', weight: 3, dashArray: '6 8' }
        ).addTo(routeLayerRef.current);
        mapRef.current.fitBounds(straight.getBounds(), { padding: [56, 56], maxZoom: 14 });
        setRouteError('OSRM live road route unavailable — dashed straight-line preview shown.');
      })
      .finally(() => {
        if (!cancelled) setLoadingRoute(false);
      });

    return () => {
      cancelled = true;
    };
  }, [origin, selectedHospital, isRed]);

  useEffect(() => {
    const markersLayer = markersLayerRef.current;
    const map = mapRef.current;
    if (!markersLayer || !map) return;

    markersLayer.clearLayers();

    if (origin) {
      L.marker([origin.lat, origin.lng], { icon: createUserIcon() })
        .bindPopup(
          `<div class="text-xs"><strong class="text-sky-700">Your Location</strong><br/>${escapeHtml(
            origin.label
          )}</div>`
        )
        .addTo(markersLayer);

      L.circle([origin.lat, origin.lng], {
        radius: 5000,
        color: '#0284c7',
        weight: 1.5,
        dashArray: '4 6',
        fillColor: '#38bdf8',
        fillOpacity: 0.06,
      }).addTo(markersLayer);

      if (hospitals.length === 0) {
        map.setView([origin.lat, origin.lng], 13);
      }
    }

    hospitals.forEach((h) => {
      const active = selectedHospital?.id === h.id;
      const marker = L.marker([h.lat, h.lng], {
        icon: createHospitalIcon(active),
        zIndexOffset: active ? 500 : 100,
      }).bindPopup(
        `<div class="text-xs leading-snug">
          <strong class="text-slate-900">${escapeHtml(h.name)}</strong><br/>
          <span class="text-slate-600">${escapeHtml(h.address)}</span><br/>
          <span class="font-semibold text-teal-700">${formatDistance(h.distanceKm)} away</span>
          ${h.emergency ? ' · <span class="font-bold text-rose-600">Emergency</span>' : ''}
        </div>`
      );
      marker.on('click', () => setSelectedHospital(h));
      marker.addTo(markersLayer);
    });
  }, [origin, hospitals, selectedHospital]);

  const handleUseLiveLocation = () => {
    if (!navigator.geolocation) {
      setStatusError('Geolocation is unavailable in this browser. Search a city or address instead.');
      return;
    }
    setLocating(true);
    setStatusError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextOrigin = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'My Live GPS Location',
        };
        setOrigin(nextOrigin);
        setQuery('My Live GPS Location');
        setLocating(false);
        loadHospitals(nextOrigin);
      },
      (err) => {
        setLocating(false);
        setStatusError(
          err.code === err.PERMISSION_DENIED
            ? 'GPS permission denied. Type a city, neighborhood, or postal code above.'
            : 'Could not lock onto GPS signal. Search a location manually above.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleManualSearch = async (e) => {
    e.preventDefault();
    if (!query.trim() || query.trim() === 'My Live GPS Location') return;
    setSearching(true);
    setStatusError('');
    try {
      const geo = await geocodeLocation(query);
      setOrigin(geo);
      loadHospitals(geo);
    } catch (err) {
      setStatusError(err.message || 'Location lookup failed.');
    } finally {
      setSearching(false);
    }
  };

  const googleMapsUrl = buildGoogleMapsDirectionsUrl(origin, selectedHospital);

  return (
    <div className="space-y-3">
      {/* Search + GPS controls */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <form onSubmit={handleManualSearch} className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <MapPin
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search neighborhood, city, or ZIP (Nominatim)..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-400/25 focus:outline-none dark:border-slate-600/80 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-amber-400 dark:focus:ring-amber-400/25"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !query.trim()}
            className="font-pixel pixel-btn inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-sky-400/60 bg-sky-100 px-3.5 py-2.5 text-[10px] text-sky-900 hover:bg-sky-200 disabled:cursor-not-allowed disabled:opacity-45 dark:border-sky-300/45 dark:bg-sky-500/20 dark:text-sky-100 dark:hover:bg-sky-500/30"
          >
            {searching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
            Find
          </button>
        </form>

        <button
          type="button"
          onClick={handleUseLiveLocation}
          disabled={locating}
          className={`font-pixel pixel-btn inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border px-4 py-2.5 text-[10px] font-bold disabled:cursor-not-allowed disabled:opacity-55 ${
            isRed
              ? 'border-rose-400 bg-rose-600 text-white hover:bg-rose-500'
              : 'border-amber-400 bg-amber-400 text-slate-950 hover:bg-amber-300 dark:bg-amber-500 dark:hover:bg-amber-400'
          }`}
        >
          {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Crosshair className="h-3.5 w-3.5" />}
          Live GPS
        </button>
      </div>

      {statusError && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-400/50 dark:bg-amber-950/60 dark:text-amber-100">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
          <span>{statusError}</span>
        </div>
      )}

      {routeError && (
        <div className="flex items-start gap-2 rounded-lg border border-slate-300 bg-slate-50 p-2.5 text-xs text-slate-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-300" />
          <span>{routeError}</span>
        </div>
      )}

      {/* Crisp z-10 Leaflet hospital map */}
      <div className="relative z-10 overflow-hidden rounded-xl border-2 border-sky-300/70 bg-slate-200 shadow-lg dark:border-amber-300/35">
        <div className="relative h-80 w-full sm:h-96">
          <div ref={mapContainerRef} className="h-full w-full" />

          {!origin && (
            <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center bg-slate-900/18 p-4 backdrop-blur-[1px]">
              <div className="rounded-xl border border-sky-300 bg-white/95 px-5 py-3.5 text-center shadow-xl dark:border-amber-300/50 dark:bg-slate-900/95">
                <Navigation className="mx-auto h-5 w-5 text-sky-600 dark:text-amber-300" />
                <p className="font-pixel mt-1.5 text-[11px] text-slate-900 dark:text-amber-200">
                  Live Hospital Map (5 km)
                </p>
                <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                  Tap &ldquo;Live GPS&rdquo; or search a city to load Overpass + OSRM route
                </p>
              </div>
            </div>
          )}

          {(loadingHospitals || loadingRoute) && (
            <div className="absolute top-3 right-3 z-[450] inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-lg dark:border-amber-300/50 dark:bg-slate-900/95 dark:text-amber-100">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-600 dark:text-amber-300" />
              {loadingHospitals ? 'Scanning 5 km...' : 'Drawing OSRM route...'}
            </div>
          )}

          {/* Floating Swiggy-style ETA & Hospital overlay card */}
          {selectedHospital && (
            <div className="absolute right-3 bottom-3 left-3 z-[450] rounded-xl border border-slate-200 bg-white/95 p-3.5 text-slate-900 shadow-2xl backdrop-blur-md dark:border-amber-300/45 dark:bg-slate-900/95 dark:text-slate-100 sm:left-auto sm:w-80">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full ${isRed ? 'bg-rose-500 animate-ping' : 'bg-amber-500 dark:bg-amber-400'}`}
                    />
                    <span className="font-pixel text-[9px] text-sky-700 dark:text-sky-300">
                      {isRed ? 'Emergency Route' : 'Safest Drive'}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-sm font-extrabold text-slate-900 dark:text-amber-100">
                    {selectedHospital.name}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-300">
                    {selectedHospital.address}
                  </p>
                </div>
                {routeInfo && (
                  <div
                    className={`shrink-0 rounded-lg px-2.5 py-1.5 text-center ${
                      isRed ? 'bg-rose-600 text-white' : 'bg-amber-400 text-slate-950'
                    }`}
                  >
                    <p className="text-xs font-extrabold leading-none">
                      {formatDuration(routeInfo.durationSeconds)}
                    </p>
                    <p className="mt-0.5 text-[10px] font-semibold opacity-90">
                      {formatDistance(routeInfo.distanceKm)}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-200 pt-2.5 dark:border-slate-700/80">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  <Car className="h-3.5 w-3.5 text-sky-600 dark:text-sky-300" />
                  {routeInfo ? 'OSRM Road Route' : `${formatDistance(selectedHospital.distanceKm)} away`}
                </span>
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-pixel inline-flex items-center gap-1 rounded-md border border-sky-400/50 bg-sky-100 px-2.5 py-1 text-[9px] text-sky-900 hover:bg-sky-200 dark:border-sky-300/40 dark:bg-sky-500/20 dark:text-sky-100 dark:hover:bg-sky-500/35"
                >
                  Google Maps
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Nearby hospital picker */}
      {hospitals.length > 0 && (
        <div>
          <p className="font-pixel mb-2 text-[10px] text-slate-500 dark:text-slate-400">
            Hospitals &amp; Clinics Within 5 km ({hospitals.length})
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {hospitals.map((h) => {
              const active = selectedHospital?.id === h.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setSelectedHospital(h)}
                  className={`flex items-start justify-between gap-2 rounded-lg border p-3 text-left transition ${
                    active
                      ? isRed
                        ? 'border-rose-400 bg-rose-50 ring-1 ring-rose-400/35 dark:bg-rose-950/60'
                        : 'border-amber-400 bg-amber-50 ring-1 ring-amber-400/35 dark:border-amber-300 dark:bg-amber-950/45'
                      : 'border-slate-200 bg-white hover:border-sky-400 dark:border-slate-700/80 dark:bg-slate-900/75 dark:hover:border-sky-400/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                        {h.name}
                      </span>
                      {h.emergency && (
                        <span className="font-pixel rounded bg-rose-600 px-1.5 py-0.5 text-[8px] text-white">
                          ER
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {h.address}
                    </p>
                    {h.phone && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-sky-700 dark:text-sky-300">
                        <Phone className="h-3 w-3" />
                        {h.phone}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:border-slate-600 dark:bg-slate-800 dark:text-amber-200">
                    {formatDistance(h.distanceKm)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!selectedHospital && (
        <div className="flex justify-end">
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-pixel inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[10px] text-sky-800 hover:border-amber-400 dark:border-slate-600 dark:bg-slate-900 dark:text-sky-200 dark:hover:border-amber-300/50 dark:hover:text-amber-100"
          >
            Fallback: Google Maps Search
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
    </div>
  );
}
