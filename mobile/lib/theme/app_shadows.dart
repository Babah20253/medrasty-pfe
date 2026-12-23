import 'package:flutter/material.dart';

class AppShadows {
  static const List<BoxShadow> level1 = [
    BoxShadow(color: Color(0x0A101828), blurRadius: 4, offset: Offset(0, 1)),
    BoxShadow(color: Color(0x0A101828), blurRadius: 8, offset: Offset(0, 2)),
  ];

  static const List<BoxShadow> level2 = [
    BoxShadow(color: Color(0x12101828), blurRadius: 12, offset: Offset(0, 4)),
    BoxShadow(color: Color(0x08101828), blurRadius: 4, offset: Offset(0, 2)),
  ];

  static const List<BoxShadow> level3 = [
    BoxShadow(color: Color(0x1A101828), blurRadius: 24, offset: Offset(0, 8)),
    BoxShadow(color: Color(0x0C101828), blurRadius: 8, offset: Offset(0, 4)),
  ];

  static List<BoxShadow> brandShadow(Color color) => [
    BoxShadow(
      color: color.withValues(alpha: 0.30),
      blurRadius: 16,
      offset: const Offset(0, 6),
    ),
  ];
}
