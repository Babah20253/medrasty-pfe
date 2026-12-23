import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { MedrastyProvider, useMedrasty } from './context/MedrastyContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import Loader from './components/Loader';
import SuperAdminLayout from './layouts/SuperAdminLayout';
import DashboardPage from './pages/DashboardPage';
import InstitutionPage from './pages/InstitutionPage';
import AllInstitutionsPage from './pages/AllInstitutionsPage';
import EcolesPage from './pages/EcolesPage';
import UniversitesPage from './pages/UniversitesPage';
import AcademiquePage from './pages/AcademiquePage';
import CyclesPage from './pages/CyclesPage';
import NiveauxPage from './pages/NiveauxPage';
import DepartementsFlow from './pages/onboarding/DepartementsFlow';
import SpecialitesFlow from './pages/onboarding/SpecialitesFlow';
import ModulesFlow from './pages/onboarding/ModulesFlow';
import MatieresFlow from './pages/onboarding/MatieresFlow';
import DepartementsManagePage from './pages/manage/DepartementsManagePage';
import DepartementsListPage from './pages/manage/DepartementsListPage';
import ModulesManagePage from './pages/manage/ModulesManagePage';
import ModulesListPage from './pages/manage/ModulesListPage';
import MatieresManagePage from './pages/manage/MatieresManagePage';
import MatieresListPage from './pages/manage/MatieresListPage';
import SuperAdminProfilePage from './pages/SuperAdminProfilePage';
import SuperAdminSettingsPage from './pages/SuperAdminSettingsPage';
import EditInstitutionPage from './pages/EditInstitutionPage';
import InstitutionDocumentsPage from './pages/InstitutionDocumentsPage';
import DocumentsPage from './pages/DocumentsPage';
import AdminActivityLogsPage from './pages/AdminActivityLogsPage';
import SharedSettingsPage from './pages/SharedSettingsPage';
import ManagerLayout from './layouts/ManagerLayout';
import { ManagerProvider } from './context/ManagerContext';
import ManagerDashboardPage from './pages/manager/ManagerDashboardPage';
import ManagerActivityLogsPage from './pages/manager/ManagerActivityLogsPage';
import ManagerProfilePage from './pages/manager/ManagerProfilePage';
import StudentsSectionsPage from './pages/manager/StudentsSectionsPage';
import StaffPage from './pages/manager/StaffPage';
import ClassesPage from './pages/manager/ClassesPage';
import AttendancePage from './pages/manager/AttendancePage';
import AnnouncementsPage from './pages/manager/AnnouncementsPage';
import DirectorSecretairesPage from './pages/manager/DirectorSecretairesPage';
import DirectorCreateSecretairePage from './pages/manager/DirectorCreateSecretairePage';
import DirectorDemandesPage from './pages/manager/DirectorDemandesPage';
import DirectorChangePasswordPage from './pages/manager/DirectorChangePasswordPage';
import DirectorStatsPage from './pages/manager/DirectorStatsPage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import ChangePhonePage from './pages/ChangePhonePage';
import SecretaryLayout from './layouts/SecretaryLayout';
import { SecretaryProvider } from './context/SecretaryContext';
import SecretaryDashboardPage from './pages/secretary/SecretaryDashboardPage';
import SecretaryProfilePage from './pages/secretary/SecretaryProfilePage';
import SecretaryPersonnelPage from './pages/secretary/SecretaryPersonnelPage';
import SecretaryPersonnelCreatePage from './pages/secretary/SecretaryPersonnelCreatePage';
import SecretaryClassesPage from './pages/secretary/SecretaryClassesPage';
import SecretaryClassesCreatePage from './pages/secretary/SecretaryClassesCreatePage';
import SecretaryElevesPage from './pages/secretary/SecretaryElevesPage';
import SecretaryElevesCreatePage from './pages/secretary/SecretaryElevesCreatePage';
import SecretaryElevesEditPage from './pages/secretary/SecretaryElevesEditPage';
import SecretaryElevesDocumentsPage from './pages/secretary/SecretaryElevesDocumentsPage';
import SecretaryActivityLogsPage from './pages/secretary/SecretaryActivityLogsPage';
import SecretaryEnrollmentFormPage from './pages/secretary/SecretaryEnrollmentFormPage';
import SecretaryEnrollmentRequestsPage from './pages/secretary/SecretaryEnrollmentRequestsPage';
import SecretaryEnrollmentLinksPage from './pages/secretary/SecretaryEnrollmentLinksPage';
import SecretaryMessagesPage from './pages/secretary/SecretaryMessagesPage';
import EnrollmentPublicPage from './pages/EnrollmentPublicPage';
import SecretaryAffectationsPage from './pages/secretary/SecretaryAffectationsPage';
import SecretaryAffectationsCreatePage from './pages/secretary/SecretaryAffectationsCreatePage';
import SecretaryDemandesPage from './pages/secretary/SecretaryDemandesPage';
import SecretaryDemandesCreatePage from './pages/secretary/SecretaryDemandesCreatePage';
import SecretaryPersonnelEditPage from './pages/secretary/SecretaryPersonnelEditPage';
import SecretaryClassesEditPage from './pages/secretary/SecretaryClassesEditPage';
import ParentLayout from './layouts/ParentLayout';
import { ParentProvider } from './context/ParentContext';
import ParentDashboardPage from './pages/parent/ParentDashboardPage';
import ParentChildrenPage from './pages/parent/ParentChildrenPage';
import ParentAcademicPage from './pages/parent/ParentAcademicPage';
import ParentAnnouncementsPage from './pages/parent/ParentAnnouncementsPage';
import ParentMessagesPage from './pages/parent/ParentMessagesPage';
import ParentProfilePage from './pages/parent/ParentProfilePage';
import ParentNotificationsPage from './pages/parent/ParentNotificationsPage';
import ParentAbsencesPage from './pages/parent/ParentAbsencesPage';
import TeacherLayout from './layouts/TeacherLayout';
import { TeacherProvider } from './context/TeacherContext';
import TeacherDashboardPage from './pages/teacher/TeacherDashboardPage';
import TeacherClassesPage from './pages/teacher/TeacherClassesPage';
import TeacherSchedulePage from './pages/teacher/TeacherSchedulePage';
import TeacherGradesPage from './pages/teacher/TeacherGradesPage';
import TeacherHomeworkPage from './pages/teacher/TeacherHomeworkPage';
import TeacherAnnouncementsPage from './pages/teacher/TeacherAnnouncementsPage';
import TeacherProfilePage from './pages/teacher/TeacherProfilePage';
import TeacherGradebookPage from './pages/teacher/TeacherGradebookPage';
import TeacherGradebookFormPage from './pages/teacher/TeacherGradebookFormPage';
import TeacherBulletinsPage from './pages/teacher/TeacherBulletinsPage';
import TeacherMessagesPage from './pages/teacher/TeacherMessagesPage';
import SupervisorLayout from './layouts/SupervisorLayout';
import { SupervisorProvider } from './context/SupervisorContext';
import SupervisorDashboardPage from './pages/supervisor/SupervisorDashboardPage';
import SupervisorStudentsPage from './pages/supervisor/SupervisorStudentsPage';
import SupervisorOversightPage from './pages/supervisor/SupervisorOversightPage';
import SupervisorAnnouncementsPage from './pages/supervisor/SupervisorAnnouncementsPage';
import SupervisorAbsencesPage from './pages/supervisor/SupervisorAbsencesPage';
import SupervisorAnnoncesPage from './pages/supervisor/SupervisorAnnoncesPage';
import SupervisorNotificationsPage from './pages/supervisor/SupervisorNotificationsPage';
import SupervisorProfilePage from './pages/supervisor/SupervisorProfilePage';
import './theme/theme.css';
import './App.css';

function RedirectToLanding() {
  const landingUrl = process.env.REACT_APP_LANDING_URL || 'http://localhost:3000';
  window.location.replace(landingUrl);
  return null;
}

function AppContent() {
  const { loading } = useMedrasty();
  if (loading) return <Loader />;
  return (
    <Routes>
              {/* ——— Page d'accueil ——— */}
              <Route path="/" element={<RedirectToLanding />} />

              {/* ——— Page publique (sans connexion) ——— */}
              <Route path="/enroll/:school_code" element={<EnrollmentPublicPage />} />

              {/* ——— Supervisor ——— */}
              <Route path="/supervisor" element={<AuthProvider requiredRole="supervisor"><SupervisorProvider><SupervisorLayout /></SupervisorProvider></AuthProvider>}>
                <Route index element={<SupervisorDashboardPage />} />
                <Route path="absences" element={<SupervisorAbsencesPage />} />
                <Route path="annonces" element={<SupervisorAnnoncesPage />} />
                <Route path="notifications" element={<SupervisorNotificationsPage />} />
                <Route path="students" element={<SupervisorStudentsPage />} />
                <Route path="oversight" element={<SupervisorOversightPage />} />
                <Route path="announcements" element={<SupervisorAnnouncementsPage />} />
                <Route path="profile" element={<SupervisorProfilePage />} />
                <Route path="changer-mot-de-passe" element={<ChangePasswordPage returnPath="/supervisor/profile" />} />
                <Route path="changer-telephone" element={<ChangePhonePage returnPath="/supervisor/profile" />} />
              </Route>

              {/* ——— Teacher ——— */}
              <Route path="/teacher" element={<AuthProvider requiredRole="teacher"><TeacherProvider><TeacherLayout /></TeacherProvider></AuthProvider>}>
                <Route index element={<TeacherDashboardPage />} />
                <Route path="classes" element={<TeacherClassesPage />} />
                <Route path="carnets" element={<TeacherGradebookPage />} />
                <Route path="carnets/creer" element={<TeacherGradebookFormPage />} />
                <Route path="bulletins" element={<TeacherBulletinsPage />} />
                <Route path="releves" element={<TeacherBulletinsPage />} />
                <Route path="schedule" element={<TeacherSchedulePage />} />
                <Route path="grades" element={<TeacherGradesPage />} />
                <Route path="homework" element={<TeacherHomeworkPage />} />
                <Route path="announcements" element={<TeacherAnnouncementsPage />} />
                <Route path="messages" element={<TeacherMessagesPage />} />
                <Route path="profile" element={<TeacherProfilePage />} />
                <Route path="changer-mot-de-passe" element={<ChangePasswordPage returnPath="/teacher/profile" />} />
                <Route path="changer-telephone" element={<ChangePhonePage returnPath="/teacher/profile" />} />
              </Route>

              {/* ——— Parent ——— */}
              <Route path="/parent" element={<AuthProvider requiredRole="parent"><ParentProvider><ParentLayout /></ParentProvider></AuthProvider>}>
                <Route index element={<ParentDashboardPage />} />
                <Route path="children" element={<ParentChildrenPage />} />
                <Route path="academic" element={<ParentAcademicPage />} />
                <Route path="announcements" element={<ParentAnnouncementsPage />} />
                <Route path="messages" element={<Navigate to="/parent/announcements" replace />} />
                <Route path="profile" element={<ParentProfilePage />} />
                <Route path="absences" element={<ParentAbsencesPage />} />
                <Route path="notifications" element={<ParentNotificationsPage />} />
                <Route path="changer-mot-de-passe" element={<ChangePasswordPage returnPath="/parent/profile" />} />
                <Route path="changer-telephone" element={<ChangePhonePage returnPath="/parent/profile" />} />
              </Route>

              {/* ——— Secretary ——— */}
              <Route path="/secretary" element={<AuthProvider requiredRole="secretary"><SecretaryProvider><SecretaryLayout /></SecretaryProvider></AuthProvider>}>
                <Route index element={<SecretaryDashboardPage />} />
                <Route path="personnel" element={<SecretaryPersonnelPage />} />
                <Route path="personnel/creer" element={<SecretaryPersonnelCreatePage />} />
                <Route path="personnel/:id/modifier" element={<SecretaryPersonnelEditPage />} />
                <Route path="classes" element={<SecretaryClassesPage />} />
                <Route path="classes/creer" element={<SecretaryClassesCreatePage />} />
                <Route path="classes/:id/modifier" element={<SecretaryClassesEditPage />} />
                <Route path="eleves" element={<SecretaryElevesPage />} />
                <Route path="eleves/creer" element={<SecretaryElevesCreatePage />} />
                <Route path="eleves/:id/modifier" element={<SecretaryElevesEditPage />} />
                <Route path="eleves/:id/documents" element={<SecretaryElevesDocumentsPage />} />
                <Route path="affectations" element={<SecretaryAffectationsPage />} />
                <Route path="affectations/creer" element={<SecretaryAffectationsCreatePage />} />
                <Route path="demandes" element={<SecretaryDemandesPage />} />
                <Route path="activity-logs" element={<SecretaryActivityLogsPage />} />
                <Route path="enrollment-form" element={<SecretaryEnrollmentFormPage />} />
                <Route path="enrollment-links" element={<SecretaryEnrollmentLinksPage />} />
                <Route path="enrollment-requests" element={<SecretaryEnrollmentRequestsPage />} />
                <Route path="messages" element={<SecretaryMessagesPage />} />
                <Route path="demandes/creer" element={<SecretaryDemandesCreatePage />} />
                <Route path="profile" element={<SecretaryProfilePage />} />
                <Route path="changer-mot-de-passe" element={<ChangePasswordPage returnPath="/secretary/profile" />} />
                <Route path="changer-telephone" element={<ChangePhonePage returnPath="/secretary/profile" />} />
              </Route>

              {/* ——— Manager / Director ——— */}
              <Route path="/manager" element={<AuthProvider requiredRole="director"><ManagerProvider><ManagerLayout /></ManagerProvider></AuthProvider>}>
                <Route index element={<ManagerDashboardPage />} />
                <Route path="eleves" element={<StudentsSectionsPage />} />
                <Route path="personnel" element={<StaffPage />} />
                <Route path="classes" element={<ClassesPage />} />
                <Route path="presence" element={<AttendancePage />} />
                <Route path="annonces" element={<AnnouncementsPage />} />
                <Route path="secretaires" element={<DirectorSecretairesPage />} />
                <Route path="secretaires/creer" element={<DirectorCreateSecretairePage />} />
                <Route path="demandes" element={<DirectorDemandesPage />} />
                <Route path="statistiques" element={<DirectorStatsPage />} />
                <Route path="activity-logs" element={<ManagerActivityLogsPage />} />
                <Route path="enrollment-form" element={<SecretaryEnrollmentFormPage />} />
                <Route path="enrollment-requests" element={<SecretaryEnrollmentRequestsPage />} />
                <Route path="profile" element={<ManagerProfilePage />} />
                <Route path="changer-mot-de-passe" element={<DirectorChangePasswordPage />} />
                <Route path="changer-telephone" element={<ChangePhonePage returnPath="/manager/profile" />} />
                <Route path="settings" element={<SharedSettingsPage role="manager" />} />
              </Route>

              {/* ——— SuperAdmin ——— */}
              <Route path="/admin" element={<AuthProvider requiredRole="superadmin"><SuperAdminLayout /></AuthProvider>}>
                <Route index element={<DashboardPage />} />
                <Route path="institutions" element={<AllInstitutionsPage />} />
                <Route path="institution" element={<InstitutionPage />} />
                <Route path="institution/edit/:id" element={<EditInstitutionPage />} />
                <Route path="institution/:id/documents" element={<InstitutionDocumentsPage />} />
                <Route path="ecoles" element={<EcolesPage />} />
                <Route path="universites" element={<UniversitesPage />} />
                <Route path="academique-liste" element={<AcademiquePage />} />
                <Route path="cycles" element={<CyclesPage />} />
                <Route path="niveaux" element={<NiveauxPage />} />
                <Route path="onboarding/departements" element={<DepartementsFlow />} />
                <Route path="onboarding/specialites" element={<SpecialitesFlow />} />
                <Route path="onboarding/modules" element={<ModulesFlow />} />
                <Route path="onboarding/matieres" element={<MatieresFlow />} />
                <Route path="departements" element={<DepartementsManagePage />} />
                <Route path="departements-liste" element={<DepartementsListPage />} />
                <Route path="modules" element={<ModulesManagePage />} />
                <Route path="modules-liste" element={<ModulesListPage />} />
                <Route path="matieres" element={<MatieresManagePage />} />
                <Route path="matieres-liste" element={<MatieresListPage />} />
                <Route path="documents" element={<DocumentsPage />} />
                <Route path="activity-logs" element={<AdminActivityLogsPage />} />
                <Route path="profile" element={<SuperAdminProfilePage />} />
                <Route path="changer-mot-de-passe" element={<ChangePasswordPage returnPath="/admin/profile" />} />
                <Route path="changer-telephone" element={<ChangePhonePage returnPath="/admin/profile" />} />
                <Route path="settings" element={<SuperAdminSettingsPage />} />
              </Route>

            </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <MedrastyProvider>
          <ToastProvider>
            <AppContent />
          </ToastProvider>
        </MedrastyProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}

export default App;
