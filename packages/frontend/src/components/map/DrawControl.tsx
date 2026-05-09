import { useEffect, useState } from 'react';
import { useMap } from 'react-leaflet';
import { useApp } from '../../contexts/SocketContext';
import { MapPinned } from 'lucide-react';
import '@geoman-io/leaflet-geoman-free';

export function DrawControl() {
  const map = useMap();
  const { socket } = useApp();
  const [drawing, setDrawing] = useState(false);

  useEffect(() => {
    if (!map) return;

    map.pm.setGlobalOptions({
      pathOptions: {
        color: '#ff3d3d',
        fillColor: '#ff3d3d',
        fillOpacity: 0.15,
      },
    });

    // Listen for polygon creation
    map.on('pm:create', (e: any) => {
      const layer = e.layer;
      const latlngs = layer.getLatLngs()[0];
      const coordinates = latlngs.map((ll: any) => [ll.lat, ll.lng] as [number, number]);
      if (coordinates.length > 0) {
        coordinates.push(coordinates[0]);
      }

      socket.emit('command:create_zone', {
        name: `Zone ${Date.now().toString(36).toUpperCase()}`,
        coordinates,
        kind: 'restricted',
      });

      map.removeLayer(layer);
      map.pm.disableDraw();
      setDrawing(false);
    });

    map.on('pm:drawstart', () => setDrawing(true));
    map.on('pm:drawend', () => setDrawing(false));

    return () => {
      map.off('pm:create');
      map.off('pm:drawstart');
      map.off('pm:drawend');
      map.pm.disableDraw();
    };
  }, [map, socket]);

  const toggleDraw = () => {
    if (drawing) {
      map.pm.disableDraw();
      setDrawing(false);
      return;
    }

    map.pm.enableDraw('Polygon', {
      snappable: true,
      pathOptions: {
        color: '#ff5b6e',
        fillColor: '#ff5b6e',
        fillOpacity: 0.12,
      },
    });
    setDrawing(true);
  };

  return (
    <button
      type="button"
      className={`map-rail-button draw ${drawing ? 'active' : ''}`}
      onClick={toggleDraw}
      title={drawing ? 'Cancel drawing' : 'Draw restricted zone'}
    >
      <MapPinned size={18} />
      <span>{drawing ? 'Cancel' : 'Draw'}</span>
    </button>
  );
}
