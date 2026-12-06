import { useEffect, useMemo, useState } from 'react';
import { CircleMarker, GeoJSON, MapContainer, Marker, Popup, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import type { PublicServicePoint, Report, Zone } from '../services/api';

const center: [number, number] = [-2.131, 106.109];

const servicePointIcon = L.divIcon({
  className: 'service-point-marker',
  html: '<span aria-hidden="true">+</span>',
  iconSize: [34, 34],
  iconAnchor: [17, 17],
});

function servicePointClusterIcon(count: number) {
  return L.divIcon({
    className: 'service-point-cluster',
    html: `<span>${count}</span>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}

const serviceTypeLabels: Record<PublicServicePoint['type'], string> = {
  DPPPAKB: 'DPPPAKB',
  UPTD_PPA: 'UPTD PPA',
  POLICE: 'Kepolisian',
  HOSPITAL: 'Fasilitas kesehatan',
  OTHER: 'Layanan publik',
};

function safeWebUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

function LocationPicker({ onPick }: { onPick: (point: { lat: number; lng: number }) => void }) {
  useMapEvents({
    click(event) {
      onPick({ lat: Number(event.latlng.lat.toFixed(6)), lng: Number(event.latlng.lng.toFixed(6)) });
    },
  });
  return null;
}

function FitServicePoints({ servicePoints }: { servicePoints: PublicServicePoint[] }) {
  const map = useMap();

  useEffect(() => {
    const points = servicePoints
      .map((point) => [Number(point.lat), Number(point.lng)] as [number, number])
      .filter(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng)
        && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180);
    if (points.length === 1) {
      map.setView(points[0], 14);
    } else if (points.length > 1) {
      map.fitBounds(L.latLngBounds(points), { padding: [32, 32], maxZoom: 13 });
    }
  }, [map, servicePoints]);

  return null;
}

function ZoomTracker({ onZoomChange }: { onZoomChange: (zoom: number) => void }) {
  const map = useMapEvents({
    zoomend() {
      onZoomChange(map.getZoom());
    },
  });

  useEffect(() => onZoomChange(map.getZoom()), [map, onZoomChange]);
  return null;
}

function ClusterMarker({ points }: { points: PublicServicePoint[] }) {
  const map = useMap();
  const bounds = L.latLngBounds(points.map((point) => [Number(point.lat), Number(point.lng)]));
  const centerPoint = bounds.getCenter();

  return (
    <Marker
      position={[centerPoint.lat, centerPoint.lng]}
      icon={servicePointClusterIcon(points.length)}
      eventHandlers={{ click: () => map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 }) }}
    >
      <Tooltip permanent direction="top" className="service-point-tooltip">
        {points.length} titik layanan · klik untuk perbesar
      </Tooltip>
    </Marker>
  );
}

function groupNearbyServicePoints(points: PublicServicePoint[]) {
  const groups: PublicServicePoint[][] = [];
  points.forEach((point) => {
    const group = groups.find((candidate) => candidate.some((other) => (
      Math.abs(Number(other.lat) - Number(point.lat)) <= 0.05
      && Math.abs(Number(other.lng) - Number(point.lng)) <= 0.05
    )));
    if (group) group.push(point);
    else groups.push([point]);
  });
  return groups;
}

interface MapViewProps {
  servicePoints: PublicServicePoint[];
  zones: Zone[];
  incidents?: Report[];
  selectedPoint?: { lat: number; lng: number } | null;
  onPick?: (point: { lat: number; lng: number }) => void;
  fitServicePoints?: boolean;
  height?: string;
}

export default function MapView({
  servicePoints,
  zones,
  incidents = [],
  selectedPoint,
  onPick,
  fitServicePoints = false,
  height = '360px',
}: MapViewProps) {
  const [mapZoom, setMapZoom] = useState(13);
  const servicePointGroups = useMemo(() => groupNearbyServicePoints(servicePoints), [servicePoints]);
  const showClusters = fitServicePoints && mapZoom < 10;
  const zoneStyles = useMemo(() => ({
    style: (feature?: GeoJSON.Feature) => {
      const risk = feature?.properties?.riskLevel;
      const color = risk === 'HIGH_ALERT_HOTSPOT' ? '#b96752' : risk === 'MEDIUM_RISK' ? '#bd9864' : '#688d70';
      return { color, weight: 2, fillColor: color, fillOpacity: 0.16 };
    },
  }), []);
  const zoneFeatures: GeoJSON.Feature[] = zones.map((zone) => ({
    type: 'Feature',
    properties: { riskLevel: zone.riskLevel },
    geometry: zone.geometry,
  }));

  return (
    <MapContainer center={center} zoom={13} scrollWheelZoom={false} style={{ height, width: '100%' }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {fitServicePoints && <>
        <FitServicePoints servicePoints={servicePoints} />
        <ZoomTracker onZoomChange={setMapZoom} />
      </>}
      {onPick && <LocationPicker onPick={onPick} />}
      {zones.map((zone, index) => (
        <GeoJSON
          key={zone.id}
          data={zoneFeatures[index]}
          style={zoneStyles.style}
        >
          <Popup>{zone.label} · {zone.riskLevel.replaceAll('_', ' ')}</Popup>
        </GeoJSON>
      ))}
      {showClusters && servicePointGroups.filter((group) => group.length > 1).map((group) => (
        <ClusterMarker key={group.map((point) => point.id).join('-')} points={group} />
      ))}
      {(showClusters
        ? servicePointGroups.filter((group) => group.length === 1).map((group) => group[0])
        : servicePoints).map((point) => {
        const officialUrl = safeWebUrl(point.officialUrl);
        const labelDirection = point.type === 'DPPPAKB' ? 'left' : point.type === 'HOSPITAL' ? 'right' : 'top';
        const typeLabel = point.type === 'DPPPAKB' && point.name.includes('Kabupaten Belitung')
          ? 'Dinas Sosial & Perlindungan Perempuan/Anak'
          : serviceTypeLabels[point.type];
        const label = point.type === 'DPPPAKB'
          ? point.name.includes('Kabupaten Belitung') ? 'Dinsos & PPA Belitung' : 'DPPPAKB'
          : point.name;
        return (
          <Marker key={point.id} position={[Number(point.lat), Number(point.lng)]} icon={servicePointIcon}>
            <Tooltip permanent={!fitServicePoints || mapZoom >= 10} direction={labelDirection} className="service-point-tooltip">
              {label}
            </Tooltip>
            <Popup>
              <strong>{point.name}</strong><br />
              {typeLabel}<br />
              {point.address}<br />
              {point.hotline
                ? <>Kontak: <a href={`tel:${point.hotline}`}>{point.hotline}</a></>
                : 'Kontak publik belum tersedia'}
              {officialUrl && <><br /><a href={officialUrl} target="_blank" rel="noopener noreferrer">Situs resmi</a></>}
            </Popup>
          </Marker>
        );
      })}
      {incidents.filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng)).map((item) => (
        <CircleMarker
          key={item.id}
          center={[item.lat as number, item.lng as number]}
          radius={item.urgency === 'URGENT' ? 8 : 6}
          pathOptions={{
            color: item.urgency === 'URGENT' ? '#a84e40' : '#96745B',
            fillOpacity: 0.75,
          }}
        >
          <Popup>Laporan #{item.id} · {item.category.replaceAll('_', ' ')} · {item.status.replaceAll('_', ' ')}</Popup>
        </CircleMarker>
      ))}
      {selectedPoint && (
        <Marker position={[selectedPoint.lat, selectedPoint.lng]}>
          <Popup>Lokasi laporan yang dipilih</Popup>
        </Marker>
      )}
    </MapContainer>
  );
}
