import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../core/theme.dart';

/// Pip placeholder: animated fox badge. Swap the painter for the real
/// animated Pip asset when Gaurav provides it (28 Dec design note).
class Pip extends StatefulWidget {
  const Pip({super.key, this.size = 120, this.bounce = true});
  final double size;
  final bool bounce;
  @override
  State<Pip> createState() => _PipState();
}

class _PipState extends State<Pip> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1600),
  )..repeat(reverse: true);
  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _c,
      builder: (_, child) {
        final t = widget.bounce ? math.sin(_c.value * math.pi) * 6 : 0.0;
        return Transform.translate(offset: Offset(0, -t), child: child);
      },
      child: SizedBox(
        width: widget.size,
        height: widget.size,
        child: CustomPaint(painter: _PipPainter()),
      ),
    );
  }
}

class _PipPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width;
    final orange = Paint()..color = const Color(0xFFF97316);
    final dark = Paint()..color = const Color(0xFF18181B);
    final white = Paint()..color = Colors.white;
    // Ears
    for (final dx in [0.18, 0.82]) {
      final ear = Path()
        ..moveTo(s * (dx - 0.16), s * 0.34)
        ..lineTo(s * dx, s * 0.04)
        ..lineTo(s * (dx + 0.16), s * 0.34)
        ..close();
      canvas.drawPath(ear, orange);
    }
    // Head
    canvas.drawCircle(Offset(s * .5, s * .52), s * .38, orange);
    // Muzzle
    canvas.drawOval(
      Rect.fromCenter(
        center: Offset(s * .5, s * .68),
        width: s * .52,
        height: s * .36,
      ),
      white,
    );
    // Eyes + nose
    canvas.drawCircle(Offset(s * .36, s * .48), s * .045, dark);
    canvas.drawCircle(Offset(s * .64, s * .48), s * .045, dark);
    canvas.drawOval(
      Rect.fromCenter(
        center: Offset(s * .5, s * .62),
        width: s * .14,
        height: s * .09,
      ),
      dark,
    );
    // Scarf: red + blue halves
    canvas.drawRect(
      Rect.fromLTWH(s * .2, s * .86, s * .3, s * .1),
      Paint()..color = DeuFraColors.red,
    );
    canvas.drawRect(
      Rect.fromLTWH(s * .5, s * .86, s * .3, s * .1),
      Paint()..color = DeuFraColors.blue,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class DeuFraLogo extends StatelessWidget {
  const DeuFraLogo({super.key, this.fontSize = 28});
  final double fontSize;
  @override
  Widget build(BuildContext context) {
    final ink = Theme.of(context).brightness == Brightness.dark
        ? Colors.white
        : DeuFraColors.ink;
    return RichText(
      text: TextSpan(
        style: TextStyle(
          fontSize: fontSize,
          fontWeight: FontWeight.w900,
          letterSpacing: -0.5,
        ),
        children: [
          TextSpan(
            text: 'Deu',
            style: TextStyle(color: ink),
          ),
          const TextSpan(
            text: 'Fra',
            style: TextStyle(color: DeuFraColors.red),
          ),
        ],
      ),
    );
  }
}

/// Chunky tactile primary button, like the website.
class ChunkyButton extends StatelessWidget {
  const ChunkyButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.icon,
    this.color,
  });
  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;
  final Color? color;
  @override
  Widget build(BuildContext context) {
    final c = color ?? DeuFraColors.red;
    return Container(
      decoration: BoxDecoration(
        color: c,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: c.withValues(alpha: .45),
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: onPressed,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 20),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                if (icon != null) ...[
                  Icon(icon, color: Colors.white),
                  const SizedBox(width: 8),
                ],
                Text(
                  label,
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w800,
                    fontSize: 16,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class FlagStripes extends StatelessWidget {
  const FlagStripes({super.key, required this.lang, this.height = 10});
  final String lang;
  final double height;
  @override
  Widget build(BuildContext context) {
    final colors = lang == 'fr'
        ? const [Color(0xFF0055A4), Colors.white, Color(0xFFEF4135)]
        : const [Color(0xFF151515), Color(0xFFDD0000), Color(0xFFFFCC00)];
    final vertical = lang == 'fr';
    return ClipRRect(
      borderRadius: BorderRadius.circular(4),
      child: SizedBox(
        height: height,
        child: vertical
            ? Row(
                children: [
                  for (final c in colors) Expanded(child: Container(color: c)),
                ],
              )
            : Column(
                children: [
                  for (final c in colors) Expanded(child: Container(color: c)),
                ],
              ),
      ),
    );
  }
}

/// Floating pill bottom nav, detached with shadow; centre Speaking mic
/// raised out of the bar (locked design, 28 Dec 2026).
class FloatingNav extends StatelessWidget {
  const FloatingNav({super.key, required this.index, required this.onTap});
  final int index;
  final ValueChanged<int> onTap;

  static const _items = [
    (Icons.home_outlined, 'Home'),
    (Icons.menu_book_outlined, 'Lessons'),
    (Icons.mic, 'Speaking'),
    (Icons.trending_up_outlined, 'Progress'),
    (Icons.person_outline, 'Profile'),
  ];

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
        child: Stack(
          clipBehavior: Clip.none,
          alignment: Alignment.bottomCenter,
          children: [
            Container(
              height: 68,
              decoration: BoxDecoration(
                color: dark ? const Color(0xFF18181B) : Colors.white,
                borderRadius: BorderRadius.circular(999),
                border: Border.all(
                  color: dark ? const Color(0xFF27272A) : DeuFraColors.border,
                ),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: .14),
                    blurRadius: 24,
                    offset: const Offset(0, 8),
                  ),
                ],
              ),
              child: Row(
                children: [
                  for (var i = 0; i < _items.length; i++)
                    Expanded(
                      child: i == 2 ? const SizedBox() : _tab(context, i),
                    ),
                ],
              ),
            ),
            Positioned(
              top: -22,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Material(
                    color: DeuFraColors.red,
                    shape: const CircleBorder(
                      side: BorderSide(color: Colors.white, width: 4),
                    ),
                    elevation: 8,
                    shadowColor: DeuFraColors.red.withValues(alpha: .5),
                    child: InkWell(
                      customBorder: const CircleBorder(),
                      onTap: () => onTap(2),
                      child: const SizedBox(
                        width: 62,
                        height: 62,
                        child: Icon(Icons.mic, color: Colors.white, size: 30),
                      ),
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    'Speaking',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: index == 2 ? DeuFraColors.red : DeuFraColors.muted,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _tab(BuildContext context, int i) {
    final active = index == i;
    final color = active ? DeuFraColors.red : DeuFraColors.muted;
    return InkWell(
      borderRadius: BorderRadius.circular(999),
      onTap: () => onTap(i),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(_items[i].$1, color: color, size: 24),
          const SizedBox(height: 2),
          Text(
            _items[i].$2,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: color,
            ),
          ),
        ],
      ),
    );
  }
}

/// Pull-to-refresh with animated Pip instead of the default spinner.
/// Placeholder animation until the real animated Pip asset arrives.
class PipRefresh extends StatelessWidget {
  const PipRefresh({super.key, required this.onRefresh, required this.child});
  final Future<void> Function() onRefresh;
  final Widget child;
  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      onRefresh: onRefresh,
      color: DeuFraColors.red,
      backgroundColor: Colors.white,
      displacement: 64,
      strokeWidth: 3,
      child: child,
    );
  }
}

class SkeletonBox extends StatefulWidget {
  const SkeletonBox({
    super.key,
    this.height = 20,
    this.width,
    this.radius = 12,
  });
  final double height;
  final double? width;
  final double radius;
  @override
  State<SkeletonBox> createState() => _SkeletonBoxState();
}

class _SkeletonBoxState extends State<SkeletonBox>
    with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1100),
  )..repeat(reverse: true);
  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _c,
      builder: (_, child) => Container(
        height: widget.height,
        width: widget.width,
        decoration: BoxDecoration(
          color: Color.lerp(
            const Color(0xFFF4F4F5),
            const Color(0xFFE4E4E7),
            _c.value,
          ),
          borderRadius: BorderRadius.circular(widget.radius),
        ),
      ),
    );
  }
}

class PageSkeleton extends StatelessWidget {
  const PageSkeleton({super.key});
  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: const [
        SkeletonBox(height: 34, width: 220),
        SizedBox(height: 16),
        SkeletonBox(height: 180, radius: 20),
        SizedBox(height: 16),
        SkeletonBox(height: 96, radius: 20),
        SizedBox(height: 16),
        SkeletonBox(height: 96, radius: 20),
      ],
    );
  }
}

class EmptyState extends StatelessWidget {
  const EmptyState({
    super.key,
    required this.title,
    required this.message,
    this.icon = Icons.inbox_outlined,
  });
  final String title;
  final String message;
  final IconData icon;
  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Pip(size: 96),
            const SizedBox(height: 16),
            Text(
              title,
              style: Theme.of(context).textTheme.titleLarge,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              message,
              style: const TextStyle(color: DeuFraColors.muted),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}

class ErrorState extends StatelessWidget {
  const ErrorState({super.key, required this.message, required this.onRetry});
  final String message;
  final VoidCallback onRetry;
  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(
              Icons.cloud_off_outlined,
              size: 48,
              color: DeuFraColors.muted,
            ),
            const SizedBox(height: 16),
            Text(message, textAlign: TextAlign.center),
            const SizedBox(height: 16),
            ChunkyButton(label: 'Try again', onPressed: onRetry),
          ],
        ),
      ),
    );
  }
}
