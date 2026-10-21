import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function DiscoveryMap({
  results = [],
  selectedBusiness = null,
  onSelectBusiness = () => {},
  center = [40.73061, -73.935242], // Default NYC
  zoom = 12,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (mapContainerRef.current._leaflet_id && !mapInstanceRef.current) {
      delete mapContainerRef.current._leaflet_id;
    }

    if (!mapInstanceRef.current) {
      try {
        const map = L.map(mapContainerRef.current, {
          center,
          zoom,
          zoomControl: true,
        });

        // CartoDB Positron / OpenStreetMap clean tiles
        L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
          maxZoom: 19,
        }).addTo(map);

        const markersGroup = L.layerGroup().addTo(map);
        markersLayerRef.current = markersGroup;
        mapInstanceRef.current = map;
      } catch (e) {
        console.warn('Leaflet map init warning:', e);
      }
    }

    return () => {
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch {}
        mapInstanceRef.current = null;
      }
      if (mapContainerRef.current) {
        delete mapContainerRef.current._leaflet_id;
      }
    };
  }, [center, zoom]);

  // Update Markers when results change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersGroup = markersLayerRef.current;
    if (!map || !markersGroup) return;

    markersGroup.clearLayers();
    const bounds = L.latLngBounds([]);

    results.forEach((item) => {
      const lat = item.coordinates?.lat;
      const lng = item.coordinates?.lng;
      if (!lat || !lng) return;

      const isOnQue = item.isOnQue;
      const isSelected = selectedBusiness?.id === item.id;

      // Custom HTML Marker Pin
      const iconHtml = isOnQue
        ? `<div style="
            background: linear-gradient(135deg, #0ea5e9, #3b82f6);
            color: white;
            font-weight: 900;
            font-size: 11px;
            font-family: monospace;
            height: 30px;
            width: 30px;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 4px 12px rgba(14, 165, 233, 0.4);
            border: 2px solid white;
            ${isSelected ? 'transform: rotate(-45deg) scale(1.25); z-index: 1000;' : ''}
          ">
            <span style="transform: rotate(45deg); display: block;">Q</span>
          </div>`
        : `<div style="
            background: #64748b;
            color: white;
            height: 22px;
            width: 22px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 2px 6px rgba(0,0,0,0.2);
            border: 2px solid white;
            font-size: 10px;
          ">
            <span>•</span>
          </div>`;

      const customIcon = L.divIcon({
        html: iconHtml,
        className: 'custom-map-pin',
        iconSize: [30, 30],
        iconAnchor: [15, 30],
        popupAnchor: [0, -30],
      });

      const marker = L.marker([lat, lng], { icon: customIcon });

      // Popup Content
      const popupHtml = `
        <div style="font-family: sans-serif; min-width: 180px; padding: 4px;">
          <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
            <span style="
              font-size: 9px;
              font-weight: bold;
              padding: 2px 6px;
              border-radius: 6px;
              background: ${isOnQue ? '#e0f2fe; color: #0284c7' : '#f1f5f9; color: #475569'};
              text-transform: uppercase;
            ">
              ${isOnQue ? 'On Que' : 'Public Listing'}
            </span>
            <span style="font-size: 11px; color: #f59e0b; font-weight: bold;">★ ${item.ratingAverage || '4.5'}</span>
          </div>
          <strong style="font-size: 13px; color: #0f172a; display: block; line-height: 1.2;">${item.name}</strong>
          <span style="font-size: 11px; color: #64748b; display: block; margin-top: 2px;">${item.address?.city || ''} &bull; ${item.category}</span>
          ${
            isOnQue && item.queueStats?.isOpen
              ? `<div style="margin-top: 6px; font-size: 11px; color: #16a34a; font-weight: bold;">
                  ● Queue Open (${item.queueStats.waitingCount} waiting)
                </div>`
              : ''
          }
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        onSelectBusiness(item);
      });

      markersGroup.addLayer(marker);
      bounds.extend([lat, lng]);
    });

    if (bounds.isValid() && results.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
  }, [results, selectedBusiness, onSelectBusiness]);

  return (
    <div className="relative h-full w-full rounded-2xl overflow-hidden border border-[hsl(var(--border))] shadow-inner">
      <div ref={mapContainerRef} className="h-full w-full z-10" />
    </div>
  );
}
