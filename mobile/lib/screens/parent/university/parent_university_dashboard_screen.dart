import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../../providers/auth_provider.dart';
import '../../../providers/language_provider.dart';
import '../../../providers/parent_provider.dart';
import '../../../utils/responsive.dart';

// ── Palette ────────────────────────────────────────────────────
const _bg      = Color(0xFFF2F4F8);
const _white   = Colors.white;
const _grad1   = Color(0xFF26C6DA);
const _grad2   = Color(0xFF80DEEA);
const _grad3   = Color(0xFFE0F7FA);
const _primary = Color(0xFF00ACC1);
const _text    = Color(0xFF1A2340);
const _sub     = Color(0xFF7A8BA0);

class _QuickCard {
  final IconData icon;
  final Color color;
  final String title;
  final String subtitle;
  final VoidCallback onTap;
  const _QuickCard({
    required this.icon, required this.color,
    required this.title, required this.subtitle,
    required this.onTap,
  });
}

class ParentUniversityDashboardScreen extends StatefulWidget {
  const ParentUniversityDashboardScreen({super.key});
  @override
  State<ParentUniversityDashboardScreen> createState() =>
      _ParentUniversityDashboardScreenState();
}

class _ParentUniversityDashboardScreenState
    extends State<ParentUniversityDashboardScreen>
    with SingleTickerProviderStateMixin {
  String _lang = 'fr';

  late final AnimationController _ctrl;
  late final Animation<double>   _fade;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(vsync: this, duration: const Duration(milliseconds: 600));
    _fade = CurvedAnimation(parent: _ctrl, curve: Curves.easeOut);
    _ctrl.forward();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<ParentProvider>().load();
    });
  }

  @override
  void dispose() { _ctrl.dispose(); super.dispose(); }

  TextStyle _font(TextStyle base) => _lang == 'ar'
      ? GoogleFonts.cairo(textStyle: base)
      : GoogleFonts.titilliumWeb(textStyle: base);

  String _t(String fr, String ar, String en) =>
      _lang == 'ar' ? ar : _lang == 'en' ? en : fr;

  @override
  Widget build(BuildContext context) {
    _lang = context.watch<LanguageProvider>().lang;
    final isRtl      = _lang == 'ar';
    final parentProv = context.watch<ParentProvider>();
    final authUser   = context.read<AuthProvider>().currentUser;
    final children   = parentProv.children;
    final child      = children.isNotEmpty ? children.first : null;

    final cards = [
      _QuickCard(
        icon: Icons.calendar_month_outlined,
        color: const Color(0xFF5C6BC0),
        title: _t('Emploi du temps', 'الجدول الدراسي', 'Schedule'),
        subtitle: _t('Cours & amphis', 'الحصص والمدرجات', 'Classes & halls'),
        onTap: () {},
      ),
      _QuickCard(
        icon: Icons.bar_chart_rounded,
        color: const Color(0xFF26A69A),
        title: _t('Notes', 'النتائج', 'Grades'),
        subtitle: _t('Relevés & bulletins', 'الدرجات والكشوف', 'Transcripts'),
        onTap: () => context.go('/parent/notes'),
      ),
      _QuickCard(
        icon: Icons.assignment_outlined,
        color: const Color(0xFFF9A825),
        title: _t('Travaux', 'الأعمال', 'Assignments'),
        subtitle: _t('TP, TD, projets', 'أعمال تطبيقية', 'Labs & projects'),
        onTap: () {},
      ),
      _QuickCard(
        icon: Icons.account_balance_wallet_outlined,
        color: const Color(0xFFEF5350),
        title: _t('Paiements', 'المدفوعات', 'Payments'),
        subtitle: _t('Frais de scolarité', 'رسوم التسجيل', 'Tuition fees'),
        onTap: () {},
      ),
      _QuickCard(
        icon: Icons.folder_outlined,
        color: const Color(0xFF8E54E9),
        title: _t('Documents', 'الوثائق', 'Documents'),
        subtitle: _t('Attestations, relevés', 'شهادات ووثائق', 'Certificates'),
        onTap: () {},
      ),
      _QuickCard(
        icon: Icons.chat_bubble_outline_rounded,
        color: const Color(0xFF00897B),
        title: _t('Messages', 'الرسائل', 'Messages'),
        subtitle: _t('Contact université', 'تواصل مع الجامعة', 'Contact uni'),
        onTap: () => context.go('/parent/messages'),
      ),
    ];

    return Directionality(
      textDirection: isRtl ? TextDirection.rtl : TextDirection.ltr,
      child: Scaffold(
        backgroundColor: _bg,
        body: FadeTransition(
          opacity: _fade,
          child: RefreshIndicator(
            color: _primary,
            onRefresh: () async {
              await Future.wait([
                context.read<AuthProvider>().refreshProfile(),
                context.read<ParentProvider>().refresh(),
              ]);
            },
            child: SingleChildScrollView(
              physics: const AlwaysScrollableScrollPhysics(),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _buildHeader(child, authUser),
                  const SizedBox(height: 28),
                  ResponsiveCenter(
                    child: Builder(builder: (context) {
                      final pad  = Responsive.padding(context);
                      final cols = Responsive.gridColumns(context).clamp(2, 3);
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Padding(
                            padding: EdgeInsets.symmetric(horizontal: pad),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(_t('Accès rapide', 'وصول سريع', 'Quick access'),
                                    style: _font(const TextStyle(
                                      color: _text, fontSize: 18, fontWeight: FontWeight.w800,
                                    ))),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                                  decoration: BoxDecoration(
                                    color: _primary.withValues(alpha: 0.09),
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: Text(_t('Voir tout', 'الكل', 'All'),
                                      style: _font(const TextStyle(
                                        color: _primary, fontSize: 12, fontWeight: FontWeight.w700,
                                      ))),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 16),
                          Padding(
                            padding: EdgeInsets.symmetric(horizontal: pad),
                            child: GridView.count(
                              crossAxisCount: cols,
                              shrinkWrap: true,
                              physics: const NeverScrollableScrollPhysics(),
                              mainAxisSpacing: 14,
                              crossAxisSpacing: 14,
                              childAspectRatio: 1.55,
                              children: cards.map(_buildQuickCard).toList(),
                            ),
                          ),
                          const SizedBox(height: 28),
                        ],
                      );
                    }),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  // ── HEADER ────────────────────────────────────────────────────
  Widget _buildHeader(ChildModel? child, dynamic authUser) {
    final name       = child?.fullName  ?? authUser?.fullName ?? 'Étudiant';
    final photoUrl   = child?.photoUrl;
    final logoUrl    = child?.schoolLogo;
    final schoolName = child?.schoolName ?? authUser?.schoolName ?? '';
    final specialty  = child?.specialty  ?? '';
    final levelName  = child?.levelName  ?? '';
    final className  = child?.className  ?? '';
    final initials   = _initials(name);

    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft, end: Alignment.bottomRight,
          colors: [_grad1, _grad2, _grad3], stops: [0.0, 0.5, 1.0],
        ),
        borderRadius: BorderRadius.only(
          bottomLeft: Radius.circular(0), bottomRight: Radius.circular(32),
        ),
        boxShadow: [
          BoxShadow(color: Color(0xFF80D8FF), blurRadius: 24, spreadRadius: 2, offset: Offset(0, 6)),
          BoxShadow(color: Color(0xFF29B6F6), blurRadius: 48, spreadRadius: 0, offset: Offset(0, 8)),
        ],
      ),
      child: Stack(children: [
        Positioned(
          top: -60, right: -60,
          child: Container(
            width: 200, height: 200,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: Colors.white.withValues(alpha: 0.08),
            ),
          ),
        ),
        SafeArea(
          child: Padding(
            padding: EdgeInsets.fromLTRB(
                Responsive.padding(context), 16, Responsive.padding(context), 28),
            child: ResponsiveCenter(
            child: LayoutBuilder(builder: (context, constraints) {
              final w           = constraints.maxWidth;
              final avatarBig   = (w * 0.27).clamp(72.0, 120.0);
              final avatarSmall = (avatarBig * 0.33).clamp(28.0, 40.0);
              final logoSize    = (avatarBig * 0.25).clamp(22.0, 30.0);
              final nameFontSz  = (w * 0.042).clamp(13.0, 18.0);
              final infoFontSz  = (w * 0.028).clamp(9.0, 12.0);
              final labelFontSz = (w * 0.022).clamp(7.0, 10.0);
            return Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(children: [
                        Container(
                          width: avatarSmall, height: avatarSmall,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: Colors.white.withValues(alpha: 0.30),
                            border: Border.all(color: Colors.white.withValues(alpha: 0.60), width: 1.5),
                          ),
                          child: ClipOval(
                            child: photoUrl != null
                                ? Image.network(photoUrl, width: avatarSmall, height: avatarSmall, fit: BoxFit.cover,
                                    errorBuilder: (c, e, s) => Center(child: Text(initials,
                                        style: _font(TextStyle(color: _white, fontSize: avatarSmall * 0.36, fontWeight: FontWeight.w800)))))
                                : Center(child: Text(initials,
                                    style: _font(TextStyle(color: _white, fontSize: avatarSmall * 0.36, fontWeight: FontWeight.w800)))),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(child: Text(name,
                            style: _font(TextStyle(color: _white, fontSize: nameFontSz, fontWeight: FontWeight.w800)),
                            overflow: TextOverflow.ellipsis)),
                      ]),
                      const SizedBox(height: 14),

                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.88),
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: Row(mainAxisSize: MainAxisSize.min, children: [
                          ClipOval(
                            child: logoUrl != null
                                ? Image.network(logoUrl, width: logoSize, height: logoSize, fit: BoxFit.cover,
                                    errorBuilder: (c, e, s) => _logoFallback())
                                : _logoFallback(),
                          ),
                          const SizedBox(width: 8),
                          Flexible(child: Text(schoolName,
                              style: _font(TextStyle(color: _text, fontSize: infoFontSz, fontWeight: FontWeight.w700)),
                              overflow: TextOverflow.ellipsis)),
                        ]),
                      ),
                      const SizedBox(height: 10),

                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.88),
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: Row(mainAxisSize: MainAxisSize.min, children: [
                          _infoChip(_t('Spécialité', 'التخصص', 'Major'), specialty.isNotEmpty ? specialty : '-',
                              labelSz: labelFontSz, valueSz: infoFontSz * 0.92),
                          _divider(),
                          _infoChip(_t('Niveau', 'السنة', 'Year'), levelName.isNotEmpty ? levelName : '-',
                              labelSz: labelFontSz, valueSz: infoFontSz * 0.92),
                          _divider(),
                          _infoChip(_t('Groupe', 'الفوج', 'Group'), className.isNotEmpty ? className : '-',
                              labelSz: labelFontSz, valueSz: infoFontSz * 0.92),
                        ]),
                      ),
                    ],
                  ),
                ),

                const SizedBox(width: 16),

                Container(
                  width: avatarBig, height: avatarBig,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: Colors.white.withValues(alpha: 0.25),
                    border: Border.all(color: Colors.white.withValues(alpha: 0.60), width: 2.5),
                  ),
                  child: ClipOval(
                    child: photoUrl != null
                        ? Image.network(photoUrl, fit: BoxFit.cover,
                            errorBuilder: (c, e, s) => Center(child: Icon(Icons.person_rounded,
                                size: avatarBig * 0.62, color: Colors.white.withValues(alpha: 0.80))))
                        : Center(child: Icon(Icons.person_rounded,
                            size: avatarBig * 0.62, color: Colors.white.withValues(alpha: 0.80))),
                  ),
                ),
              ],
            );
            }),
            ),
          ),
        ),
      ]),
    );
  }

  Widget _logoFallback() => Container(
    width: 28, height: 28,
    color: _primary.withValues(alpha: 0.12),
    child: const Icon(Icons.account_balance_rounded, color: _primary, size: 15),
  );

  Widget _infoChip(String label, String value,
      {double labelSz = 9, double valueSz = 11}) =>
      Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: _font(TextStyle(color: _sub, fontSize: labelSz, fontWeight: FontWeight.w600))),
          Text(value, style: _font(TextStyle(color: _text, fontSize: valueSz, fontWeight: FontWeight.w700))),
        ],
      );

  Widget _divider() => Container(
    margin: const EdgeInsets.symmetric(horizontal: 10),
    width: 1, height: 28,
    color: const Color(0xFFDDE3ED),
  );

  Widget _buildQuickCard(_QuickCard c) {
    return GestureDetector(
      onTap: c.onTap,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: _white,
          borderRadius: BorderRadius.circular(20),
          boxShadow: [BoxShadow(color: c.color.withValues(alpha: 0.10), blurRadius: 12, offset: const Offset(0, 4))],
        ),
        child: Row(children: [
          Stack(clipBehavior: Clip.none, children: [
            Container(
              width: 46, height: 46,
              decoration: BoxDecoration(
                color: c.color.withValues(alpha: 0.10),
                borderRadius: BorderRadius.circular(14),
              ),
              child: Icon(c.icon, color: c.color, size: 23),
            ),
          ]),
          const SizedBox(width: 11),
          Expanded(child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(c.title,
                  style: _font(const TextStyle(color: _text, fontSize: 12, fontWeight: FontWeight.w800)),
                  maxLines: 1, overflow: TextOverflow.ellipsis),
              const SizedBox(height: 2),
              Text(c.subtitle,
                  style: _font(const TextStyle(color: _sub, fontSize: 10)),
                  maxLines: 1, overflow: TextOverflow.ellipsis),
            ],
          )),
        ]),
      ),
    );
  }

  String _initials(String name) {
    final p = name.trim().split(' ');
    if (p.length >= 2) return '${p[0][0]}${p[1][0]}'.toUpperCase();
    return name.isNotEmpty ? name[0].toUpperCase() : '?';
  }
}
