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
    Paint c(Color col) => Paint()..color = col;
    final orange = c(const Color(0xFFF59E42));
    final orangeDark = c(const Color(0xFFE67E22));
    final cream = c(const Color(0xFFFFF3E2));
    final dark = c(const Color(0xFF2B2118));
    final pink = c(const Color(0xFFFFB3C1));
    // Tail
    canvas.drawOval(Rect.fromLTWH(s*.02,s*.58,s*.34,s*.30), orangeDark);
    canvas.drawOval(Rect.fromLTWH(s*.02,s*.58,s*.18,s*.18), cream);
    // Raised waving arm (right)
    canvas.save();
    canvas.translate(s*.80,s*.52); canvas.rotate(-.55);
    canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(-s*.07,-s*.34,s*.14,s*.36),Radius.circular(s*.07)), orange);
    canvas.drawCircle(Offset(0,-s*.36),s*.085,cream);
    canvas.restore();
    // Body
    canvas.drawOval(Rect.fromCenter(center:Offset(s*.5,s*.82),width:s*.58,height:s*.38), orange);
    canvas.drawOval(Rect.fromCenter(center:Offset(s*.5,s*.86),width:s*.34,height:s*.26), cream);
    // Ears with pink inner
    for (final dx in [.24,.76]) {
      final ear=Path()..moveTo(s*(dx-.17),s*.36)..quadraticBezierTo(s*dx,s*.02,s*(dx+.17),s*.36)..close();
      canvas.drawPath(ear,orange);
      final inner=Path()..moveTo(s*(dx-.09),s*.32)..quadraticBezierTo(s*dx,s*.12,s*(dx+.09),s*.32)..close();
      canvas.drawPath(inner,pink);
    }
    // Head
    canvas.drawOval(Rect.fromCenter(center:Offset(s*.5,s*.47),width:s*.78,height:s*.70), orange);
    canvas.drawOval(Rect.fromCenter(center:Offset(s*.5,s*.60),width:s*.58,height:s*.42), cream);
    // Cheeks
    canvas.drawOval(Rect.fromCenter(center:Offset(s*.27,s*.57),width:s*.16,height:s*.09), pink);
    canvas.drawOval(Rect.fromCenter(center:Offset(s*.73,s*.57),width:s*.16,height:s*.09), pink);
    // Eyes with highlights + lashes
    for (final dx in [.37,.63]) {
      canvas.drawOval(Rect.fromCenter(center:Offset(s*dx,s*.46),width:s*.11,height:s*.15), dark);
      canvas.drawCircle(Offset(s*(dx+.018),s*.425),s*.022,c(Colors.white));
      final lash=Paint()..color=const Color(0xFF2B2118)..strokeWidth=s*.014..strokeCap=StrokeCap.round;
      canvas.drawLine(Offset(s*(dx-.05),s*.40),Offset(s*(dx-.085),s*.365),lash);
    }
    // Nose + smile
    canvas.drawOval(Rect.fromCenter(center:Offset(s*.5,s*.585),width:s*.11,height:s*.075), dark);
    final smile=Paint()..color=const Color(0xFF7C4A21)..style=PaintingStyle.stroke..strokeWidth=s*.016..strokeCap=StrokeCap.round;
    canvas.drawArc(Rect.fromCenter(center:Offset(s*.5,s*.60),width:s*.22,height:s*.16),.25,2.65,false,smile);
    // Freckles
    for (final o in [Offset(.34,.56),Offset(.39,.585),Offset(.66,.56),Offset(.61,.585)])
      canvas.drawCircle(Offset(s*o.dx,s*o.dy),s*.008,c(const Color(0xFFD98E4A)));
    // Striped scarf red/white/blue
    final scarf=RRect.fromRectAndRadius(Rect.fromLTWH(s*.24,s*.735,s*.52,s*.11),Radius.circular(s*.05));
    canvas.save(); canvas.clipRRect(scarf);
    const cols=[Color(0xFFDC2626),Colors.white,Color(0xFF38BDF8),Colors.white,Color(0xFFDC2626),Color(0xFF2563EB)];
    for(var i=0;i<cols.length;i++) canvas.drawRect(Rect.fromLTWH(s*(.24+i*.087),s*.735,s*.087,s*.11),c(cols[i]));
    canvas.restore();
    canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(s*.63,s*.80,s*.13,s*.16),Radius.circular(s*.03)),c(DeuFraColors.blue));
    // Paws
    canvas.drawOval(Rect.fromCenter(center:Offset(s*.36,s*.965),width:s*.20,height:s*.09),cream);
    canvas.drawOval(Rect.fromCenter(center:Offset(s*.64,s*.965),width:s*.20,height:s*.09),cream);
  }
  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

/// Pip on the pale-blue disc from the mockups.
class PipDisc extends StatelessWidget {
  const PipDisc({super.key, this.size = 210});
  final double size;
  @override
  Widget build(BuildContext context) => Container(
        width: size, height: size,
        decoration: const BoxDecoration(color: Color(0xFFE3F0FB), shape: BoxShape.circle),
        alignment: Alignment.center,
        child: Pip(size: size * .86),
      );
}

/// Rounded flag badge (mockup language cards / splash footer).
class FlagBadge extends StatelessWidget {
  const FlagBadge({super.key, required this.lang, this.width = 52, this.height = 36});
  final String lang; final double width; final double height;
  @override
  Widget build(BuildContext context) => Container(
        width: width, height: height,
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(7),
            border: Border.all(color: DeuFraColors.border)),
        child: ClipRRect(borderRadius: BorderRadius.circular(6),
            child: FlagStripes(lang: lang, height: height)),
      );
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
        borderRadius: BorderRadius.circular(14),
        boxShadow: [
          BoxShadow(
            color: c.withValues(alpha: .35),
            blurRadius: 12,
            offset: const Offset(0, 5),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: onPressed,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 17, horizontal: 20),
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
                    fontSize: 17,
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
          Container(width: 42, height: 30, alignment: Alignment.center,
            decoration: BoxDecoration(color: active ? const Color(0xFFFFE4E6) : Colors.transparent,
                borderRadius: BorderRadius.circular(999)),
            child: Icon(_items[i].$1, color: color, size: 23)),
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
      backgroundColor: const Color(0xFFFFE4E6),
      displacement: 72,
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

/// Mockup top bar: DeuFra logo left, avatar + menu pill right.
class AppTopBar extends StatelessWidget {
  const AppTopBar({super.key, this.initial = 'G', this.trailing});
  final String initial;
  final Widget? trailing;
  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    return Row(children: [
      const DeuFraLogo(fontSize: 25),
      const Spacer(),
      ?trailing,
      Container(
        padding: const EdgeInsets.fromLTRB(5, 5, 12, 5),
        decoration: BoxDecoration(
          color: dark ? const Color(0xFF18181B) : Colors.white,
          borderRadius: BorderRadius.circular(999),
          border: Border.all(color: dark ? const Color(0xFF27272A) : DeuFraColors.border),
          boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: .05), blurRadius: 10, offset: const Offset(0, 3))],
        ),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          CircleAvatar(radius: 15, backgroundColor: DeuFraColors.red,
              child: Text(initial, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 14))),
          const SizedBox(width: 8),
          const Icon(Icons.menu, size: 20),
        ]),
      ),
    ]);
  }
}

/// Red tracked eyebrow label above screen titles (mockups).
class Eyebrow extends StatelessWidget {
  const Eyebrow(this.text, {super.key, this.icon});
  final String text; final IconData? icon;
  @override
  Widget build(BuildContext context) => Row(mainAxisSize: MainAxisSize.min, children: [
        if (icon != null) ...[Icon(icon, size: 15, color: DeuFraColors.red), const SizedBox(width: 6)],
        Text(text.toUpperCase(), style: const TextStyle(color: DeuFraColors.red, fontSize: 12, fontWeight: FontWeight.w900, letterSpacing: 1.1)),
      ]);
}

class ScreenTitle extends StatelessWidget {
  const ScreenTitle(this.text, {super.key, this.size = 29});
  final String text; final double size;
  @override
  Widget build(BuildContext context) => Text(text,
      style: TextStyle(fontSize: size, fontWeight: FontWeight.w900, letterSpacing: -.6, height: 1.08));
}

/// Pill chip: selected red (or blue), unselected white bordered.
class MockChip extends StatelessWidget {
  const MockChip({super.key, required this.label, required this.selected, required this.onTap, this.blue = false, this.icon});
  final String label; final bool selected; final VoidCallback onTap; final bool blue; final IconData? icon;
  @override
  Widget build(BuildContext context) {
    final fill = blue ? const Color(0xFF0284C7) : DeuFraColors.red;
    return Material(
      color: selected ? fill : Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999),
          side: BorderSide(color: selected ? fill : DeuFraColors.border)),
      child: InkWell(
        borderRadius: BorderRadius.circular(999), onTap: onTap,
        child: Padding(padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            if (icon != null) ...[Icon(icon, size: 16, color: selected ? Colors.white : DeuFraColors.ink), const SizedBox(width: 6)],
            Text(label, style: TextStyle(fontWeight: FontWeight.w800, fontSize: 14,
                color: selected ? Colors.white : DeuFraColors.ink)),
          ])),
      ),
    );
  }
}

/// A/B/C/D answer option tile (lesson/quiz/review mockups).
class OptionTile extends StatelessWidget {
  const OptionTile({super.key, required this.letter, required this.text, required this.onTap, this.state = 0});
  final String letter; final String text; final VoidCallback? onTap;
  final int state; // 0 idle, 1 selected-red, 2 selected-blue, 3 correct, 4 wrong
  @override
  Widget build(BuildContext context) {
    final (bg, border, badge) = switch (state) {
      1 => (const Color(0xFFFFE4E6), DeuFraColors.red, DeuFraColors.red),
      2 => (const Color(0xFFE0F2FE), const Color(0xFF0284C7), const Color(0xFF0284C7)),
      3 => (const Color(0xFFDCFCE7), DeuFraColors.green, DeuFraColors.green),
      4 => (const Color(0xFFFFE4E6), DeuFraColors.red, DeuFraColors.red),
      _ => (Colors.white, DeuFraColors.border, const Color(0xFFF4F4F5)),
    };
    return Material(
      color: bg,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14),
          side: BorderSide(color: border, width: state == 0 ? 1 : 1.6)),
      child: InkWell(
        borderRadius: BorderRadius.circular(14), onTap: onTap,
        child: Padding(padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
          child: Row(children: [
            CircleAvatar(radius: 15, backgroundColor: badge,
                child: Text(letter, style: TextStyle(fontWeight: FontWeight.w900, fontSize: 13,
                    color: state == 0 ? DeuFraColors.muted : Colors.white))),
            const SizedBox(width: 12),
            Expanded(child: Text(text, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600))),
          ])),
      ),
    );
  }
}

/// White soft-shadow card, radius 20 (mockup cards).
class SoftCard extends StatelessWidget {
  const SoftCard({super.key, required this.child, this.color, this.padding = const EdgeInsets.all(18), this.onTap});
  final Widget child; final Color? color; final EdgeInsets padding; final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      decoration: BoxDecoration(
        color: color ?? (dark ? const Color(0xFF18181B) : Colors.white),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: dark ? const Color(0xFF27272A) : const Color(0xFFECECF0)),
        boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: .045), blurRadius: 16, offset: const Offset(0, 5))],
      ),
      child: Material(color: Colors.transparent,
        child: InkWell(borderRadius: BorderRadius.circular(20), onTap: onTap,
            child: Padding(padding: padding, child: child))),
    );
  }
}

class SpeechBubble extends StatelessWidget {
  const SpeechBubble(this.text, {super.key});
  final String text;
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(999),
            border: Border.all(color: const Color(0xFFBAE6FD))),
        child: Text(text, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
      );
}

/// Rounded progress track with red/blue fill. Animates to its value so
/// bars sweep in smoothly instead of jumping (29 Dec reveal pass).
class MockProgress extends StatelessWidget {
  const MockProgress({super.key, required this.value, this.color = DeuFraColors.red, this.height = 8});
  final double value; final Color color; final double height;
  @override
  Widget build(BuildContext context) {
    final target = value.clamp(0, 1).toDouble();
    if (MediaQuery.disableAnimationsOf(context)) return _bar(target);
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: target),
      duration: const Duration(milliseconds: 700),
      curve: Curves.easeOutCubic,
      builder: (_, v, _) => _bar(v),
    );
  }
  Widget _bar(double v) => ClipRRect(
        borderRadius: BorderRadius.circular(999),
        child: LinearProgressIndicator(value: v, minHeight: height,
            color: color, backgroundColor: const Color(0xFFF0F0F3)),
      );
}

/// Staggered reveal: fade + slide-up, delayed by [index] so cards on a
/// screen cascade in one after another (reel-inspired, 29 Dec 2026).
/// Layout is untouched — only opacity/transform animate, so nothing
/// shifts or overlaps while it plays. Respects reduced-motion.
class Reveal extends StatefulWidget {
  const Reveal({super.key, required this.child, this.index = 0});
  final Widget child;
  final int index;
  @override
  State<Reveal> createState() => _RevealState();
}

class _RevealState extends State<Reveal> with SingleTickerProviderStateMixin {
  // Stagger is an interval inside one controller (no timers), so the
  // delay is 70ms per index, then a 520ms ease-out reveal.
  late final int _delayMs = 70 * widget.index.clamp(0, 10);
  late final AnimationController _c = AnimationController(
    vsync: this,
    duration: Duration(milliseconds: _delayMs + 520),
  );
  late final Animation<double> _t = CurvedAnimation(
    parent: _c,
    curve: Interval(
      _delayMs / (_delayMs + 520),
      1,
      curve: Curves.easeOutCubic,
    ),
  );
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = 1;
      return;
    }
    _c.forward();
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
        animation: _t,
        builder: (_, child) => Opacity(
          opacity: _t.value,
          child: Transform.translate(
            offset: Offset(0, 18 * (1 - _t.value)),
            child: child,
          ),
        ),
        child: widget.child,
      );
}
