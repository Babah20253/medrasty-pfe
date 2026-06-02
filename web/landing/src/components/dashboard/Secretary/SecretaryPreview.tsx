import { getRoleById } from '@/lib/roles';

import { DashboardPreviewCard } from '../DashboardPreviewCard';

const SecretaryPreview = () => {
  const role = getRoleById('secretary');
  if (!role) return null;

  return (
    <DashboardPreviewCard role={role}>
      <ul className="space-y-1 text-xs text-gray-600">
        <li className="flex justify-between rounded bg-emerald-50 px-2 py-1">
          <span>Inscriptions en attente</span>
          <span className="font-semibold">23</span>
        </li>
        <li className="flex justify-between rounded bg-gray-100 px-2 py-1">
          <span>Dossiers validés</span>
          <span className="font-semibold">156</span>
        </li>
      </ul>
    </DashboardPreviewCard>
  );
};

export { SecretaryPreview };
