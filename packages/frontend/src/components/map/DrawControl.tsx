import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { useApp } from '../../contexts/SocketContext';
import '@geoman-io/leaflet-geoman-free';

export function DrawControl() {
  const map = useMap();
  const { socket } = useApp();

  useEffect(() => {
    if (!map) return;

    // Add geoman draw controls
    map.pm.addControls({
      position: 'topleft',
      drawCircle: false,
      drawCircleMarker: false,
      drawMarker: false,
      drawPolyline: false,
      drawRectangle: true,
      drawPolygon: true,
      editMode: false,
      dragMode: false,
      cutPolygon: false,
      rotateMode: false,
    });

    // Custom toolbar styling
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
      // Close the polygon
      if (coordinates.length > 0) {
        coordinates.push(coordinates[0]);
      }

      // Send zone to backend via socket
      socket.emit('command:create_zone', {
        name: `Zone ${Date.now().toString(36).toUpperCase()}`,
        coordinates,
        kind: 'restricted',
      });

      // Remove the drawn layer (backend will broadcast the zone)
      map.removeLayer(layer);
    });

    return () => {
      map.pm.removeControls();
      map.off('pm:create');
    };
  }, [map, socket]);

  return null;
}
