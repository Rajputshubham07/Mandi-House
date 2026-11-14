'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MandiPriceRecord } from '@/types/mandi';
import { REFERENCE_MANDIS } from '@/lib/data/reference-data';
import { formatINR } from '@/lib/utils';
import { useLanguage } from '../common/language-context';

interface MandiMapViewProps {
  records: MandiPriceRecord[];
  selectedMandiId?: string | null;
  onMarkerClick?: (record: MandiPriceRecord) => void;
}

export const MandiMapView: React.FC<MandiMapViewProps> = ({
  records,
  selectedMandiId,
  onMarkerClick,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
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

    // Initialize Map if not already created
    if (!mapInstanceRef.current) {
      // Center of India (Bhopal/Nagpur approximate region)
      const map = L.map(mapContainerRef.current, {
        center: [22.9734, 76.6565],
        zoom: 6,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      // Add OpenStreetMap Tile Layer
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18,
      }).addTo(map);

      markersRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    return () => {
      // Cleanup on unmount
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update markers when records or selected mandi changes
  useEffect(() => {
    if (!mapInstanceRef.current || !markersRef.current) return;

    markersRef.current.clearLayers();
    const bounds: [number, number][] = [];

    // Map each record to corresponding mandi coordinates
    records.forEach((record) => {
      const mandiGeo = REFERENCE_MANDIS.find(
        (m) =>
          m.id === record.mandi_id ||
          m.name_en.toLowerCase().includes(record.mandi_name.toLowerCase()) ||
          record.mandi_name.toLowerCase().includes(m.district.toLowerCase())
      );

      if (!mandiGeo) return;

      const lat = mandiGeo.latitude;
      const lng = mandiGeo.longitude;
      bounds.push([lat, lng]);

      const isSelected = selectedMandiId === record.mandi_id || selectedMandiId === record.id;

      // Custom HTML Pin with Price Tag
      const customPin = L.divIcon({
        className: 'custom-mandi-marker',
        html: `
          <div style="
            background: ${isSelected ? '#14532d' : '#15803d'};
            color: #ffffff;
            font-weight: 700;
            font-size: 11px;
            font-family: sans-serif;
            padding: 4px 8px;
            border-radius: 9999px;
            box-shadow: 0 4px 10px rgba(0,0,0,0.25);
            border: 2px solid ${isSelected ? '#f59e0b' : '#ffffff'};
            white-space: nowrap;
            cursor: pointer;
            transform: translate(-50%, -50%);
            display: inline-flex;
            align-items: center;
            gap: 4px;
          ">
            <span>🌾</span>
            <span>${formatINR(record.modal_price_inr)}</span>
          </div>
        `,
        iconSize: [60, 24],
        iconAnchor: [30, 12],
      });

      const marker = L.marker([lat, lng], { icon: customPin });

      const popupHtml = `
        <div style="padding: 12px; font-family: sans-serif; font-size: 12px; min-width: 200px;">
          <div style="font-weight: 800; font-size: 14px; color: #14532d; margin-bottom: 2px;">
            ${record.mandi_name}
          </div>
          <div style="color: #64748b; font-size: 11px; margin-bottom: 8px;">
            ${record.district}, ${record.state}
          </div>
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 8px; margin-bottom: 8px;">
            <div style="color: #166534; font-size: 10px; font-weight: 700; text-transform: uppercase;">
              ${record.commodity_name} (${record.variety})
            </div>
            <div style="font-size: 18px; font-weight: 800; color: #14532d; margin-top: 2px;">
              ${formatINR(record.modal_price_inr)} <span style="font-size: 11px; color: #64748b;">/ Qtl</span>
            </div>
            <div style="font-size: 11px; color: #475569; margin-top: 4px;">
              Min: <b>${formatINR(record.min_price_inr)}</b> • Max: <b>${formatINR(record.max_price_inr)}</b>
            </div>
          </div>
          <div style="font-size: 10px; color: #64748b; display: flex; justify-content: space-between;">
            <span>Reported: ${record.arrival_date}</span>
            <span style="font-weight: 700; color: #15803d;">AGMARKNET</span>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml, { className: 'custom-mandi-popup' });

      marker.on('click', () => {
        if (onMarkerClick) onMarkerClick(record);
      });

      markersRef.current?.addLayer(marker);
    });

    // Auto-fit bounds if markers exist
    if (bounds.length > 0 && mapInstanceRef.current) {
      mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 8 });
    }
  }, [records, selectedMandiId, onMarkerClick, language]);

  return (
    <div className="w-full h-full min-h-[380px] rounded-2xl overflow-hidden border border-emerald-900/10 shadow-sm relative z-0">
      <div ref={mapContainerRef} className="w-full h-full" />
    </div>
  );
};

export default MandiMapView;

