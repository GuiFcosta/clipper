import L from 'leaflet';
import { LocateFixed, Minus, Plus } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Circle, MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import { DEFAULT_PORTUGAL_CENTER, type GeoCoordinate } from '../../lib/geocoding';

export interface InteractiveMapPin {
  id: string;
  name: string;
  shortLabel: string;
  address: string;
  neighborhood?: string;
  lat: number;
  lng: number;
  nextSlot?: string;
  isLastSpot?: boolean;
}

interface ClipperInteractiveMapProps {
  pins: InteractiveMapPin[];
  selectedPinId: string | null;
  onSelectPin: (id: string) => void;
  userLocation?: GeoCoordinate | null;
  onLocateUser?: () => void;
  radiusKm?: number;
  defaultZoom?: number;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildShopDivIcon(pin: InteractiveMapPin, isActive: boolean): L.DivIcon {
  const labelText = pin.nextSlot
    ? `${escapeHtml(pin.shortLabel)} • ${escapeHtml(pin.nextSlot)}`
    : escapeHtml(pin.shortLabel);

  const bgClass = isActive
    ? 'background:#D94E1F;color:#FFFFFF;border:1.5px solid #FFFFFF;box-shadow:0 10px 24px -4px rgba(217,78,31,0.45);transform:translate(-50%,-50%) scale(1.06);z-index:40;'
    : 'background:#FFFFFF;color:#191F28;border:1px solid #E2E5E9;box-shadow:0 4px 14px -2px rgba(25,31,40,0.14);transform:translate(-50%,-50%);z-index:20;';

  const dotHtml = isActive
    ? '<span style="width:6px;height:6px;border-radius:9999px;background:#FFFFFF;display:inline-block;flex-shrink:0;"></span>'
    : '<span style="width:6px;height:6px;border-radius:9999px;background:#16A34A;display:inline-block;flex-shrink:0;"></span>';

  return L.divIcon({
    className: 'clipper-leaflet-pin',
    html: `
      <div style="
        position:absolute;
        left:0;
        top:0;
        display:inline-flex;
        align-items:center;
        gap:6px;
        padding:6px 12px;
        border-radius:9999px;
        font-family:'Inter',system-ui,sans-serif;
        font-size:12px;
        font-weight:600;
        white-space:nowrap;
        cursor:pointer;
        transition:all 180ms ease;
        ${bgClass}
      " title="${escapeHtml(pin.name)} — ${escapeHtml(pin.address)}">
        ${dotHtml}
        <span>${labelText}</span>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function buildUserLocationDivIcon(): L.DivIcon {
  return L.divIcon({
    className: 'clipper-user-location-pin',
    html: `
      <div style="position:relative;width:28px;height:28px;transform:translate(-14px,-14px);display:flex;align-items:center;justify-content:center;">
        <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(25,31,40,0.16);animation:ping 2s cubic-bezier(0,0,0.2,1) infinite;"></span>
        <span style="position:relative;width:12px;height:12px;border-radius:9999px;background:#191F28;border:2.5px solid #FFFFFF;box-shadow:0 2px 8px rgba(0,0,0,0.25);"></span>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function MapViewportController({
  pins,
  selectedPin,
  userLocation,
}: {
  pins: InteractiveMapPin[];
  selectedPin: InteractiveMapPin | null;
  userLocation?: GeoCoordinate | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (selectedPin && Number.isFinite(selectedPin.lat) && Number.isFinite(selectedPin.lng)) {
      map.flyTo([selectedPin.lat, selectedPin.lng], Math.max(map.getZoom(), 14), {
        duration: 0.65,
      });
    }
  }, [map, selectedPin?.id, selectedPin?.lat, selectedPin?.lng]);

  useEffect(() => {
    if (pins.length === 0 && userLocation) {
      map.flyTo([userLocation.lat, userLocation.lng], 14, { duration: 0.6 });
    }
  }, [map, pins.length, userLocation]);

  return null;
}

function MapCustomControls({ onLocateUser }: { onLocateUser?: () => void }) {
  const map = useMap();

  return (
    <div className="absolute bottom-4 right-4 z-[500] flex flex-col bg-surface-paper/95 backdrop-blur-md border border-outline rounded-lg shadow-sm overflow-hidden divide-y divide-outline">
      {onLocateUser && (
        <button
          type="button"
          aria-label="Centrar na minha localização"
          title="Usar a minha localização atual"
          onClick={onLocateUser}
          className="w-9 h-9 flex items-center justify-center text-on-surface hover:bg-surface-container hover:text-accent transition-colors cursor-pointer"
        >
          <LocateFixed className="w-4 h-4" />
        </button>
      )}
      <button
        type="button"
        aria-label="Aumentar zoom"
        onClick={() => map.zoomIn()}
        className="w-9 h-9 flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4" />
      </button>
      <button
        type="button"
        aria-label="Diminuir zoom"
        onClick={() => map.zoomOut()}
        className="w-9 h-9 flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
      >
        <Minus className="w-4 h-4" />
      </button>
    </div>
  );
}

export function ClipperInteractiveMap({
  pins,
  selectedPinId,
  onSelectPin,
  userLocation,
  onLocateUser,
  radiusKm,
  defaultZoom = 14,
}: ClipperInteractiveMapProps) {
  const selectedPin = useMemo(
    () => pins.find((p) => p.id === selectedPinId) ?? pins[0] ?? null,
    [pins, selectedPinId],
  );

  const initialCenter: [number, number] = useMemo(() => {
    if (selectedPin && Number.isFinite(selectedPin.lat) && Number.isFinite(selectedPin.lng)) {
      return [selectedPin.lat, selectedPin.lng];
    }
    if (userLocation && Number.isFinite(userLocation.lat) && Number.isFinite(userLocation.lng)) {
      return [userLocation.lat, userLocation.lng];
    }
    return [DEFAULT_PORTUGAL_CENTER.lat, DEFAULT_PORTUGAL_CENTER.lng];
  }, [selectedPin, userLocation]);

  const userIcon = useMemo(() => buildUserLocationDivIcon(), []);

  return (
    <div className="relative w-full h-full">
      <MapContainer
        center={initialCenter}
        zoom={defaultZoom}
        zoomControl={false}
        scrollWheelZoom={true}
        className="w-full h-full z-0"
        style={{ width: '100%', height: '100%', background: '#EEF1F4' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />

        <MapViewportController
          pins={pins}
          selectedPin={selectedPin}
          userLocation={userLocation}
        />

        {userLocation && (
          <>
            <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon} />
            {radiusKm && (
              <Circle
                center={[userLocation.lat, userLocation.lng]}
                radius={radiusKm * 1000}
                pathOptions={{
                  color: '#D94E1F',
                  weight: 1.5,
                  fillColor: '#D94E1F',
                  fillOpacity: 0.05,
                  dashArray: '4 6',
                }}
              />
            )}
          </>
        )}

        {pins.map((pin) => {
          const isActive = selectedPin?.id === pin.id;
          return (
            <Marker
              key={pin.id}
              position={[pin.lat, pin.lng]}
              icon={buildShopDivIcon(pin, isActive)}
              eventHandlers={{
                click: () => onSelectPin(pin.id),
              }}
            />
          );
        })}

        <MapCustomControls onLocateUser={onLocateUser} />
      </MapContainer>
    </div>
  );
}
