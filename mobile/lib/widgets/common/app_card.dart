import 'package:flutter/material.dart';
import '../../theme/app_colors.dart';
import '../../theme/app_shadows.dart';

class AppCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry? padding;
  final VoidCallback? onTap;
  final Color? accentColor;
  final List<Color>? gradientColors;
  final double borderRadius;
  final double? elevation;

  const AppCard({
    super.key,
    required this.child,
    this.padding,
    this.onTap,
    this.accentColor,
    this.gradientColors,
    this.borderRadius = 16,
    this.elevation,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final cardColor = isDark ? AppColors.surfaceCardDark : AppColors.surfaceCard;

    Widget content = Container(
      padding: padding ?? const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: gradientColors == null ? cardColor : null,
        gradient: gradientColors != null
          ? LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: gradientColors!,
            )
          : null,
        borderRadius: BorderRadius.circular(borderRadius),
        border: isDark && gradientColors == null
          ? Border.all(color: const Color(0xFF2D3142), width: 1)
          : accentColor != null
            ? Border(left: BorderSide(color: accentColor!, width: 3))
            : Border.all(color: AppColors.neutral200.withValues(alpha: 0.5), width: 1),
        boxShadow: isDark ? null : (elevation == 0 ? null : AppShadows.level1),
      ),
      child: child,
    );

    if (onTap != null) {
      return GestureDetector(
        onTap: onTap,
        child: content,
      );
    }

    return content;
  }
}
