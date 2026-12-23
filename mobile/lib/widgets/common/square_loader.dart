import 'dart:math' as math;
import 'package:flutter/material.dart';

// Converti depuis le loader React (pegtop / flowe animation)
// Forme : étoile 4 branches — 3 copies animées avec délais décalés
class SquareLoader extends StatefulWidget {
  final double size;
  const SquareLoader({super.key, this.size = 60});

  @override
  State<SquareLoader> createState() => _SquareLoaderState();
}

class _SquareLoaderState extends State<SquareLoader>
    with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat();
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  // Interpolation avec smooth-step entre keyframes
  static double _kf(double t, List<double> vals) {
    const stops = [0.0, 0.25, 0.5, 0.75, 1.0];
    for (int i = 0; i < stops.length - 1; i++) {
      if (t <= stops[i + 1]) {
        double p = (t - stops[i]) / (stops[i + 1] - stops[i]);
        p = p * p * (3 - 2 * p); // smooth-step (ease-in-out)
        return vals[i] + (vals[i + 1] - vals[i]) * p;
      }
    }
    return vals.last;
  }

  Widget _shape(double t, double dxFactor, double rotateFactor) {
    final s = widget.size;
    final scale   = _kf(t, [0.5, 0.75, 1.0, 0.5, 0.0]).clamp(0.0, 1.5);
    final ty      = _kf(t, [-2.0, -1.0, 0.0, 0.5, 1.0]) * s;
    final tx      = _kf(t, [dxFactor, dxFactor * .5, dxFactor * .25, 0, -dxFactor * .25]) * s;
    final angle   = _kf(t, [rotateFactor * 10, rotateFactor * 5, 0, -rotateFactor * 5, -rotateFactor * 10])
                    * math.pi / 180;
    final opacity = _kf(t, [0.0, 1.0, 1.0, 1.0, 0.0]).clamp(0.0, 1.0);

    return Opacity(
      opacity: opacity,
      child: Transform.translate(
        offset: Offset(tx, ty),
        child: Transform.rotate(
          angle: angle,
          child: Transform.scale(
            scale: scale,
            child: CustomPaint(
              size: Size(s, s),
              painter: _PegtopPainter(),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _ctrl,
      builder: (ctx, _) {
        final t1 = _ctrl.value;
        final t2 = (_ctrl.value + 0.3) % 1.0;
        final t3 = (_ctrl.value + 0.6) % 1.0;
        final s  = widget.size;
        return SizedBox(
          width: s, height: s,
          child: Stack(
            clipBehavior: Clip.none,
            alignment: Alignment.center,
            children: [
              _shape(t1,  0.0,  0.0),
              _shape(t2, -1.0,  1.0),
              _shape(t3,  1.0, -1.0),
            ],
          ),
        );
      },
    );
  }
}

// ── Peintre de la forme étoile (SVG path converti) ─────────────
class _PegtopPainter extends CustomPainter {
  const _PegtopPainter();

  // Coordonnées calculées depuis le path SVG (viewBox 0 0 100 100)
  // M63,37 c(-6.7,-4,-4,-27,-13,-27) s... (8 courbes de Bézier)
  Path _buildPath(Size size) {
    final sx = size.width  / 100;
    final sy = size.height / 100;

    double x(double v) => v * sx;
    double y(double v) => v * sy;

    return Path()
      ..moveTo(x(63), y(37))
      ..cubicTo(x(56.3), y(33),  x(59),   y(10),  x(50), y(10))
      ..cubicTo(x(41),   y(10),  x(43.7), y(33),  x(37), y(37))
      ..cubicTo(x(30.3), y(41),  x(10),   y(41),  x(10), y(50))
      ..cubicTo(x(10),   y(59),  x(30.3), y(59),  x(37), y(63))
      ..cubicTo(x(43.7), y(67),  x(41),   y(90),  x(50), y(90))
      ..cubicTo(x(59),   y(90),  x(56.3), y(67),  x(63), y(63))
      ..cubicTo(x(69.7), y(59),  x(90),   y(59),  x(90), y(50))
      ..cubicTo(x(90),   y(41),  x(69.7), y(41),  x(63), y(37))
      ..close();
  }

  @override
  void paint(Canvas canvas, Size size) {
    final path = _buildPath(size);
    final rect  = Rect.fromLTWH(0, 0, size.width, size.height);

    // Halo (drop-shadow simulé)
    canvas.drawPath(path, Paint()
      ..color = const Color(0xFF5C3D99).withValues(alpha: 0.25)
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 8)
      ..style = PaintingStyle.fill);

    // Couleur principale
    canvas.drawPath(path, Paint()
      ..color = const Color(0xFF5C3D99)
      ..style = PaintingStyle.fill);

    // Reflet en haut à gauche (gradient-2)
    canvas.drawPath(path, Paint()
      ..shader = RadialGradient(
        center: const Alignment(-0.5, -0.6),
        radius: 0.6,
        colors: [
          Colors.white.withValues(alpha: 0.30),
          Colors.white.withValues(alpha: 0.10),
          Colors.white.withValues(alpha: 0.00),
        ],
      ).createShader(rect)
      ..style = PaintingStyle.fill);

    // Reflet à droite (gradient-3)
    canvas.drawPath(path, Paint()
      ..shader = RadialGradient(
        center: const Alignment(0.7, 0.0),
        radius: 0.5,
        colors: [
          Colors.white.withValues(alpha: 0.20),
          Colors.white.withValues(alpha: 0.00),
        ],
      ).createShader(rect)
      ..style = PaintingStyle.fill);

    // Ombre en bas (gradient-5)
    canvas.drawPath(path, Paint()
      ..shader = LinearGradient(
        begin: Alignment.bottomCenter,
        end: Alignment.topCenter,
        colors: [
          Colors.black.withValues(alpha: 0.20),
          Colors.black.withValues(alpha: 0.00),
        ],
        stops: const [0.0, 0.4],
      ).createShader(rect)
      ..style = PaintingStyle.fill);
  }

  @override
  bool shouldRepaint(covariant CustomPainter old) => false;
}
