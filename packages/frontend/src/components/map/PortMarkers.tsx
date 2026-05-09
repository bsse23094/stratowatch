import { CircleMarker, Tooltip } from 'react-leaflet';

export function PortMarkers({ ports }: { ports: any[] }) {
  return (
    <>
      {ports.map((port: any) => (
        <CircleMarker
          key={port.id}
          center={port.position}
          radius={4}
          pathOptions={{
            color: '#b388ff',
            fillColor: '#b388ff',
            fillOpacity: 0.42,
            opacity: 0.62,
            weight: 1.4,
          }}
        >
          <Tooltip direction="top" offset={[0, -8]} permanent={false}>
            <span className="text-xs font-mono">{port.name} ({port.id})</span>
          </Tooltip>
        </CircleMarker>
      ))}
    </>
  );
}
