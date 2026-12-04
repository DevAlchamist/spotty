'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  Compass,
  Crosshair,
  Layers,
  MapPin,
  Minus,
  Navigation,
  Plus,
  RotateCw,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  CinemaAvailabilityLevel,
  MovieCinemaMapNode,
  TheaterFitTier,
} from '@/types';

interface CinemaMap3DProps {
  cinemas: MovieCinemaMapNode[];
  userCenter: { lat: number; lng: number };
  selectedCinemaId: string | null;
  hoveredCinemaId: string | null;
  onSelectCinema: (cinema: MovieCinemaMapNode | null) => void;
  onHoverCinema: (cinema: MovieCinemaMapNode | null) => void;
  onViewportIdle?: (viewport: { lat: number; lng: number; zoom: number }) => void;
  viewportStatusLabel?: string | null;
  isLoading?: boolean;
  error?: string | null;
}

const AVAILABILITY_COLORS: Record<
  CinemaAvailabilityLevel,
  { hex: string; shortLabel: string }
> = {
  GREEN: { hex: '#22c55e', shortLabel: 'OPEN' },
  YELLOW: { hex: '#eab308', shortLabel: 'FEW' },
  RED: { hex: '#ef4444', shortLabel: 'FULL' },
  GREY: { hex: '#71717a', shortLabel: 'N/A' },
};

export const FIT_THEME: Record<
  TheaterFitTier,
  {
    borderHex: string;
    glowRgba: string;
    spireHex: string;
    cardGradientStyle: string;
    pillGradientClass: string;
    label: string;
    shortTag: string;
  }
> = {
  PERFECT_FIT: {
    borderHex: '#22c55e',
    glowRgba: 'rgba(34, 197, 94, 0.35)',
    spireHex: '#4ade80',
    cardGradientStyle:
      'linear-gradient(135deg, rgba(16, 185, 129, 0.24) 0%, rgba(132, 204, 22, 0.14) 48%, rgba(11, 14, 15, 0.86) 100%)',
    pillGradientClass:
      'bg-gradient-to-r from-emerald-500/20 via-lime-400/15 to-emerald-950/50 border-emerald-400/50 text-emerald-200',
    label: 'NEAR YOU • PERFECT MATCH',
    shortTag: 'PERFECT FIT',
  },
  MODERATE_FIT: {
    borderHex: '#f59e0b',
    glowRgba: 'rgba(245, 158, 11, 0.34)',
    spireHex: '#fbbf24',
    cardGradientStyle:
      'linear-gradient(135deg, rgba(245, 158, 11, 0.25) 0%, rgba(251, 146, 60, 0.18) 50%, rgba(17, 14, 10, 0.86) 100%)',
    pillGradientClass:
      'bg-gradient-to-r from-amber-400/20 via-orange-400/15 to-amber-950/50 border-amber-400/50 text-amber-200',
    label: 'MODERATE FIT / DISTANCE',
    shortTag: 'MODERATE FIT',
  },
  POOR_FIT: {
    borderHex: '#ef4444',
    glowRgba: 'rgba(239, 68, 68, 0.34)',
    spireHex: '#fb7185',
    cardGradientStyle:
      'linear-gradient(135deg, rgba(239, 68, 68, 0.26) 0%, rgba(249, 115, 22, 0.18) 50%, rgba(18, 11, 11, 0.86) 100%)',
    pillGradientClass:
      'bg-gradient-to-r from-red-500/20 via-orange-500/20 to-red-950/50 border-red-400/50 text-red-200',
    label: 'FAR / OUTSIDE PREFERENCES',
    shortTag: 'LOW MATCH',
  },
};

function makeOffsetRectRing(
  lng: number,
  lat: number,
  halfWidthMeters: number,
  halfHeightMeters: number,
  offsetEastMeters = 0,
  offsetNorthMeters = 0
): [number, number][] {
  const latScale = 1 / 111320;
  const lngScale = 1 / (111320 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const cLng = lng + offsetEastMeters * lngScale;
  const cLat = lat + offsetNorthMeters * latScale;
  const dLng = halfWidthMeters * lngScale;
  const dLat = halfHeightMeters * latScale;
  return [
    [cLng - dLng, cLat - dLat],
    [cLng + dLng, cLat - dLat],
    [cLng + dLng, cLat + dLat],
    [cLng - dLng, cLat + dLat],
    [cLng - dLng, cLat - dLat],
  ];
}

function buildCinemaGeoJson(
  cinemas: MovieCinemaMapNode[],
  selectedCinemaId: string | null,
  hoveredCinemaId: string | null
) {
  const buildingFeatures: any[] = [];
  const glowFeatures: any[] = [];

  for (const cinema of cinemas) {
    if (typeof cinema.lat !== 'number' || typeof cinema.lng !== 'number') continue;
    const isSelected = cinema.cinemaId === selectedCinemaId;
    const isHovered = cinema.cinemaId === hoveredCinemaId;
    const fitTheme = FIT_THEME[cinema.fitTier] || FIT_THEME.MODERATE_FIT;
    const availPalette =
      AVAILABILITY_COLORS[cinema.availabilityLevel] || AVAILABILITY_COLORS.GREY;

    const scale = isSelected ? 1.25 : isHovered ? 1.15 : 1;
    const spireColor = isSelected
      ? '#C6FF3D'
      : isHovered
      ? fitTheme.spireHex
      : availPalette.hex;

    const wingColor = isSelected
      ? '#2d4032'
      : isHovered
      ? cinema.fitTier === 'PERFECT_FIT'
        ? '#1a382a'
        : cinema.fitTier === 'MODERATE_FIT'
        ? '#3f2d16'
        : '#401c1a'
      : '#232c3d';

    const podiumColor = isSelected || isHovered ? '#1a2230' : '#141a24';

    glowFeatures.push({
      type: 'Feature',
      properties: {
        cinemaId: cinema.cinemaId,
        color: isHovered || isSelected ? fitTheme.borderHex : availPalette.hex,
        opacity: isSelected ? 0.50 : isHovered ? 0.42 : 0.20,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          makeOffsetRectRing(
            cinema.lng,
            cinema.lat,
            isSelected || isHovered ? 88 : 58,
            isSelected || isHovered ? 72 : 48
          ),
        ],
      },
    });

    buildingFeatures.push({
      type: 'Feature',
      id: `${cinema.cinemaId}_base`,
      properties: {
        cinemaId: cinema.cinemaId,
        color: podiumColor,
        base: 0,
        height: Math.round(13 * scale),
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          makeOffsetRectRing(cinema.lng, cinema.lat, 38 * scale, 28 * scale, 0, 0),
        ],
      },
    });

    buildingFeatures.push({
      type: 'Feature',
      id: `${cinema.cinemaId}_wing`,
      properties: {
        cinemaId: cinema.cinemaId,
        color: wingColor,
        base: Math.round(11 * scale),
        height: Math.round((cinema.isFavorite ? 42 : 34) * scale),
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          makeOffsetRectRing(cinema.lng, cinema.lat, 25 * scale, 19 * scale, -5, 3),
        ],
      },
    });

    buildingFeatures.push({
      type: 'Feature',
      id: `${cinema.cinemaId}_spire`,
      properties: {
        cinemaId: cinema.cinemaId,
        color: spireColor,
        base: Math.round((cinema.isFavorite ? 38 : 30) * scale),
        height: Math.round((cinema.isFavorite ? 74 : 58) * scale),
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          makeOffsetRectRing(cinema.lng, cinema.lat, 12 * scale, 12 * scale, 9, -4),
        ],
      },
    });
  }

  return {
    buildings: { type: 'FeatureCollection', features: buildingFeatures },
    glows: { type: 'FeatureCollection', features: glowFeatures },
  };
}

function createDarkSatellite3DStyle(): any {
  return {
    version: 8,
    name: 'Spotty Luxury 3D City Atlas',
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    light: {
      anchor: 'viewport',
      color: '#f1f5f9',
      intensity: 0.56,
      position: [1.35, 205, 38],
    },
    sources: {
      satellite: {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution: 'Satellite © Esri | 3D City © OpenFreeMap',
      },
      openmaptiles: {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
      },
    },
    layers: [
      {
        id: 'background',
        type: 'background',
        paint: { 'background-color': '#07090d' },
      },
      {
        id: 'satellite-base',
        type: 'raster',
        source: 'satellite',
        paint: {
          'raster-brightness-min': 0.02,
          'raster-brightness-max': 0.54,
          'raster-saturation': -0.38,
          'raster-contrast': 0.25,
          'raster-fade-duration': 180,
        },
      },
      {
        id: 'water-tint',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'water',
        paint: { 'fill-color': '#06111e', 'fill-opacity': 0.45 },
      },
      {
        id: 'roads-casing',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        minzoom: 11,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#05070b',
          'line-opacity': 0.78,
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            11,
            ['match', ['get', 'class'], ['motorway', 'trunk'], 2.4, 'primary', 1.8, 0.9],
            16,
            ['match', ['get', 'class'], ['motorway', 'trunk'], 9.0, 'primary', 6.5, 3.6],
          ],
        },
      },
      {
        id: 'roads-core',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        minzoom: 11,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': [
            'match',
            ['get', 'class'],
            ['motorway', 'trunk'],
            '#465b7d',
            ['primary', 'secondary'],
            '#32425c',
            '#222c3e',
          ],
          'line-opacity': 0.85,
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            11,
            ['match', ['get', 'class'], ['motorway', 'trunk'], 1.4, 'primary', 1.0, 0.5],
            16,
            ['match', ['get', 'class'], ['motorway', 'trunk'], 5.5, 'primary', 3.8, 2.0],
          ],
        },
      },
      {
        id: 'city-buildings-3d',
        type: 'fill-extrusion',
        source: 'openmaptiles',
        'source-layer': 'building',
        minzoom: 13,
        filter: ['!=', ['get', 'hide_3d'], true],
        paint: {
          'fill-extrusion-color': [
            'interpolate',
            ['linear'],
            ['coalesce', ['get', 'render_height'], 12],
            0,
            '#151a26',
            25,
            '#1e2636',
            60,
            '#2b374f',
          ],
          'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 15],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': 0.86,
        },
      },
      {
        id: 'road-labels',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'transportation_name',
        minzoom: 13.5,
        layout: {
          'symbol-placement': 'line',
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': 10.5,
        },
        paint: {
          'text-color': '#cbd5e1',
          'text-halo-color': '#07090d',
          'text-halo-width': 1.5,
        },
      },
      {
        id: 'place-labels',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'place',
        minzoom: 10.5,
        maxzoom: 15.5,
        layout: {
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
          'text-font': ['Noto Sans Bold'],
          'text-size': 11.5,
        },
        paint: {
          'text-color': '#f4f2eb',
          'text-halo-color': '#07090d',
          'text-halo-width': 1.8,
        },
      },
    ],
  };
}

export function CinemaMap3D({
  cinemas,
  userCenter,
  selectedCinemaId,
  hoveredCinemaId,
  onSelectCinema,
  onHoverCinema,
  onViewportIdle,
  viewportStatusLabel = null,
  isLoading = false,
  error = null,
}: CinemaMap3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const mapLibreRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const userMarkerRef = useRef<any>(null);
  const cinemasRef = useRef<MovieCinemaMapNode[]>(cinemas);
  const onSelectRef = useRef(onSelectCinema);
  const onHoverRef = useRef(onHoverCinema);
  const onViewportIdleRef = useRef(onViewportIdle);
  const is3DRef = useRef(true);
  const initialCameraAppliedRef = useRef(false);
  const suppressViewportUntilRef = useRef(0);
  const viewportTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [is3D, setIs3D] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [mapInitError, setMapInitError] = useState<string | null>(null);

  cinemasRef.current = cinemas;
  onSelectRef.current = onSelectCinema;
  onHoverRef.current = onHoverCinema;
  onViewportIdleRef.current = onViewportIdle;
  is3DRef.current = is3D;

  const mappableCinemas = useMemo(
    () =>
      cinemas.filter(
        (c) =>
          typeof c.lat === 'number' &&
          Number.isFinite(c.lat) &&
          typeof c.lng === 'number' &&
          Number.isFinite(c.lng)
      ),
    [cinemas]
  );

  const selectedCinema = useMemo(
    () => cinemas.find((c) => c.cinemaId === selectedCinemaId) || null,
    [cinemas, selectedCinemaId]
  );

  const hoveredCinema = useMemo(
    () => cinemas.find((c) => c.cinemaId === hoveredCinemaId) || null,
    [cinemas, hoveredCinemaId]
  );

  const defaultCameraTarget = useMemo(() => {
    const preferred =
      mappableCinemas.find((c) => c.isFavorite) || mappableCinemas[0];
    if (
      preferred &&
      typeof preferred.lng === 'number' &&
      typeof preferred.lat === 'number'
    ) {
      return { lng: preferred.lng, lat: preferred.lat, zoom: 13.8 };
    }
    return { lng: userCenter.lng, lat: userCenter.lat, zoom: 12.6 };
  }, [mappableCinemas, userCenter.lat, userCenter.lng]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;

    const initMap = async () => {
      try {
        const mod = await import('maplibre-gl');
        const maplibregl = (mod as any).default || mod;
        if (cancelled || !containerRef.current) return;

        if (typeof maplibregl.setWorkerUrl === 'function') {
          maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
        }

        mapLibreRef.current = maplibregl;

        const map = new maplibregl.Map({
          container: containerRef.current,
          style: createDarkSatellite3DStyle(),
          center: [defaultCameraTarget.lng, defaultCameraTarget.lat],
          zoom: defaultCameraTarget.zoom,
          pitch: 58,
          bearing: -22,
          maxPitch: 74,
          attributionControl: { compact: true },
        });

        mapRef.current = map;

        map.on('load', () => {
          if (cancelled) return;
          const geo = buildCinemaGeoJson(cinemasRef.current, null, null);

          if (!map.getSource('cinema-glows')) {
            map.addSource('cinema-glows', { type: 'geojson', data: geo.glows });
            map.addLayer({
              id: 'cinema-glows-layer',
              type: 'fill',
              source: 'cinema-glows',
              paint: {
                'fill-color': ['get', 'color'],
                'fill-opacity': ['get', 'opacity'],
              },
            });
          }

          if (!map.getSource('cinema-buildings')) {
            map.addSource('cinema-buildings', { type: 'geojson', data: geo.buildings });
            map.addLayer({
              id: 'cinema-buildings-3d',
              type: 'fill-extrusion',
              source: 'cinema-buildings',
              paint: {
                'fill-extrusion-color': ['get', 'color'],
                'fill-extrusion-height': ['get', 'height'],
                'fill-extrusion-base': ['get', 'base'],
                'fill-extrusion-opacity': 0.96,
              },
            });
          }

          map.on('click', 'cinema-buildings-3d', (e: any) => {
            const clickedId = e?.features?.[0]?.properties?.cinemaId;
            if (!clickedId) return;
            const match = cinemasRef.current.find((c) => c.cinemaId === clickedId);
            if (match) onSelectRef.current(match);
          });

          map.on('mousemove', 'cinema-buildings-3d', (e: any) => {
            map.getCanvas().style.cursor = 'pointer';
            const hoveredId = e?.features?.[0]?.properties?.cinemaId;
            if (hoveredId) {
              const match = cinemasRef.current.find((c) => c.cinemaId === hoveredId);
              onHoverRef.current(match || null);
            }
          });

          map.on('mouseleave', 'cinema-buildings-3d', () => {
            map.getCanvas().style.cursor = '';
            onHoverRef.current(null);
          });

          map.on('moveend', () => {
            if (cancelled) return;
            if (Date.now() < suppressViewportUntilRef.current) return;
            if (viewportTimerRef.current) clearTimeout(viewportTimerRef.current);
            viewportTimerRef.current = setTimeout(() => {
              if (cancelled || !mapRef.current) return;
              const center = mapRef.current.getCenter();
              const zoom = mapRef.current.getZoom();
              if (center && typeof zoom === 'number') {
                onViewportIdleRef.current?.({
                  lat: center.lat,
                  lng: center.lng,
                  zoom,
                });
              }
            }, 450);
          });

          map.resize();
          setMapReady(true);
        });

        map.on('error', (e: any) => {
          const msg = e?.error?.message || '';
          if (msg.toLowerCase().includes('webgl')) {
            setMapInitError('WebGL is unavailable in this browser context.');
          }
        });

        resizeObserver = new ResizeObserver(() => {
          if (mapRef.current) mapRef.current.resize();
        });
        resizeObserver.observe(container);
      } catch (err: any) {
        if (!cancelled) {
          setMapInitError(err?.message || 'Failed to initialize 3D map engine.');
        }
      }
    };

    initMap();

    return () => {
      cancelled = true;
      if (viewportTimerRef.current) {
        clearTimeout(viewportTimerRef.current);
        viewportTimerRef.current = null;
      }
      if (resizeObserver) resizeObserver.disconnect();
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
        userMarkerRef.current = null;
      }
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      setMapReady(false);
      initialCameraAppliedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || initialCameraAppliedRef.current) return;
    if (mappableCinemas.length === 0) return;

    initialCameraAppliedRef.current = true;
    const preferred =
      mappableCinemas.find((c) => c.isFavorite) || mappableCinemas[0];

    if (typeof preferred.lng === 'number' && typeof preferred.lat === 'number') {
      suppressViewportUntilRef.current = Date.now() + 1250;
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;
      map.flyTo({
        center: [preferred.lng, preferred.lat],
        zoom: isMobile ? 13.4 : 14.1,
        pitch: is3DRef.current ? 58 : 0,
        bearing: -22,
        padding: isMobile ? { top: 88, bottom: 220, left: 16, right: 44 } : { top: 64, bottom: 32, left: 40, right: 40 },
        duration: 950,
      });
    }
  }, [mapReady, mappableCinemas]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !selectedCinema) return;
    if (
      typeof selectedCinema.lng !== 'number' ||
      typeof selectedCinema.lat !== 'number'
    ) {
      return;
    }

    suppressViewportUntilRef.current = Date.now() + 1200;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;
    map.flyTo({
      center: [selectedCinema.lng, selectedCinema.lat],
      zoom: Math.max(map.getZoom(), isMobile ? 14.8 : 15.6),
      pitch: is3DRef.current ? 60 : 0,
      bearing: -16,
      padding: isMobile ? { top: 88, bottom: 220, left: 16, right: 44 } : { top: 64, bottom: 32, left: 40, right: 40 },
      duration: 850,
    });
  }, [mapReady, selectedCinemaId]);

  useEffect(() => {
    const map = mapRef.current;
    const maplibregl = mapLibreRef.current;
    if (!map || !maplibregl || !mapReady) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }
    const userPin = document.createElement('div');
    userPin.innerHTML = `<div style="display:flex;align-items:center;gap:5px;padding:3px 9px;border-radius:9999px;background:rgba(11,13,18,0.82);backdrop-filter:blur(10px);border:1px solid rgba(198,255,61,0.75);box-shadow:0 0 18px rgba(198,255,61,0.35);color:#C6FF3D;font-size:9px;font-family:monospace;font-weight:700;letter-spacing:0.08em;"><span style="width:6px;height:6px;border-radius:9999px;background:#C6FF3D;display:inline-block;"></span>YOU</div>`;
    userMarkerRef.current = new maplibregl.Marker({ element: userPin })
      .setLngLat([userCenter.lng, userCenter.lat])
      .addTo(map);

    const geo = buildCinemaGeoJson(
      mappableCinemas,
      selectedCinemaId,
      hoveredCinemaId
    );
    const glowSrc = map.getSource('cinema-glows');
    const bldSrc = map.getSource('cinema-buildings');
    if (glowSrc) glowSrc.setData(geo.glows);
    if (bldSrc) bldSrc.setData(geo.buildings);

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    for (const cinema of mappableCinemas) {
      if (typeof cinema.lat !== 'number' || typeof cinema.lng !== 'number') continue;
      const isSelected = cinema.cinemaId === selectedCinemaId;
      const isHovered = cinema.cinemaId === hoveredCinemaId;
      const avail =
        AVAILABILITY_COLORS[cinema.availabilityLevel] || AVAILABILITY_COLORS.GREY;
      const fit = FIT_THEME[cinema.fitTier] || FIT_THEME.MODERATE_FIT;

      const el = document.createElement('button');
      el.type = 'button';
      el.style.cursor = 'pointer';
      el.style.outline = 'none';
      el.style.textAlign = 'left';

      const pill = document.createElement('div');
      pill.style.background =
        isHovered || isSelected
          ? fit.cardGradientStyle
          : 'rgba(13, 15, 20, 0.78)';
      pill.style.border = `1px solid ${
        isSelected ? '#C6FF3D' : isHovered ? fit.borderHex : 'rgba(255,255,255,0.14)'
      }`;
      pill.style.boxShadow =
        isHovered || isSelected
          ? `0 8px 26px ${fit.glowRgba}`
          : '0 8px 20px rgba(0,0,0,0.55)';
      pill.style.borderRadius = '10px';
      pill.style.padding = '5px 9px';
      pill.style.backdropFilter = 'blur(12px)';
      pill.style.minWidth = '136px';
      pill.style.maxWidth = '188px';
      pill.style.transform =
        isHovered || isSelected ? 'translateY(-3px) scale(1.04)' : 'scale(1)';
      pill.style.transition =
        'transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease, background 180ms ease';

      const topRow = document.createElement('div');
      topRow.style.display = 'flex';
      topRow.style.alignItems = 'center';
      topRow.style.gap = '6px';

      const dot = document.createElement('span');
      dot.style.width = '7px';
      dot.style.height = '7px';
      dot.style.borderRadius = '9999px';
      dot.style.flexShrink = '0';
      dot.style.backgroundColor = isHovered ? fit.borderHex : avail.hex;
      dot.style.boxShadow = `0 0 8px ${isHovered ? fit.borderHex : avail.hex}`;

      const nameSpan = document.createElement('span');
      nameSpan.textContent = cinema.name;
      nameSpan.style.color = '#F4F2EB';
      nameSpan.style.fontSize = '10px';
      nameSpan.style.fontWeight = '600';
      nameSpan.style.whiteSpace = 'nowrap';
      nameSpan.style.overflow = 'hidden';
      nameSpan.style.textOverflow = 'ellipsis';

      topRow.appendChild(dot);
      topRow.appendChild(nameSpan);

      const subRow = document.createElement('div');
      subRow.style.display = 'flex';
      subRow.style.alignItems = 'center';
      subRow.style.justifyContent = 'space-between';
      subRow.style.gap = '6px';
      subRow.style.marginTop = '3px';
      subRow.style.fontSize = '9.5px';
      subRow.style.fontFamily = 'monospace';

      const priceText = document.createElement('span');
      const displayPrice =
        cinema.centerSeatInfo?.price ??
        cinema.classicPrice ??
        cinema.startingPrice;
      const priceTag = cinema.centerSeatInfo ? 'CTR' : 'CLS';
      priceText.textContent =
        typeof displayPrice === 'number' ? `${priceTag} ₹${displayPrice}` : '—';
      priceText.style.color = isSelected ? '#C6FF3D' : '#F4F2EB';
      priceText.style.fontWeight = '600';

      const distText = document.createElement('span');
      distText.textContent =
        typeof cinema.distanceKm === 'number'
          ? `${cinema.distanceKm.toFixed(1)}km • ${cinema.overallAvailabilityPercent}%`
          : `${cinema.overallAvailabilityPercent}% open`;
      distText.style.color = isHovered ? fit.spireHex : avail.hex;
      distText.style.fontWeight = '600';

      subRow.appendChild(priceText);
      subRow.appendChild(distText);

      pill.appendChild(topRow);
      pill.appendChild(subRow);
      el.appendChild(pill);

      el.addEventListener('mouseenter', () => onHoverRef.current(cinema));
      el.addEventListener('mouseleave', () => onHoverRef.current(null));
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onSelectRef.current(cinema);
      });

      const marker = new maplibregl.Marker({
        element: el,
        anchor: 'bottom',
        offset: [0, -14],
      })
        .setLngLat([cinema.lng, cinema.lat])
        .addTo(map);

      markersRef.current.push(marker);
    }
  }, [mapReady, mappableCinemas, selectedCinemaId, hoveredCinemaId, userCenter.lat, userCenter.lng]);

  const handleZoomIn = () => mapRef.current?.zoomIn({ duration: 250 });
  const handleZoomOut = () => mapRef.current?.zoomOut({ duration: 250 });
  const handleRotate = () => {
    const map = mapRef.current;
    if (map) map.easeTo({ bearing: map.getBearing() + 45, duration: 400 });
  };
  const handleToggle3D = () => {
    const map = mapRef.current;
    const next = !is3D;
    setIs3D(next);
    if (map) {
      map.easeTo({ pitch: next ? 58 : 0, bearing: next ? -22 : 0, duration: 450 });
    }
  };
  const handleResetCamera = () => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({
      center: [defaultCameraTarget.lng, defaultCameraTarget.lat],
      zoom: defaultCameraTarget.zoom,
      pitch: is3D ? 58 : 0,
      bearing: -22,
      duration: 750,
    });
  };
  const handleRecenterSelected = () => {
    const map = mapRef.current;
    if (
      !map ||
      !selectedCinema ||
      typeof selectedCinema.lng !== 'number' ||
      typeof selectedCinema.lat !== 'number'
    ) {
      return;
    }
    map.flyTo({
      center: [selectedCinema.lng, selectedCinema.lat],
      zoom: 16,
      pitch: is3D ? 60 : 0,
      bearing: -16,
      duration: 700,
    });
  };

  const hoveredFitTheme = hoveredCinema
    ? FIT_THEME[hoveredCinema.fitTier] || FIT_THEME.MODERATE_FIT
    : null;

  return (
    <div className="relative w-full h-full min-h-[360px] lg:min-h-[600px] bg-[#07090d] overflow-hidden">
      <div
        ref={containerRef}
        className="w-full h-full min-h-[360px] lg:min-h-[600px]"
        style={{ height: '100%', width: '100%' }}
      />

      {/* Soft cinematic peripheral atmosphere vignette */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_58%,rgba(7,9,13,0.68)_100%)]" />

      {/* Camera Capsule Controls: vertical right rail on phones so bottom map carousel stays clear; horizontal center on desktop */}
      <div className="absolute right-2.5 top-[102px] flex-col lg:flex-row lg:top-auto lg:right-auto lg:bottom-4 lg:left-1/2 lg:-translate-x-1/2 z-20 flex items-center gap-0.5 lg:gap-1 rounded-2xl lg:rounded-full bg-[#0c0e14]/82 backdrop-blur-2xl border border-white/[0.1] p-1 lg:px-2 lg:py-1 shadow-2xl">
        <button
          type="button"
          onClick={handleZoomIn}
          title="Zoom in"
          className="w-7 h-7 lg:w-8 lg:h-8 rounded-full flex items-center justify-center text-zinc-300 hover:text-cine-lime hover:bg-white/[0.06] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          title="Zoom out"
          className="w-7 h-7 lg:w-8 lg:h-8 rounded-full flex items-center justify-center text-zinc-300 hover:text-cine-lime hover:bg-white/[0.06] transition-colors"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <span className="h-px w-4 lg:w-px lg:h-4 bg-white/10 my-0.5 lg:my-0" />
        <button
          type="button"
          onClick={handleRotate}
          title="Rotate bearing"
          className="w-7 h-7 lg:w-8 lg:h-8 rounded-full flex items-center justify-center text-zinc-300 hover:text-cine-lime hover:bg-white/[0.06] transition-colors"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleToggle3D}
          title={is3D ? 'Switch to 2D top view' : 'Switch to 3D tilted view'}
          className={`px-1.5 lg:px-2.5 h-6 lg:h-7 rounded-full flex items-center gap-1 text-[9.5px] lg:text-[10px] font-mono font-semibold transition-colors ${
            is3D ? 'text-cine-lime bg-cine-lime/15' : 'text-zinc-300 hover:text-white'
          }`}
        >
          <Layers className="w-3 h-3 hidden lg:inline" />
          {is3D ? '3D' : '2D'}
        </button>
        <span className="h-px w-4 lg:w-px lg:h-4 bg-white/10 my-0.5 lg:my-0" />
        <button
          type="button"
          onClick={handleRecenterSelected}
          disabled={!selectedCinema}
          title="Recenter selected theater"
          className="w-7 h-7 lg:w-8 lg:h-8 rounded-full flex items-center justify-center text-zinc-300 hover:text-cine-lime hover:bg-white/[0.06] transition-colors disabled:opacity-30 disabled:pointer-events-none"
        >
          <Crosshair className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleResetCamera}
          title="Reset camera"
          className="w-7 h-7 lg:w-8 lg:h-8 rounded-full flex items-center justify-center text-zinc-300 hover:text-cine-lime hover:bg-white/[0.06] transition-colors"
        >
          <Compass className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Floating Translucent Hover Gradient Preview Card */}
      {hoveredCinema && hoveredFitTheme && (
        <div
          className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-1.5rem)] max-w-[390px] p-3.5 sm:p-4 backdrop-blur-2xl transition-all duration-200 pointer-events-none rounded-2xl"
          style={{
            background: hoveredFitTheme.cardGradientStyle,
            border: `1px solid ${hoveredFitTheme.borderHex}`,
            boxShadow: `0 20px 50px rgba(0,0,0,0.75), 0 0 32px ${hoveredFitTheme.glowRgba}`,
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: hoveredFitTheme.spireHex }} />
                <span
                  className="font-mono text-[10px] font-semibold tracking-wider uppercase"
                  style={{ color: hoveredFitTheme.spireHex }}
                >
                  {hoveredFitTheme.label} • SCORE {hoveredCinema.fitScore}%
                </span>
              </div>
              <h5 className="font-space font-bold text-sm text-white truncate mt-1 flex items-center gap-1.5">
                {hoveredCinema.name}
                {hoveredCinema.isFavorite && (
                  <Star className="w-3.5 h-3.5 text-cine-lime fill-cine-lime shrink-0" />
                )}
              </h5>
            </div>
            {typeof hoveredCinema.distanceKm === 'number' && (
              <span className="px-2.5 py-0.5 rounded-full bg-black/45 border border-white/15 font-mono text-[10px] text-white shrink-0 flex items-center gap-1">
                <Navigation className="w-2.5 h-2.5" />
                {hoveredCinema.distanceKm.toFixed(1)} km
              </span>
            )}
          </div>

          <p className="font-mono text-[10px] text-zinc-300 mt-1 flex items-center gap-1 truncate">
            <MapPin className="w-3 h-3 shrink-0 opacity-75" />
            {hoveredCinema.fitReasons.join(' • ') || hoveredCinema.address || hoveredCinema.city}
          </p>

          {hoveredCinema.centerSeatInfo && (
            <div className="mt-2.5 px-3 py-1.5 bg-black/40 border border-white/10 rounded-xl flex items-center justify-between gap-2 text-[10px] font-mono">
              <span className="text-zinc-300">
                CENTER ({hoveredCinema.centerSeatInfo.tierLabel}):{' '}
                <strong className="text-cine-lime">
                  ₹{hoveredCinema.centerSeatInfo.price}
                </strong>
              </span>
              <span style={{ color: hoveredFitTheme.spireHex }} className="font-semibold">
                {hoveredCinema.centerSeatInfo.availableSeats}/
                {hoveredCinema.centerSeatInfo.totalSeats} open (
                {hoveredCinema.centerSeatInfo.availabilityPercent}%)
              </span>
            </div>
          )}

          {hoveredCinema.priceCategories.length > 0 && (
            <div className="mt-2.5 grid grid-cols-3 gap-1.5">
              {hoveredCinema.priceCategories.slice(0, 3).map((tier) => (
                <div
                  key={tier.label}
                  className="bg-black/40 border border-white/10 rounded-xl px-2.5 py-1.5"
                >
                  <div className="flex items-center justify-between text-[9px] font-mono text-zinc-300">
                    <span className="truncate">{tier.label}</span>
                    <span className="font-semibold text-white">{tier.availabilityPercent}%</span>
                  </div>
                  <div className="font-space font-bold text-xs text-cine-lime mt-0.5">
                    ₹{tier.price}
                  </div>
                  <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden mt-1">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${tier.availabilityPercent}%`,
                        backgroundColor: hoveredFitTheme.spireHex,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Subtle Floating Viewport / Area Scan Pill */}
      {(isLoading && mappableCinemas.length > 0) || viewportStatusLabel ? (
        <div className="absolute top-[98px] left-2.5 lg:top-auto lg:bottom-14 lg:left-1/2 lg:-translate-x-1/2 z-10 pointer-events-none max-w-[calc(100%-64px)]">
          <div className="px-2.5 lg:px-3.5 py-1 lg:py-1.5 rounded-full luxury-glass border border-white/10 font-mono text-[9px] lg:text-[10px] tracking-wider text-zinc-200 flex items-center gap-1.5 lg:gap-2 shadow-xl truncate">
            {isLoading && (
              <span className="w-1.5 h-1.5 rounded-full bg-cine-lime animate-pulse shrink-0" />
            )}
            <span className={`truncate ${isLoading ? 'text-cine-lime' : 'text-zinc-300'}`}>
              {isLoading
                ? viewportStatusLabel || 'SCANNING AREA...'
                : viewportStatusLabel}
            </span>
          </div>
        </div>
      ) : null}

      {/* Initial Loading / Error Banner */}
      {((isLoading && mappableCinemas.length === 0) || mapInitError || error) && (
        <div className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center p-4">
          <div className="pointer-events-auto px-5 py-3.5 rounded-2xl luxury-glass font-mono text-xs text-zinc-200 max-w-md text-center shadow-2xl">
            {mapInitError ? (
              <span className="text-red-400">3D Map Error: {mapInitError}</span>
            ) : error ? (
              <span className="text-red-400">{error}</span>
            ) : (
              <span className="text-cine-lime tracking-wider">
                LOADING LIVE 3D THEATER COORDINATES & PRICING...
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
