import { NextRequest, NextResponse } from 'next/server';
import {
  isValidIndiaCoordinate,
  searchDirectoryLocations,
  INDIAN_LOCATION_DIRECTORY,
} from '@/lib/location';
import { calculateHaversineDistanceKm } from '@/lib/calculations/transport';

export const dynamic = 'force-dynamic';

interface GeocodeResult {
  label_en: string;
  label_hi: string;
  state: string;
  district: string;
  lat: number;
  lng: number;
  source: 'verified_directory' | 'nominatim_osm' | 'nearest_hub_fallback';
}

// Lightweight in-memory server cache to avoid repeated Nominatim requests
const geocodeCache = new Map<string, { expiresAt: number; results: GeocodeResult[] }>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim();
    const latParam = searchParams.get('lat');
    const lngParam = searchParams.get('lng');

    // Mode A: Reverse Geocode (for GPS privacy-safe area display)
    if (latParam !== null && lngParam !== null) {
      const lat = Number(latParam);
      const lng = Number(lngParam);

      if (!isValidIndiaCoordinate(lat, lng)) {
        return NextResponse.json(
          {
            success: false,
            error: 'Coordinates are outside India service bounds (Lat 6–38, Lng 68–98).',
          },
          { status: 400 }
        );
      }

      // Check cache using coarse 0.05-degree (~5km) grid bucket for privacy & rate-limiting
      const cacheKey = `rev:${lat.toFixed(2)},${lng.toFixed(2)}`;
      const cached = geocodeCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return NextResponse.json({ success: true, results: cached.results, cached: true });
      }

      // Try Nominatim reverse geocode with short timeout
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        const revUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
          lat.toFixed(4)
        )}&lon=${encodeURIComponent(lng.toFixed(4))}&zoom=10&addressdetails=1`;

        const res = await fetch(revUrl, {
          headers: {
            'User-Agent': 'MandiHouse-AgriTech/1.0 (https://github.com/Rajputshubham07/Mandi-House)',
            Accept: 'application/json',
          },
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          const addr = data.address || {};
          const town = addr.city || addr.town || addr.village || addr.county || addr.state_district || 'Your Area';
          const district = (addr.state_district || addr.county || town).replace(/\s+District$/i, '');
          const state = addr.state || 'India';
          const label = `${town}, ${state}`;

          const result: GeocodeResult = {
            label_en: label,
            label_hi: label,
            state,
            district,
            lat,
            lng,
            source: 'nominatim_osm',
          };

          geocodeCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, results: [result] });
          return NextResponse.json({ success: true, results: [result] });
        }
      } catch {
        // Graceful fallback to nearest directory hub label if offline
      }

      // Offline fallback: find nearest known district hub name without altering actual GPS lat/lng
      let nearest = INDIAN_LOCATION_DIRECTORY[0];
      let minDist = Infinity;
      for (const loc of INDIAN_LOCATION_DIRECTORY) {
        const d = calculateHaversineDistanceKm(lat, lng, loc.lat, loc.lng);
        if (d < minDist) {
          minDist = d;
          nearest = loc;
        }
      }

      const fallbackResult: GeocodeResult = {
        label_en: minDist <= 80 ? `Near ${nearest.district}, ${nearest.state}` : `Detected Area (${nearest.state} region)`,
        label_hi: minDist <= 80 ? `${nearest.district}, ${nearest.state} के पास` : `आपका वर्तमान क्षेत्र (${nearest.state})`,
        state: nearest.state,
        district: nearest.district,
        lat,
        lng,
        source: 'nearest_hub_fallback',
      };

      return NextResponse.json({ success: true, results: [fallbackResult] });
    }

    // Mode B: Forward Search (Village / Town / District / State)
    if (!q || q.length < 2) {
      return NextResponse.json(
        { success: false, error: 'Please enter at least 2 characters to search a location.' },
        { status: 400 }
      );
    }

    const cacheKey = `fwd:${q.toLowerCase()}`;
    const cached = geocodeCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json({ success: true, results: cached.results, cached: true });
    }

    // 1. Instant local verified directory match
    const localMatches: GeocodeResult[] = searchDirectoryLocations(q).map((loc) => ({
      label_en: loc.label_en,
      label_hi: loc.label_hi,
      state: loc.state,
      district: loc.district,
      lat: loc.lat,
      lng: loc.lng,
      source: 'verified_directory',
    }));

    // If strong local match found, return immediately without external call
    if (localMatches.length > 0 && localMatches.some((m) => m.district.toLowerCase() === q.toLowerCase())) {
      geocodeCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, results: localMatches });
      return NextResponse.json({ success: true, results: localMatches });
    }

    // 2. Query OpenStreetMap Nominatim (India-only) for villages / towns / tehsils
    let remoteMatches: GeocodeResult[] = [];
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      const searchUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&addressdetails=1&limit=5&q=${encodeURIComponent(
        q
      )}`;

      const res = await fetch(searchUrl, {
        headers: {
          'User-Agent': 'MandiHouse-AgriTech/1.0 (https://github.com/Rajputshubham07/Mandi-House)',
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const items = await res.json();
        if (Array.isArray(items)) {
          remoteMatches = items
            .map((item: any) => {
              const lat = Number(item.lat);
              const lng = Number(item.lon);
              if (!isValidIndiaCoordinate(lat, lng)) return null;
              const addr = item.address || {};
              const place = addr.city || addr.town || addr.village || addr.county || item.name || q;
              const district = (addr.state_district || addr.county || place).replace(/\s+District$/i, '');
              const state = addr.state || 'India';
              const label = `${place}, ${state}`;
              return {
                label_en: label,
                label_hi: label,
                state,
                district,
                lat: Math.round(lat * 10000) / 10000,
                lng: Math.round(lng * 10000) / 10000,
                source: 'nominatim_osm' as const,
              };
            })
            .filter(Boolean) as GeocodeResult[];
        }
      }
    } catch {
      // Fallback gracefully to local directory matches if offline
    }

    // Deduplicate combined results
    const combined: GeocodeResult[] = [...localMatches];
    for (const rm of remoteMatches) {
      const duplicate = combined.some(
        (existing) =>
          existing.label_en.toLowerCase() === rm.label_en.toLowerCase() ||
          calculateHaversineDistanceKm(existing.lat, existing.lng, rm.lat, rm.lng) < 5
      );
      if (!duplicate) {
        combined.push(rm);
      }
    }

    const finalResults = combined.slice(0, 6);
    geocodeCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, results: finalResults });

    return NextResponse.json({
      success: true,
      results: finalResults,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Location lookup failed' },
      { status: 500 }
    );
  }
}
