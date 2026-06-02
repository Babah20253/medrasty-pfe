import { DirecteurPreview } from '@/components/dashboard/Directeur/DirecteurPreview';
import { ParentPreview } from '@/components/dashboard/Parent/ParentPreview';
import { SecretaryPreview } from '@/components/dashboard/Secretary/SecretaryPreview';
import { SuperAdminPreview } from '@/components/dashboard/Super-admin/SuperAdminPreview';
import { SupervisorPreview } from '@/components/dashboard/Supervisor/SupervisorPreview';
import { TeacherPreview } from '@/components/dashboard/Teacher/TeacherPreview';

const DashboardPreviewSection = () => (
  <section id="apercu" className="py-16">
    <div className="mx-auto max-w-screen-xl px-4">
      <div className="mb-12 text-center">
        <h2 className="text-4xl font-bold text-gray-900">
          Aperçu des tableaux de bord
        </h2>
        <p className="mt-4 text-xl text-gray-600">
          Chaque rôle dispose d&apos;un espace dédié et adapté à ses missions
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <SuperAdminPreview />
        <DirecteurPreview />
        <SecretaryPreview />
        <SupervisorPreview />
        <TeacherPreview />
        <ParentPreview />
      </div>
    </div>
  </section>
);

export { DashboardPreviewSection };
