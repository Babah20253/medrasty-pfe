import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { MedrastyProvider } from './context/MedrastyContext';
import { ToastProvider } from './context/ToastContext';
import SuperAdminLayout from './layouts/SuperAdminLayout';
import DashboardPage from './pages/DashboardPage';
import InstitutionPage from './pages/InstitutionPage';
import AllInstitutionsPage from './pages/AllInstitutionsPage';
import EcolesPage from './pages/EcolesPage';
import UniversitesPage from './pages/UniversitesPage';
import AcademiquePage from './pages/AcademiquePage';
import CyclesPage from './pages/CyclesPage';
import NiveauxPage from './pages/NiveauxPage';
import PeriodesPage from './pages/PeriodesPage';
import DepartementsFlow from './pages/onboarding/DepartementsFlow';
import SpecialitesFlow from './pages/onboarding/SpecialitesFlow';
import ModulesFlow from './pages/onboarding/ModulesFlow';
import MatieresFlow from './pages/onboarding/MatieresFlow';
import DepartementsManagePage from './pages/manage/DepartementsManagePage';
import ModulesManagePage from './pages/manage/ModulesManagePage';
import ModulesListPage from './pages/manage/ModulesListPage';
import MatieresManagePage from './pages/manage/MatieresManagePage';
import MatieresListPage from './pages/manage/MatieresListPage';
import LandingPage from './pages/LandingPage';
import SuperAdminProfilePage from './pages/SuperAdminProfilePage';
import SuperAdminSettingsPage from './pages/SuperAdminSettingsPage';
import SharedSettingsPage from './pages/SharedSettingsPage';
import ManagerLayout from './layouts/ManagerLayout';
import { ManagerProvider } from './context/ManagerContext';
import ManagerDashboardPage from './pages/manager/ManagerDashboardPage';
import ManagerProfilePage from './pages/manager/ManagerProfilePage';
import StudentsSectionsPage from './pages/manager/StudentsSectionsPage';
import StaffPage from './pages/manager/StaffPage';
import ClassesPage from './pages/manager/ClassesPage';
import AttendancePage from './pages/manager/AttendancePage';
import AnnouncementsPage from './pages/manager/AnnouncementsPage';
import SecretaryLayout from './layouts/SecretaryLayout';
import { SecretaryProvider } from './context/SecretaryContext';
import SecretaryDashboardPage from './pages/secretary/SecretaryDashboardPage';
import SecretaryProfilePage from './pages/secretary/SecretaryProfilePage';
import SecretaryStudentsPage from './pages/secretary/SecretaryStudentsPage';
import SecretaryParentsPage from './pages/secretary/SecretaryParentsPage';
import SecretaryTeachersPage from './pages/secretary/SecretaryTeachersPage';
import SecretarySupervisorsPage from './pages/secretary/SecretarySupervisorsPage';
import ParentLayout from './layouts/ParentLayout';
import { ParentProvider } from './context/ParentContext';
import ParentDashboardPage from './pages/parent/ParentDashboardPage';
import ParentChildrenPage from './pages/parent/ParentChildrenPage';
import ParentAcademicPage from './pages/parent/ParentAcademicPage';
import ParentAnnouncementsPage from './pages/parent/ParentAnnouncementsPage';
import ParentProfilePage from './pages/parent/ParentProfilePage';
import TeacherLayout from './layouts/TeacherLayout';
import { TeacherProvider } from './context/TeacherContext';
import TeacherDashboardPage from './pages/teacher/TeacherDashboardPage';
import TeacherClassesPage from './pages/teacher/TeacherClassesPage';
import TeacherSchedulePage from './pages/teacher/TeacherSchedulePage';
import TeacherGradesPage from './pages/teacher/TeacherGradesPage';
import TeacherHomeworkPage from './pages/teacher/TeacherHomeworkPage';
import TeacherAnnouncementsPage from './pages/teacher/TeacherAnnouncementsPage';
import TeacherProfilePage from './pages/teacher/TeacherProfilePage';
import SupervisorLayout from './layouts/SupervisorLayout';
import { SupervisorProvider } from './context/SupervisorContext';
import SupervisorDashboardPage from './pages/supervisor/SupervisorDashboardPage';
import SupervisorStudentsPage from './pages/supervisor/SupervisorStudentsPage';
import SupervisorOversightPage from './pages/supervisor/SupervisorOversightPage';
import SupervisorAnnouncementsPage from './pages/supervisor/SupervisorAnnouncementsPage';
import SupervisorProfilePage from './pages/supervisor/SupervisorProfilePage';
import './theme/theme.css';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <MedrastyProvider>
          <ToastProvider>
            <Routes>
              {/* ——— Page d'accueil ——— */}
              <Route path="/" element={<LandingPage />} />

              {/* ——— Supervisor ——— */}
              <Route path="/supervisor" element={<SupervisorProvider><SupervisorLayout /></SupervisorProvider>}>
                <Route index element={<SupervisorDashboardPage />} />
                <Route path="students" element={<SupervisorStudentsPage />} />
                <Route path="oversight" element={<SupervisorOversightPage />} />
                <Route path="announcements" element={<SupervisorAnnouncementsPage />} />
                <Route path="profile" element={<SupervisorProfilePage />} />
                <Route path="settings" element={<SharedSettingsPage role="supervisor" />} />
              </Route>

              {/* ——— Teacher ——— */}
              <Route path="/teacher" element={<TeacherProvider><TeacherLayout /></TeacherProvider>}>
                <Route index element={<TeacherDashboardPage />} />
                <Route path="classes" element={<TeacherClassesPage />} />
                <Route path="schedule" element={<TeacherSchedulePage />} />
                <Route path="grades" element={<TeacherGradesPage />} />
                <Route path="homework" element={<TeacherHomeworkPage />} />
                <Route path="announcements" element={<TeacherAnnouncementsPage />} />
                <Route path="profile" element={<TeacherProfilePage />} />
                <Route path="settings" element={<SharedSettingsPage role="teacher" />} />
              </Route>

              {/* ——— Parent ——— */}
              <Route path="/parent" element={<ParentProvider><ParentLayout /></ParentProvider>}>
                <Route index element={<ParentDashboardPage />} />
                <Route path="children" element={<ParentChildrenPage />} />
                <Route path="academic" element={<ParentAcademicPage />} />
                <Route path="announcements" element={<ParentAnnouncementsPage />} />
                <Route path="profile" element={<ParentProfilePage />} />
                <Route path="settings" element={<SharedSettingsPage role="parent" />} />
              </Route>

              {/* ——— Secretary ——— */}
              <Route path="/secretary" element={<SecretaryProvider><SecretaryLayout /></SecretaryProvider>}>
                <Route index element={<SecretaryDashboardPage />} />
                <Route path="eleves" element={<SecretaryStudentsPage />} />
                <Route path="parents" element={<SecretaryParentsPage />} />
                <Route path="teachers" element={<SecretaryTeachersPage />} />
                <Route path="supervisors" element={<SecretarySupervisorsPage />} />
                <Route path="enseignants" element={<Navigate to="/secretary/teachers" replace />} />
                <Route path="superviseurs" element={<Navigate to="/secretary/supervisors" replace />} />
                <Route path="profile" element={<SecretaryProfilePage />} />
                <Route path="settings" element={<SharedSettingsPage role="secretary" />} />
              </Route>

              {/* ——— Manager / Director ——— */}
              <Route path="/manager" element={<ManagerProvider><ManagerLayout /></ManagerProvider>}>
                <Route index element={<ManagerDashboardPage />} />
                <Route path="eleves" element={<StudentsSectionsPage />} />
                <Route path="personnel" element={<StaffPage />} />
                <Route path="classes" element={<ClassesPage />} />
                <Route path="presence" element={<AttendancePage />} />
                <Route path="annonces" element={<AnnouncementsPage />} />
                <Route path="profile" element={<ManagerProfilePage />} />
                <Route path="settings" element={<SharedSettingsPage role="manager" />} />
              </Route>

              {/* ——— SuperAdmin ——— */}
              <Route path="/admin" element={<SuperAdminLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="institutions" element={<AllInstitutionsPage />} />
                <Route path="institution" element={<InstitutionPage />} />
                <Route path="ecoles" element={<EcolesPage />} />
                <Route path="universites" element={<UniversitesPage />} />
                <Route path="academique-liste" element={<AcademiquePage />} />
                <Route path="cycles" element={<CyclesPage />} />
                <Route path="niveaux" element={<NiveauxPage />} />
                <Route path="periodes" element={<PeriodesPage />} />
                <Route path="onboarding/departements" element={<DepartementsFlow />} />
                <Route path="onboarding/specialites" element={<SpecialitesFlow />} />
                <Route path="onboarding/modules" element={<ModulesFlow />} />
                <Route path="onboarding/matieres" element={<MatieresFlow />} />
                <Route path="departements" element={<DepartementsManagePage />} />
                <Route path="modules" element={<ModulesManagePage />} />
                <Route path="modules-liste" element={<ModulesListPage />} />
                <Route path="matieres" element={<MatieresManagePage />} />
                <Route path="matieres-liste" element={<MatieresListPage />} />
                <Route path="profile" element={<SuperAdminProfilePage />} />
                <Route path="settings" element={<SuperAdminSettingsPage />} />
              </Route>

            </Routes>
          </ToastProvider>
        </MedrastyProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}

export default App;
