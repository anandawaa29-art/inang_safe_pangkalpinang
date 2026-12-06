import MapView from '../components/MapView';
import type { MapData } from '../domain';

function MapPage({ mapData }: { mapData: MapData }) {
  return (
    <section className="map-only-page" aria-label="Peta perlindungan">
      <MapView
        servicePoints={mapData.servicePoints}
        zones={[]}
        fitServicePoints
        height="min(78vh, 760px)"
      />
    </section>
  );
}

export default MapPage;
