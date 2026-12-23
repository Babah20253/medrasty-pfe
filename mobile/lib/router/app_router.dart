import 'package:go_router/go_router.dart';
import '../providers/auth_provider.dart';
import '../screens/auth/login_screen.dart';
import '../screens/auth/forgot_password_screen.dart';
import '../screens/auth/otp_verification_screen.dart';
import '../screens/auth/verified_screen.dart';
import '../screens/auth/reset_password_screen.dart';
import '../screens/parent/parent_shell.dart';
import '../screens/parent/parent_profile_screen.dart';
import '../screens/parent/school/parent_dashboard_screen.dart';
import '../screens/parent/school/parent_academic_screen.dart';
import '../screens/parent/school/parent_claims_screen.dart';
import '../screens/parent/school/parent_announcements_screen.dart';
import '../screens/parent/school/parent_absences_screen.dart';
import '../screens/parent/school/parent_messages_screen.dart';
import '../screens/parent/university/parent_university_dashboard_screen.dart';

GoRouter createRouter(AuthProvider auth) {
  return GoRouter(
    initialLocation: '/login',
    redirect: (context, state) {
      final isLoggedIn = auth.isAuthenticated;
      final path = state.uri.toString();
      final isAuthFlow = path == '/login' ||
          path == '/forgot-password' ||
          path.startsWith('/otp-verification') ||
          path == '/verified' ||
          path == '/reset-password';

      if (!isLoggedIn && !isAuthFlow) return '/login';
      if (isLoggedIn && path == '/login') return '/parent';
      return null;
    },
    refreshListenable: auth,
    routes: [
      GoRoute(path: '/login',           builder: (ctx, s) => const LoginScreen()),
      GoRoute(path: '/forgot-password', builder: (ctx, s) => const ForgotPasswordScreen()),
      GoRoute(
        path: '/otp-verification',
        builder: (ctx, state) => OtpVerificationScreen(phone: (state.extra as String?) ?? ''),
      ),
      GoRoute(path: '/verified',       builder: (ctx, s) => const VerifiedScreen()),
      GoRoute(path: '/reset-password', builder: (ctx, s) => const ResetPasswordScreen()),

      // ── Notifications (hors shell — depuis cloche header) ────────
      GoRoute(
        path: '/parent/notifications',
        builder: (ctx, s) => const ParentAnnouncementsScreen(),
      ),

      // ── Parent shell (4 onglets) ─────────────────────────────────
      StatefulShellRoute.indexedStack(
        builder: (ctx, s, shell) => ParentShell(navigationShell: shell),
        branches: [
          // Onglet 1 — Accueil
          StatefulShellBranch(routes: [
            GoRoute(
              path: '/parent',
              pageBuilder: (ctx, s) => const NoTransitionPage(child: ParentDashboardScreen()),
              routes: [
                GoRoute(
                  path: 'universite',
                  pageBuilder: (ctx, s) => const NoTransitionPage(child: ParentUniversityDashboardScreen()),
                ),
                GoRoute(
                  path: 'reclamations',
                  pageBuilder: (ctx, s) => const NoTransitionPage(child: ParentClaimsScreen()),
                ),
              ],
            ),
          ]),
          // Onglet 2 — Notes
          StatefulShellBranch(routes: [
            GoRoute(
              path: '/parent/notes',
              pageBuilder: (ctx, s) => const NoTransitionPage(child: ParentAcademicScreen()),
            ),
          ]),
          // Onglet 3 — Absences
          StatefulShellBranch(routes: [
            GoRoute(
              path: '/parent/absences',
              pageBuilder: (ctx, s) => const NoTransitionPage(child: ParentAbsencesScreen()),
            ),
          ]),
          // Onglet 4 — Messages
          StatefulShellBranch(routes: [
            GoRoute(
              path: '/parent/messages',
              pageBuilder: (ctx, s) => const NoTransitionPage(child: ParentMessagesScreen()),
            ),
          ]),
          // Onglet 5 — Profil
          StatefulShellBranch(routes: [
            GoRoute(
              path: '/parent/profil',
              pageBuilder: (ctx, s) => const NoTransitionPage(child: ParentProfileScreen()),
            ),
          ]),
        ],
      ),
    ],
  );
}
