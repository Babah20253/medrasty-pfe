import { DirecteurPreview } from '@/components/dashboard/Directeur/DirecteurPreview';
import { RolePortalPage } from '@/components/medrasty/RolePortalPage';
import { getRoleById } from '@/lib/roles';

const DirecteurPage = () => {
  const role = getRoleById('directeur');
  if (!role) return null;

  return <RolePortalPage role={role} preview={<DirecteurPreview />} />;
};

export default DirecteurPage;
