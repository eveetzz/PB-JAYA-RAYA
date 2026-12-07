import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import AdminLayout from './layouts/AdminLayout';
import LoginPage from './features/auth/pages/LoginPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import UserManagementPage from './features/user-management/pages/UserManagementPage';
import AthleteListPage from './features/athlete/pages/AthleteListPage';
import AthleteFormPage from './features/athlete/pages/AthleteFormPage';
import AthleteDetailPage from './features/athlete/pages/AthleteDetailPage';
import CoachOfficialListPage from './features/coach-official/pages/CoachOfficialListPage';
import CoachFormPage from './features/coach-official/pages/CoachFormPage';
import CoachDetailPage from './features/coach-official/pages/CoachDetailPage';
import OfficialFormPage from './features/coach-official/pages/OfficialFormPage';
import OfficialDetailPage from './features/coach-official/pages/OfficialDetailPage';
import CompetitionListPage from './features/competition/pages/CompetitionListPage';
import MatchReportListPage from './features/match-report/pages/MatchReportListPage';
import MatchReportDetailPage from './features/match-report/pages/MatchReportDetailPage';
import MatchReportFormPage from './features/match-report/pages/MatchReportFormPage';
import TournamentReportListPage from './features/match-report/pages/TournamentReportListPage';
import MatchRoundFormPage from './features/match-report/pages/MatchRoundFormPage';
import EventReportListPage from './features/event-report/pages/EventReportListPage';
import EventReportEditorPage from './features/event-report/pages/EventReportEditorPage';
import EventReportPrintPage from './features/event-report/pages/EventReportPrintPage';
import PhysicalTestPage from './features/physical-test/pages/PhysicalTestPage';
import PhysicalTestDetailPage from './features/physical-test/pages/PhysicalTestDetailPage';
import PhysicalTestSettingsPage from './features/physical-test/pages/PhysicalTestSettingsPage';
import PhysicalTestReportPage from './features/physical-test/pages/PhysicalTestReportPage';
import RankingPage from './features/ranking/pages/RankingPage';
import RankingFormPage from './features/ranking/pages/RankingFormPage';
import SettingsPage from './features/settings/pages/SettingsPage';
import NotFoundPage from './pages/NotFoundPage';

function OldEventReportRedirect() {
  const { uidPertandingan } = useParams();
  return (
    <Navigate to={`/laporan-kegiatan/${uidPertandingan}`} replace />
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected layout */}
          <Route
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/atlet" element={<AthleteListPage />} />
            <Route
              path="/atlet/tambah"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Manajemen']}>
                  <AthleteFormPage />
                </ProtectedRoute>
              }
            />
            <Route path="/atlet/:id" element={<AthleteDetailPage />} />
            <Route
              path="/atlet/:athleteId/laporan/tambah"
              element={
                <ProtectedRoute
                  allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
                >
                  <MatchReportFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/atlet/:athleteId/laporan/:uidHistori"
              element={<MatchReportDetailPage />}
            />
            <Route
              path="/atlet/:athleteId/laporan/:uidHistori/babak/tambah"
              element={
                <ProtectedRoute
                  allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
                >
                  <MatchRoundFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/atlet/:athleteId/laporan/:uidHistori/babak/:uidBabak/edit"
              element={
                <ProtectedRoute
                  allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
                >
                  <MatchRoundFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/atlet/:id/edit"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Manajemen']}>
                  <AthleteFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pelatih-official"
              element={
                <ProtectedRoute
                  allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
                >
                  <CoachOfficialListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pelatih-official/tambah/pelatih"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Manajemen']}>
                  <CoachFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pelatih-official/tambah/official"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Manajemen']}>
                  <OfficialFormPage />
                </ProtectedRoute>
              }
            />
            <Route path="/pelatih-official/pelatih/:id" element={<CoachDetailPage />} />
            <Route
              path="/pelatih-official/pelatih/:id/edit"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Manajemen']}>
                  <CoachFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pelatih-official/official/:id"
              element={<OfficialDetailPage />}
            />
            <Route
              path="/pelatih-official/official/:id/edit"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Manajemen']}>
                  <OfficialFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/manajemen-user"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <UserManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pertandingan"
              element={
                <ProtectedRoute
                  allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
                >
                  <CompetitionListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pertandingan/:uidPertandingan"
              element={
                <ProtectedRoute
                  allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
                >
                  <TournamentReportListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pertandingan/:uidPertandingan/laporan/tambah"
              element={
                <ProtectedRoute
                  allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
                >
                  <MatchReportFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/laporan-kegiatan"
              element={
                <ProtectedRoute
                  allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
                >
                  <EventReportListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tes-fisik"
              element={
                <ProtectedRoute
                  allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
                >
                  <PhysicalTestPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tes-fisik/pengaturan"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Manajemen']}>
                  <PhysicalTestSettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tes-fisik/laporan"
              element={
                <ProtectedRoute
                  allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
                >
                  <PhysicalTestReportPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tes-fisik/:uidPeriodeTes"
              element={
                <ProtectedRoute
                  allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
                >
                  <PhysicalTestDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/laporan-kegiatan/:uidPertandingan"
              element={
                <ProtectedRoute
                  allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
                >
                  <EventReportEditorPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/laporan-pertandingan"
              element={
                <ProtectedRoute
                  allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
                >
                  <MatchReportListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/laporan-pertandingan/:uidHistori"
              element={<MatchReportDetailPage />}
            />
            <Route
              path="/laporan-pertandingan/:uidHistori/babak/tambah"
              element={
                <ProtectedRoute
                  allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
                >
                  <MatchRoundFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/laporan-pertandingan/:uidHistori/babak/:uidBabak/edit"
              element={
                <ProtectedRoute
                  allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
                >
                  <MatchRoundFormPage />
                </ProtectedRoute>
              }
            />
            <Route path="/ranking" element={<RankingPage />} />
            <Route
              path="/ranking/tambah"
              element={
                <ProtectedRoute
                  allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
                >
                  <RankingFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/ranking/:uidRanking/edit"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Manajemen']}>
                  <RankingFormPage />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Halaman cetak tanpa layout admin */}
          <Route
            path="/laporan-kegiatan/:uidPertandingan/cetak"
            element={
              <ProtectedRoute
                allowedRoles={['Admin', 'Manajemen', 'Pelatih', 'Official']}
              >
                <EventReportPrintPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pertandingan/:uidPertandingan/cetak"
            element={<OldEventReportRedirect />}
          />

          {/* Fallback */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
