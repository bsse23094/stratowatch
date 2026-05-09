import { DistressWizard } from './DistressWizard';

export function DistressModal({ shipId, shipName, onClose }: {
  shipId: string;
  shipName: string;
  onClose: () => void;
}) {
  return <DistressWizard shipId={shipId} shipName={shipName} onClose={onClose} />;
}
