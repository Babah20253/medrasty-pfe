import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../utils/responsive.dart';

class ParentShell extends StatelessWidget {
  final StatefulNavigationShell navigationShell;
  const ParentShell({super.key, required this.navigationShell});

  static const _items = [
    (Icons.home_rounded,                'Accueil'),
    (Icons.edit_note_rounded,           'Notes'),
    (Icons.event_busy_rounded,          'Absences'),
    (Icons.chat_bubble_outline_rounded, 'Messages'),
    (Icons.person_outline_rounded,      'Profil'),
  ];

  void _go(int i) => navigationShell.goBranch(
      i, initialLocation: i == navigationShell.currentIndex);

  @override
  Widget build(BuildContext context) {
    return Responsive.isMobile(context)
        ? _MobileShell(navigationShell: navigationShell, onTap: _go)
        : _TabletShell(navigationShell: navigationShell, onTap: _go);
  }
}

// ── Mobile — barre de navigation en bas ────────────────────────
class _MobileShell extends StatelessWidget {
  final StatefulNavigationShell navigationShell;
  final void Function(int) onTap;
  const _MobileShell({required this.navigationShell, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final idx = navigationShell.currentIndex;
    return Scaffold(
      extendBody: true,
      body: navigationShell,
      bottomNavigationBar: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 0, 24, 12),
          child: Container(
            height: 62,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(40),
              border: Border.all(
                color: Colors.black.withValues(alpha: 0.12), width: 2.5),
              boxShadow: [BoxShadow(
                color: Colors.black.withValues(alpha: 0.10),
                blurRadius: 20, offset: const Offset(0, 6))],
            ),
            padding: const EdgeInsets.symmetric(horizontal: 8),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceAround,
              children: ParentShell._items.asMap().entries.map((e) {
                final i = e.key;
                final (icon, label) = e.value;
                final active = idx == i;
                return GestureDetector(
                  onTap: () => onTap(i),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 120),
                    curve: Curves.easeInOut,
                    padding: active
                        ? const EdgeInsets.symmetric(horizontal: 18, vertical: 10)
                        : const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: active
                          ? const Color(0xFF6C6671) : Colors.transparent,
                      borderRadius: BorderRadius.circular(30),
                    ),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      Icon(icon,
                          color: active
                              ? Colors.white
                              : Colors.black.withValues(alpha: 0.45),
                          size: 20),
                      if (active) ...[
                        const SizedBox(width: 7),
                        Text(label, style: GoogleFonts.titilliumWeb(
                            textStyle: const TextStyle(
                                color: Colors.white,
                                fontSize: 13,
                                fontWeight: FontWeight.w700))),
                      ],
                    ]),
                  ),
                );
              }).toList(),
            ),
          ),
        ),
      ),
    );
  }
}

// ── Tablette / HD / FHD — rail latéral ─────────────────────────
class _TabletShell extends StatelessWidget {
  final StatefulNavigationShell navigationShell;
  final void Function(int) onTap;
  const _TabletShell({required this.navigationShell, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final idx      = navigationShell.currentIndex;
    final extended = Responsive.isDesktop(context);

    return Scaffold(
      body: Row(children: [
        NavigationRail(
          extended: extended,
          selectedIndex: idx,
          onDestinationSelected: onTap,
          backgroundColor: Colors.white,
          indicatorColor: const Color(0xFF6C6671).withValues(alpha: 0.15),
          selectedIconTheme:
              const IconThemeData(color: Color(0xFF6C6671), size: 22),
          unselectedIconTheme: IconThemeData(
              color: Colors.black.withValues(alpha: 0.40), size: 22),
          selectedLabelTextStyle: GoogleFonts.titilliumWeb(
              textStyle: const TextStyle(
                  color: Color(0xFF6C6671),
                  fontSize: 13,
                  fontWeight: FontWeight.w700)),
          unselectedLabelTextStyle: GoogleFonts.titilliumWeb(
              textStyle: TextStyle(
                  color: Colors.black.withValues(alpha: 0.50), fontSize: 12)),
          destinations: ParentShell._items
              .map((e) => NavigationRailDestination(
                    icon: Icon(e.$1),
                    label: Text(e.$2),
                  ))
              .toList(),
        ),
        const VerticalDivider(thickness: 1, width: 1,
            color: Color(0xFFE5EBF0)),
        Expanded(child: navigationShell),
      ]),
    );
  }
}
