import { SecretaryPreview } from '@/components/dashboard/Secretary/SecretaryPreview';
import { RolePortalPage } from '@/components/medrasty/RolePortalPage';
import { getRoleById } from '@/lib/roles';

const SecretaryPage = () => {
  const role = getRoleById('secretary');
  if (!role) return null;

  return <RolePortalPage role={role} preview={<SecretaryPreview />} />;
};

export default SecretaryPage;
