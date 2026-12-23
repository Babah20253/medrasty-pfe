import 'package:flutter/material.dart';

/// Breakpoints (largeur logique en dp) :
///  - small   : < 360   (petits téléphones)
///  - mobile  : 360-599 (téléphones standards)
///  - tablet  : 600-1023 (tablettes portrait / petites tablettes paysage)
///  - hd      : 1024-1365 (tablettes larges paysage, ~HD 1280x720)
///  - fhd     : >= 1366 (desktop / web, ~FHD 1920x1080)
class Responsive {
  static double _w(BuildContext ctx) => MediaQuery.of(ctx).size.width;

  static bool isSmall(BuildContext ctx)   => _w(ctx) < 360;
  static bool isMobile(BuildContext ctx)  => _w(ctx) < 600;
  static bool isTablet(BuildContext ctx)  => _w(ctx) >= 600 && _w(ctx) < 1024;
  static bool isHD(BuildContext ctx)      => _w(ctx) >= 1024 && _w(ctx) < 1366;
  static bool isFHD(BuildContext ctx)     => _w(ctx) >= 1366;
  static bool isDesktop(BuildContext ctx) => _w(ctx) >= 1024;

  /// Padding horizontal/vertical de base, croissant avec la largeur d'écran.
  static double padding(BuildContext ctx) {
    final w = _w(ctx);
    if (w < 360)  return 12;
    if (w < 600)  return 16;
    if (w < 1024) return 24;
    if (w < 1366) return 32;
    return 40;
  }

  /// Nombre de colonnes pour les grilles (cartes, stats...).
  static int gridColumns(BuildContext ctx) {
    final w = _w(ctx);
    if (w < 600)  return 2;
    if (w < 1024) return 3;
    if (w < 1366) return 4;
    return 5;
  }

  /// Multiplicateur de police — légèrement plus grand sur tablette/desktop.
  static double fontScale(BuildContext ctx) {
    final w = _w(ctx);
    if (w < 340)  return 0.82;
    if (w < 380)  return 0.90;
    if (w < 600)  return 1.0;
    if (w < 1024) return 1.05;
    if (w < 1366) return 1.10;
    return 1.15;
  }

  /// Largeur max du contenu pour éviter qu'il s'étire sur tablette/desktop.
  static double maxContentWidth(BuildContext ctx) {
    final w = _w(ctx);
    if (w < 1024) return w;
    if (w < 1366) return 900;
    return 1100;
  }
}

/// Centre le contenu et limite sa largeur sur grand écran (tablette/HD/FHD),
/// tout en gardant une largeur pleine sur mobile.
class ResponsiveCenter extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry? padding;
  const ResponsiveCenter({super.key, required this.child, this.padding});

  @override
  Widget build(BuildContext context) {
    final maxW = Responsive.maxContentWidth(context);
    return Align(
      alignment: Alignment.topCenter,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: maxW),
        child: Padding(
          padding: padding ?? EdgeInsets.zero,
          child: child,
        ),
      ),
    );
  }
}

String timeAgo(DateTime dt) {
  final diff = DateTime.now().difference(dt);
  if (diff.inMinutes < 1) return 'À l\'instant';
  if (diff.inMinutes < 60) return 'Il y a ${diff.inMinutes} min';
  if (diff.inHours < 24) return 'Il y a ${diff.inHours}h';
  if (diff.inDays == 1) return 'Hier';
  if (diff.inDays < 7) return 'Il y a ${diff.inDays} jours';
  return '${dt.day}/${dt.month}/${dt.year}';
}

String formatDate(DateTime dt) => '${dt.day}/${dt.month}/${dt.year}';
String formatDateTime(DateTime dt) => '${dt.day}/${dt.month} ${dt.hour.toString().padLeft(2,'0')}:${dt.minute.toString().padLeft(2,'0')}';
