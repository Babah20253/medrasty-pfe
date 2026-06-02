import { getRoleById } from '@/lib/roles';

import { DashboardPreviewCard } from '../DashboardPreviewCard';

const TeacherPreview = () => {
  const role = getRoleById('teacher');
  if (!role) return null;

  return (
    <DashboardPreviewCard role={role}>
      <div className="space-y-2 text-xs text-gray-600">
        <div className="rounded bg-cyan-50 px-2 py-1 font-medium text-cyan-800">
          Prochain cours : Maths · 10h30
        </div>
        <div className="flex gap-1">
          <span className="rounded bg-gray-100 px-2 py-0.5">6A</span>
          <span className="rounded bg-gray-100 px-2 py-0.5">5B</span>
        </div>
      </div>
    </DashboardPreviewCard>
  );
};

export { TeacherPreview };
