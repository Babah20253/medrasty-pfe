import { getRoleById } from '@/lib/roles';

import { DashboardPreviewCard } from '../DashboardPreviewCard';

const DirecteurPreview = () => {
  const role = getRoleById('directeur');
  if (!role) return null;

  return (
    <DashboardPreviewCard role={role}>
      <div className="space-y-2 text-xs text-gray-600">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded bg-blue-50 p-2 text-center">
            <div className="font-bold text-blue-700">94%</div>
            <div>Présence</div>
          </div>
          <div className="rounded bg-blue-50 p-2 text-center">
            <div className="font-bold text-blue-700">87</div>
            <div>Moyenne</div>
          </div>
        </div>
        <div className="h-6 rounded bg-blue-100" />
      </div>
    </DashboardPreviewCard>
  );
};

export { DirecteurPreview };
