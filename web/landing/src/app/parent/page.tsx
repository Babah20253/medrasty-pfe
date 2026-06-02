import { ParentPreview } from '@/components/dashboard/Parent/ParentPreview';
import { RolePortalPage } from '@/components/medrasty/RolePortalPage';
import { getRoleById } from '@/lib/roles';

const ParentPage = () => {
  const role = getRoleById('parent');
  if (!role) return null;

  return <RolePortalPage role={role} preview={<ParentPreview />} />;
};

export default ParentPage;
