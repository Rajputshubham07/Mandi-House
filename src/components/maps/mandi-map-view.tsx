'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MandiPriceRecord } from '@/types/mandi';
import { REFERENCE_MANDIS } from '@/lib/data/reference-data';
import { isValidIndiaCoordinate } from '@/lib/location';
import { formatINR } from '@/lib/utils';
import { useLanguage } from '../common/language-context';
import type { FarmerMapPoint, MandiMarkerMeta } from './dynamic-mandi-map';

interface MandiMapViewProps {
  records: MandiPriceRecord[];
  selectedMandiId?: string | null;
  farmerLocation?: FarmerMapPoint | null;
  mandiMetaById?: Record<string, MandiMarkerMeta>;
  onMarkerClick?: (record: MandiPriceRecord) => void;
}

export const MandiMapView: React.FC<MandiMapViewProps> = ({
  records,
  selectedMandiId,
  farmerLocation,
  mandiMetaById,
  onMarkerClick,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Map<string, L.Marker>>(new Map());
  const { language } = useLanguage();

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Fix standard leaflet icon path issues in Next.js bundler
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });

    if (!mapInstanceRef.current) {
      const initialCenter: [number, number] =
        farmerLocation && isValidIndiaCoordinate(farmerLocation.lat, farmerLocation.lng)
          ? [farmerLocation.lat, farmerLocation.lng]
          : [22.9734, 76.6565];

      const map = L.map(mapContainerRef.current, {
        center: initialCenter,
        zoom: 6,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18,
      }).addTo(map);

      markersRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update markers when records, farmerLocation, or selectedMandiId changes
  useEffect(() => {
    if (!mapInstanceRef.current || !markersRef.current) return;

    markersRef.current.clearLayers();
    markerMapRef.current.clear();
    const bounds: [number, number][] = [];

    // 1. Render Farmer Location Marker (if valid coordinates exist)
    if (farmerLocation && isValidIndiaCoordinate(farmerLocation.lat, farmerLocation.lng)) {
      bounds.push([farmerLocation.lat, farmerLocation.lng]);

      const farmerPin = L.divIcon({
        className: 'custom-farmer-marker',
        html: `
          <div style="
            background: #1d4ed8;
            color: #ffffff;
            font-weight: 800;
            font-size: 11px;
            font-family: sans-serif;
            padding: 4px 9px;
            border-radius: 9999px;
            box-shadow: 0 4px 12px rgba(29,78,216,0.4);
            border: 2px solid #ffffff;
            white-space: nowrap;
            transform: translate(-50%, -50%);
            display: inline-flex;
            align-items: center;
            gap: 4px;
          ">
            <span>📍</span>
            <span>${language === 'hi' ? 'आपका स्थान' : 'Your Farm'}</span>
          </div>
        `,
        iconSize: [90, 26],
        iconAnchor: [45, 13],
      });

      const farmerMarker = L.marker([farmerLocation.lat, farmerLocation.lng], {
        icon: farmerPin,
        zIndexOffset: 1000,
      });

      farmerMarker.bindPopup(
        `<div style="padding: 8px; font-family: sans-serif; font-size: 12px;">
          <div style="font-weight: 800; color: #1d4ed8;">${language === 'hi' ? 'चुना गया किसान स्थान' : 'Selected Farmer Location'}</div>
          <div style="color: #334155; margin-top: 2px;">${farmerLocation.label}</div>
        </div>`
      );
      markersRef.current.addLayer(farmerMarker);
    }

    // 2. Render Nearby Mandi Markers (verified coordinates only — never fabricated)
    records.forEach((record) => {
      const meta = mandiMetaById?.[record.mandi_id] || mandiMetaById?.[record.id];
      const mandiGeo = REFERENCE_MANDIS.find(
        (m) =>
          m.id === record.mandi_id ||
          m.name_en.toLowerCase().includes(record.mandi_name.toLowerCase()) ||
          record.mandi_name.toLowerCase().includes(m.district.toLowerCase())
      );

      const lat = meta?.latitude ?? mandiGeo?.latitude;
      const lng = meta?.longitude ?? mandiGeo?.longitude;

      // Skip gracefully if verified coordinates are missing
      if (!isValidIndiaCoordinate(lat, lng)) return;

      const verifiedLat = lat as number;
      const verifiedLng = lng as number;
      bounds.push([verifiedLat, verifiedLng]);

      const isSelected = selectedMandiId === record.mandi_id || selectedMandiId === record.id;

      const customPin = L.divIcon({
        className: 'custom-mandi-marker',
        html: `
          <div style="
            background: ${isSelected ? '#064E3B' : '#087F5B'};
            color: #ffffff;
            font-weight: 700;
            font-size: 11px;
            font-family: sans-serif;
            padding: 4px 8px;
            border-radius: 9999px;
            box-shadow: 0 4px 10px rgba(0,0,0,0.25);
            border: 2px solid ${isSelected ? '#E9B44C' : '#ffffff'};
            white-space: nowrap;
            cursor: pointer;
            transform: translate(-50%, -50%) scale(${isSelected ? '1.08' : '1'});
            display: inline-flex;
            align-items: center;
            gap: 4px;
          ">
            <span>🌾</span>
            <span>${formatINR(record.modal_price_inr)}</span>
          </div>
        `,
        iconSize: [70, 26],
        iconAnchor: [35, 13],
      });

      const marker = L.marker([verifiedLat, verifiedLng], {
        icon: customPin,
        zIndexOffset: isSelected ? 500 : 100,
      });

      const distanceHtml =
        meta?.distance_km !== undefined
          ? `<div style="font-size: 11px; color: #334155; margin-bottom: 6px; padding: 4px 8px; background: #f8fafc; border-radius: 6px; border: 1px solid #e2e8f0;">
               📏 <b>${meta.distance_km} km</b> straight-line (~${meta.road_distance_km ?? Math.round(meta.distance_km * 1.25)} km est. road)
             </div>`
          : '';

      const netHtml =
        meta?.net_earnings_inr !== undefined
          ? `<div style="font-size: 12px; font-weight: 800; color: #087F5B; margin-top: 4px;">
               Est. Net Earnings: ${formatINR(meta.net_earnings_inr)}
             </div>`
          : '';

      const popupHtml = `
        <div style="padding: 10px; font-family: sans-serif; font-size: 12px; min-width: 210px;">
          <div style="font-weight: 800; font-size: 13px; color: #064E3B; margin-bottom: 2px;">
            ${record.mandi_name}
          </div>
          <div style="color: #64748b; font-size: 11px; margin-bottom: 6px;">
            ${record.district}, ${record.state}
          </div>
          ${distanceHtml}
          <div style="background: #E6F4EA; border: 1px solid #bbf7d0; border-radius: 8px; padding: 8px; margin-bottom: 6px;">
            <div style="color: #064E3B; font-size: 10px; font-weight: 700; text-transform: uppercase;">
              ${record.commodity_name}
            </div>
            <div style="font-size: 17px; font-weight: 800; color: #064E3B; margin-top: 2px;">
              ${formatINR(record.modal_price_inr)} <span style="font-size: 11px; color: #64748b;">/ Qtl</span>
            </div>
            ${netHtml}
          </div>
          <div style="font-size: 10px; color: #64748b; display: flex; justify-content: space-between;">
            <span>Date: ${record.arrival_date}</span>
            <span style="font-weight: 700; color: #087F5B;">${(record.source || 'AGMARKNET').toUpperCase()}</span>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml, { className: 'custom-mandi-popup' });

      marker.on('click', () => {
        if (onMarkerClick) onMarkerClick(record);
      });

      markersRef.current?.addLayer(marker);
      markerMapRef.current.set(record.mandi_id, marker);
      markerMapRef.current.set(record.id, marker);
    });

    // Fit bounds or focus selected marker
    if (selectedMandiId && markerMapRef.current.has(selectedMandiId)) {
      const targetMarker = markerMapRef.current.get(selectedMandiId)!;
      if (bounds.length > 1) {
        mapInstanceRef.current.fitBounds(bounds, { padding: [45, 45], maxZoom: 9 });
      } else {
        mapInstanceRef.current.setView(targetMarker.getLatLng(), 9);
      }
      targetMarker.openPopup();
    } else if (bounds.length > 0) {
      mapInstanceRef.current.fitBounds(bounds, { padding: [45, 45], maxZoom: 9 });
    }
  }, [records, selectedMandiId, farmerLocation, mandiMetaById, onMarkerClick, language]);

  return (
    <div className="w-full h-full min-h-[340px] rounded-2xl overflow-hidden border border-emerald-900/10 shadow-sm relative z-0">
      <div ref={mapContainerRef} className="w-full h-full" />
    </div>
  );
};

export default MandiMapView;
