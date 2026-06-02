import { TeacherPreview } from '@/components/dashboard/Teacher/TeacherPreview';
import { RolePortalPage } from '@/components/medrasty/RolePortalPage';
import { getRoleById } from '@/lib/roles';

const TeacherPage = () => {
  const role = getRoleById('teacher');
  if (!role) return null;

  return <RolePortalPage role={role} preview={<TeacherPreview />} />;
};

export default TeacherPage;
