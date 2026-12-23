import 'dart:math';
import 'dart:ui';
import 'package:flutter/material.dart';

/// Reproduit l'animation CSS : arc rotatif qui s'étire et se rétracte.
/// Identique au loader SVG/styled-components fourni.
class SvgLoader extends StatefulWidget {
  final double size;
  final Color color;
  const SvgLoader({
    super.key,
    this.size  = 52,
    this.color = const Color(0xFF3089FC), // hsl(214,97%,59%)
  });

  @override
  State<SvgLoader> createState() => _SvgLoaderState();
}

class _SvgLoaderState extends State<SvgLoader> with TickerProviderStateMixin {
  late final AnimationController _rotate;
  late final AnimationController _dash;

  @override
  void initState() {
    super.initState();
    _rotate = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2000),
    )..repeat();
    _dash = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    )..repeat();
  }

  @override
  void dispose() {
    _rotate.dispose();
    _dash.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: Listenable.merge([_rotate, _dash]),
      builder: (_, child) => CustomPaint(
        size: Size(widget.size, widget.size),
        painter: _SvgLoaderPainter(
          rotation:     _rotate.value,
          dashProgress: _dash.value,
          color:        widget.color,
        ),
      ),
    );
  }
}

class _SvgLoaderPainter extends CustomPainter {
  final double rotation;
  final double dashProgress;
  final Color  color;
  const _SvgLoaderPainter({
    required this.rotation,
    required this.dashProgress,
    required this.color,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = size.width * 0.38;

    // Rotation globale (2s linear)
    canvas.save();
    canvas.translate(center.dx, center.dy);
    canvas.rotate(rotation * 2 * pi);
    canvas.translate(-center.dx, -center.dy);

    final circ = 2 * pi * radius;

    // dasharray / dashoffset en suivant exactement les keyframes CSS :
    //   0%  → dasharray: 1,200   offset: 0
    //   50% → dasharray: 90,200  offset: -35
    //  100% → dasharray: 90,200  offset: -125
    final double arcLen;
    final double arcOff;
    if (dashProgress < 0.5) {
      final t = Curves.easeInOut.transform(dashProgress / 0.5);
      arcLen = lerpDouble(1 / 200, 90 / 200, t)! * circ;
      arcOff = lerpDouble(0, -35 / 200, t)! * circ;
    } else {
      final t = Curves.easeInOut.transform((dashProgress - 0.5) / 0.5);
      arcLen = 90 / 200 * circ;
      arcOff = lerpDouble(-35 / 200, -125 / 200, t)! * circ;
    }

    final startAngle = -pi / 2 + (arcOff / circ) * 2 * pi;
    final sweepAngle = (arcLen / circ) * 2 * pi;

    final paint = Paint()
      ..color      = color
      ..style      = PaintingStyle.stroke
      ..strokeWidth = size.width * 0.048
      ..strokeCap  = StrokeCap.round;

    canvas.drawArc(
      Rect.fromCircle(center: center, radius: radius),
      startAngle,
      sweepAngle,
      false,
      paint,
    );

    canvas.restore();
  }

  @override
  bool shouldRepaint(_SvgLoaderPainter old) =>
      old.rotation != rotation || old.dashProgress != dashProgress;
}
