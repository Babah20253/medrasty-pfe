import 'package:flutter/material.dart';

class AppColors {
  // Primary
  static const Color primary = Color(0xFF2D5BE3);
  static const Color primarySoft = Color(0xFFEEF2FF);
  static const Color primaryDark = Color(0xFF1A3FAD);

  // Primary Dark mode
  static const Color primaryDark_ = Color(0xFF4F7EFF);
  static const Color primarySoftDark = Color(0xFF1E2A4A);

  // Secondary
  static const Color secondary = Color(0xFF6C63FF);
  static const Color secondarySoft = Color(0xFFF0EEFF);

  // Semantic
  static const Color success = Color(0xFF12B76A);
  static const Color successSoft = Color(0xFFECFDF5);
  static const Color warning = Color(0xFFF79009);
  static const Color warningSoft = Color(0xFFFFFAEB);
  static const Color error = Color(0xFFF04438);
  static const Color errorSoft = Color(0xFFFEF3F2);
  static const Color info = Color(0xFF0BA5EC);
  static const Color infoSoft = Color(0xFFF0F9FF);

  // Neutrals
  static const Color neutral900 = Color(0xFF101828);
  static const Color neutral700 = Color(0xFF344054);
  static const Color neutral600 = Color(0xFF475467);
  static const Color neutral500 = Color(0xFF667085);
  static const Color neutral400 = Color(0xFF98A2B3);
  static const Color neutral300 = Color(0xFFD0D5DD);
  static const Color neutral200 = Color(0xFFEAECF0);
  static const Color neutral100 = Color(0xFFF2F4F7);
  static const Color neutral50 = Color(0xFFF9FAFB);

  // Surfaces (light)
  static const Color surfaceBase = Color(0xFFFFFFFF);
  static const Color surfaceCard = Color(0xFFFFFFFF);
  static const Color bgPrimary = Color(0xFFF8F9FF);
  static const Color bgSecondary = Color(0xFFF2F4F7);
  static const Color bgSidebar = Color(0xFFFAFBFF);

  // Surfaces (dark)
  static const Color bgPrimaryDark = Color(0xFF0D0F1A);
  static const Color surfaceCardDark = Color(0xFF1C1E2E);
  static const Color surfaceElevatedDark = Color(0xFF242638);
  static const Color bgSidebarDark = Color(0xFF0F111A);

  // Opacity constants
  static const double opacityDisabled = 0.38;

  static Color scoreColor(double score) {
    if (score >= 14) return success;
    if (score >= 10) return warning;
    return error;
  }

  static Color scoreSoftColor(double score) {
    if (score >= 14) return successSoft;
    if (score >= 10) return warningSoft;
    return errorSoft;
  }

  static List<Color> avatarColors = [
    const Color(0xFF2D5BE3),
    const Color(0xFF6C63FF),
    const Color(0xFF12B76A),
    const Color(0xFFF79009),
    const Color(0xFFF04438),
    const Color(0xFF0BA5EC),
    const Color(0xFF7C3AED),
    const Color(0xFFDB2777),
  ];

  static Color avatarColor(String name) {
    return avatarColors[name.hashCode.abs() % avatarColors.length];
  }
}
