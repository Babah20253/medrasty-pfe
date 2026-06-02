import { SupervisorPreview } from '@/components/dashboard/Supervisor/SupervisorPreview';
import { RolePortalPage } from '@/components/medrasty/RolePortalPage';
import { getRoleById } from '@/lib/roles';

const SupervisorPage = () => {
  const role = getRoleById('supervisor');
  if (!role) return null;

  return <RolePortalPage role={role} preview={<SupervisorPreview />} />;
};

export default SupervisorPage;
