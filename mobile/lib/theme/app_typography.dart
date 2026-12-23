import 'package:flutter/material.dart';

class AppTypography {
  static const String _fontFamily = 'Roboto';

  static TextTheme get textTheme => const TextTheme(
    displayLarge:  TextStyle(fontFamily: _fontFamily, fontSize: 48, fontWeight: FontWeight.w800, letterSpacing: -0.5, height: 1.5),
    displayMedium: TextStyle(fontFamily: _fontFamily, fontSize: 36, fontWeight: FontWeight.w700, letterSpacing: -0.3, height: 1.5),
    displaySmall:  TextStyle(fontFamily: _fontFamily, fontSize: 28, fontWeight: FontWeight.w700, letterSpacing: -0.2, height: 1.5),
    headlineLarge:  TextStyle(fontFamily: _fontFamily, fontSize: 24, fontWeight: FontWeight.w700, letterSpacing: 0,    height: 1.5),
    headlineMedium: TextStyle(fontFamily: _fontFamily, fontSize: 20, fontWeight: FontWeight.w600, letterSpacing: 0,    height: 1.5),
    headlineSmall:  TextStyle(fontFamily: _fontFamily, fontSize: 18, fontWeight: FontWeight.w600, letterSpacing: 0,    height: 1.5),
    titleLarge:  TextStyle(fontFamily: _fontFamily, fontSize: 16, fontWeight: FontWeight.w600, letterSpacing: 0,   height: 1.5),
    titleMedium: TextStyle(fontFamily: _fontFamily, fontSize: 15, fontWeight: FontWeight.w600, letterSpacing: 0.1, height: 1.5),
    titleSmall:  TextStyle(fontFamily: _fontFamily, fontSize: 13, fontWeight: FontWeight.w600, letterSpacing: 0.1, height: 1.5),
    bodyLarge:   TextStyle(fontFamily: _fontFamily, fontSize: 16, fontWeight: FontWeight.w400, letterSpacing: 0,   height: 1.5),
    bodyMedium:  TextStyle(fontFamily: _fontFamily, fontSize: 14, fontWeight: FontWeight.w400, letterSpacing: 0,   height: 1.5),
    bodySmall:   TextStyle(fontFamily: _fontFamily, fontSize: 13, fontWeight: FontWeight.w400, letterSpacing: 0,   height: 1.5),
    labelLarge:  TextStyle(fontFamily: _fontFamily, fontSize: 14, fontWeight: FontWeight.w500, letterSpacing: 0.1, height: 1.5),
    labelMedium: TextStyle(fontFamily: _fontFamily, fontSize: 12, fontWeight: FontWeight.w500, letterSpacing: 0.3, height: 1.5),
    labelSmall:  TextStyle(fontFamily: _fontFamily, fontSize: 11, fontWeight: FontWeight.w500, letterSpacing: 0.4, height: 1.5),
  );
}
