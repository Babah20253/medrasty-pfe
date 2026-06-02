import { SuperAdminPreview } from '@/components/dashboard/Super-admin/SuperAdminPreview';
import { RolePortalPage } from '@/components/medrasty/RolePortalPage';
import { getRoleById } from '@/lib/roles';

const SuperAdminPage = () => {
  const role = getRoleById('super-admin');
  if (!role) return null;

  return <RolePortalPage role={role} preview={<SuperAdminPreview />} />;
};

export default SuperAdminPage;
