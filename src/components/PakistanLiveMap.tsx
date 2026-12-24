import React, { useEffect, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  MapMouseEvent,
  Pin,
  useAdvancedMarkerRef,
  useMap,
} from '@vis.gl/react-google-maps';
import { Crosshair, MapPin, Plus } from 'lucide-react';
import {
  findNearestPakistanCity,
  getPinColor,
  PAKISTAN_CENTER,
  PAKISTAN_CITIES,
  PROBLEM_CATEGORY_LABELS,
  PROBLEM_PRIORITY_LABELS,
  PROBLEM_STATUS_LABELS,
  PublicProblemPin,
} from '../types/app';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || '';

interface MapCameraControllerProps {
  center: { lat: number; lng: number };
  zoom: number;
  requestKey: string;
}

const MapCameraController: React.FC<MapCameraControllerProps> = ({ center, zoom, requestKey }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    map.panTo(center);
    map.setZoom(zoom);
  }, [map, center.lat, center.lng, zoom, requestKey]);

  return null;
};

interface PinMarkerProps {
  pin: PublicProblemPin;
  selected: boolean;
  onSelect: (pin: PublicProblemPin) => void;
  onCloseInfo: () => void;
  onOpenReport: (pin: PublicProblemPin) => void;
}

const ProblemPinMarker: React.FC<PinMarkerProps> = ({
  pin,
  selected,
  onSelect,
  onCloseInfo,
  onOpenReport,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const color = getPinColor(pin.priority, pin.status);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: pin.lat, lng: pin.lng }}
        title={`${pin.title} (${pin.city})`}
        onClick={() => onSelect(pin)}
      >
        <Pin
          background={color}
          borderColor="#FFFFFF"
          glyphColor="#FFFFFF"
          scale={selected ? 1.25 : 1.0}
        />
      </AdvancedMarker>

      {selected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onCloseInfo}>
          <div className="p-1 text-slate-900 space-y-1.5">
            <p className="text-[11px] font-mono text-slate-500">
              {pin.referenceCode} · {pin.city}
            </p>
            <p className="text-sm font-bold leading-snug">{pin.title}</p>
            <p className="text-xs text-slate-600">
              {PROBLEM_CATEGORY_LABELS[pin.category]} · {PROBLEM_STATUS_LABELS[pin.status]} ·{' '}
              {PROBLEM_PRIORITY_LABELS[pin.priority]}
            </p>
            {pin.aiSeverityScore > 0 && (
              <div className="pt-1 border-t border-slate-200 text-xs">
                <p className="font-semibold text-cyan-800">
                  Severity Score: {pin.aiSeverityScore}/10
                </p>
                {pin.aiCritique && (
                  <p className="text-slate-600 mt-0.5 leading-snug">{pin.aiCritique}</p>
                )}
              </div>
            )}
            <button
              type="button"
              onClick={() => onOpenReport(pin)}
              className="mt-1.5 w-full py-1.5 px-3 rounded-lg bg-[#0891B2] text-white text-xs font-semibold hover:bg-[#0E7490] cursor-pointer"
            >
              Inspect Details
            </button>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface PakistanLiveMapProps {
  pins: PublicProblemPin[];
  selectedCity: string;
  onSelectPin: (pin: PublicProblemPin) => void;
  onReportAtLocation: (city: string, lat: number, lng: number) => void;
  heightClass?: string;
}

export const PakistanLiveMap: React.FC<PakistanLiveMapProps> = ({
  pins,
  selectedCity,
  onSelectPin,
  onReportAtLocation,
  heightClass = 'h-[420px] sm:h-[500px]',
}) => {
  const [activePinId, setActivePinId] = useState<string | null>(null);
  const [droppedPin, setDroppedPin] = useState<{ lat: number; lng: number; city: string } | null>(
    null,
  );
  const [camera, setCamera] = useState<{ center: { lat: number; lng: number }; zoom: number; key: string }>({
    center: PAKISTAN_CENTER,
    zoom: 5,
    key: 'all',
  });

  useEffect(() => {
    if (selectedCity === 'all') {
      setCamera({ center: PAKISTAN_CENTER, zoom: 5, key: `all-${Date.now()}` });
      return;
    }
    const found = PAKISTAN_CITIES.find((c) => c.name === selectedCity);
    if (found) {
      setCamera({ center: { lat: found.lat, lng: found.lng }, zoom: 11, key: `${found.name}-${Date.now()}` });
    }
  }, [selectedCity]);

  const handleMapClick = (e: MapMouseEvent) => {
    const latLng = e.detail?.latLng;
    if (!latLng) return;
    const nearest = findNearestPakistanCity(latLng.lat, latLng.lng);
    setActivePinId(null);
    setDroppedPin({ lat: latLng.lat, lng: latLng.lng, city: nearest.name });
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const nearest = findNearestPakistanCity(lat, lng);
        setDroppedPin({ lat, lng, city: nearest.name });
        setCamera({ center: { lat, lng }, zoom: 13, key: `gps-${Date.now()}` });
      },
      () => {
        // user denied or unavailable
      },
      { timeout: 8000 },
    );
  };

  if (!MAPS_API_KEY) {
    return (
      <div className={`${heightClass} rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A1628] flex flex-col items-center justify-center p-6 text-center`}>
        <MapPin className="w-8 h-8 text-cyan-600 mb-2" />
        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Google Maps API key not configured
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
          Enable Google Maps in Settings to display live problem pins across Pakistan.
        </p>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900`}>
      <APIProvider apiKey={MAPS_API_KEY} libraries={['marker']} language="en" region="PK">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={PAKISTAN_CENTER}
          defaultZoom={5}
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          onClick={handleMapClick}
          className="w-full h-full"
        >
          <MapCameraController
            center={camera.center}
            zoom={camera.zoom}
            requestKey={camera.key}
          />

          {pins.map((pin) => (
            <ProblemPinMarker
              key={pin.id}
              pin={pin}
              selected={activePinId === pin.id}
              onSelect={(p) => {
                setDroppedPin(null);
                setActivePinId(p.id);
              }}
              onCloseInfo={() => setActivePinId(null)}
              onOpenReport={(p) => {
                setActivePinId(null);
                onSelectPin(p);
              }}
            />
          ))}

          {droppedPin && (
            <AdvancedMarker position={{ lat: droppedPin.lat, lng: droppedPin.lng }}>
              <Pin background="#0891B2" borderColor="#FFFFFF" glyphColor="#FFFFFF" scale={1.15} />
            </AdvancedMarker>
          )}
        </GoogleMap>
      </APIProvider>

      {/* Top-right live GPS locate button */}
      <button
        type="button"
        onClick={handleUseMyLocation}
        aria-label="Center on my location"
        className="absolute top-3 right-3 min-h-[42px] px-3 rounded-xl bg-white/95 dark:bg-[#0A1628]/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold shadow-sm inline-flex items-center gap-1.5 hover:bg-white cursor-pointer"
      >
        <Crosshair className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
        <span className="hidden sm:inline">My Location</span>
      </button>

      {/* Action bar when user clicks the map to drop a pin */}
      {droppedPin && (
        <div className="absolute bottom-3 left-3 right-3 sm:left-auto sm:right-3 sm:w-80 bg-white/95 dark:bg-[#0A1628]/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 shadow-lg flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              Pin near {droppedPin.city}
            </p>
            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {droppedPin.lat.toFixed(4)}, {droppedPin.lng.toFixed(4)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const dp = droppedPin;
              setDroppedPin(null);
              onReportAtLocation(dp.city, dp.lat, dp.lng);
            }}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#0891B2] text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-[#0E7490] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Report Here
          </button>
        </div>
      )}

      {/* Compact legend */}
      {!droppedPin && (
        <div className="absolute bottom-3 left-3 bg-white/92 dark:bg-[#0A1628]/92 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-700 dark:text-slate-300 shadow-sm">
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#E11D48]" />Emergency</span>
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#D97706]" />High</span>
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#0891B2]" />Medium</span>
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#059669]" />Resolved</span>
        </div>
      )}
    </div>
  );
};
