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
const _grad1   = Color.fromARGB(255, 1, 52, 59);
const _grad2   = Color.fromARGB(128, 28, 89, 97);
const _grad3   = Color(0xFFE0F7FA);
const _primary = Color(0xFF00ACC1);
const _text    = Color(0xFF1A2340);
const _sub     = Color(0xFF7A8BA0);
const _red     = Color(0xFFFF5252);
const _green   = Color(0xFF06D6A0);

class _QuickCard {
  final IconData icon;
  final Color color;
  final String title;
  final String subtitle;
  final int badge;
  final VoidCallback onTap;
  const _QuickCard({
    required this.icon, required this.color,
    required this.title, required this.subtitle,
    this.badge = 0, required this.onTap,
  });
}

class ParentDashboardScreen extends StatefulWidget {
  const ParentDashboardScreen({super.key});
  @override
  State<ParentDashboardScreen> createState() => _ParentDashboardScreenState();
}

class _ParentDashboardScreenState extends State<ParentDashboardScreen>
    with SingleTickerProviderStateMixin {
  int    _selectedIndex    = 0;
  int    _focusedCardIndex = -1;
  String _lang             = 'fr';

  late final AnimationController _ctrl;
  late final Animation<double>   _fade;

  static const _cardColors = [
    Color(0xFFB8F9D3), Color(0xFFFFB3C1), Color(0xFFFFD4A3),
    Color(0xFFDCE9FF), Color(0xFFFFD861),
  ];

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
    final isRtl     = _lang == 'ar';
    final parentProv = context.watch<ParentProvider>();
    final summary    = parentProv.summary;
    final children   = parentProv.children;
    final authUser   = context.read<AuthProvider>().currentUser;
    final schoolName = authUser?.schoolName ?? '';
    final schoolLogo = authUser?.schoolLogo;

    final safeIdx = children.isEmpty ? null : _selectedIndex.clamp(0, children.length - 1);
    final child   = safeIdx != null ? children[safeIdx] : null;
    final isUniversity = child?.schoolType == 'university';

    // ── Cartes selon le cas ───────────────────────────────────
    final allCards = <_QuickCard>[
      _QuickCard(
        icon: Icons.bar_chart_rounded,
        color: const Color(0xFF26A69A),
        title: _t('Notes', 'النتائج', 'Grades'),
        subtitle: child?.generalAverage != null
            ? _t('Moy. ${child!.generalAverage!.toStringAsFixed(1)}/20',
                'متوسط ${child.generalAverage!.toStringAsFixed(1)}/20',
                'Avg ${child.generalAverage!.toStringAsFixed(1)}/20')
            : _t('Résultats', 'الدرجات', 'Results'),
        onTap: () => context.go('/parent/notes'),
      ),
      if (!isUniversity)
        _QuickCard(
          icon: Icons.event_busy_outlined,
          color: const Color(0xFFEF5350),
          title: _t('Absences', 'الغيابات', 'Absences'),
          subtitle: (child?.absencesToday ?? 0) > 0
              ? _t('${child!.absencesToday} aujourd\'hui',
                  '${child.absencesToday} اليوم', '${child.absencesToday} today')
              : _t('Aucune absence', 'لا غيابات', 'No absences'),
          badge: child != null ? parentProv.absenceBadge(child.id) : 0,
          onTap: () => context.go('/parent/absences'),
        ),
      _QuickCard(
        icon: Icons.chat_bubble_outline_rounded,
        color: const Color(0xFF00897B),
        title: _t('Messages', 'الرسائل', 'Messages'),
        subtitle: parentProv.messagesBadge > 0
            ? _t('${parentProv.messagesBadge} non lu(s)',
                '${parentProv.messagesBadge} غير مقروء',
                '${parentProv.messagesBadge} unread')
            : _t('Contact école', 'تواصل مع المدرسة', 'Contact school'),
        badge: parentProv.messagesBadge,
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
              if (mounted) { _ctrl.reset(); _ctrl.forward(); }
            },
            child: SingleChildScrollView(
                physics: const AlwaysScrollableScrollPhysics(),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _buildHeader(
                      context,
                      child:            child,
                      schoolName:       child?.schoolName ?? schoolName,
                      schoolLogo:       child?.schoolLogo ?? schoolLogo,
                      parentPhotoUrl:   authUser?.photoUrl,
                      parentInitials:   authUser?.initials ?? '?',
                      loading:          parentProv.isLoading,
                      unreadCount:      summary.unreadNotifications,
                      multipleChildren: children.length > 1,
                    ),
                    const SizedBox(height: 28),

                    ResponsiveCenter(
                      child: Builder(builder: (context) {
                        final pad  = Responsive.padding(context);
                        return Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            // ── Titre section ──────────────────────────
                            Padding(
                              padding: EdgeInsets.symmetric(horizontal: pad),
                              child: Text(
                                _t('Accès rapide', 'وصول سريع', 'Quick access'),
                                style: _font(const TextStyle(
                                  color: _text, fontSize: 18, fontWeight: FontWeight.w800,
                                )),
                              ),
                            ),
                            const SizedBox(height: 16),

                            // ── Grille cartes ──────────────────────────
                            Padding(
                              padding: EdgeInsets.symmetric(horizontal: pad),
                              child: GridView.builder(
                                shrinkWrap: true,
                                physics: const NeverScrollableScrollPhysics(),
                                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                                  crossAxisCount: 3,
                                  crossAxisSpacing: 10,
                                  mainAxisSpacing: 10,
                                  childAspectRatio: 220 / 280,
                                ),
                                itemCount: allCards.length,
                                itemBuilder: (ctx, i) => AnimatedOpacity(
                                  duration: const Duration(milliseconds: 200),
                                  opacity: _focusedCardIndex == -1 || _focusedCardIndex == i
                                      ? 1.0 : 0.2,
                                  child: GestureDetector(
                                    onTapDown:   (_) => setState(() => _focusedCardIndex = i),
                                    onTapUp:     (_) {
                                      setState(() => _focusedCardIndex = -1);
                                      allCards[i].onTap();
                                    },
                                    onTapCancel: () => setState(() => _focusedCardIndex = -1),
                                    child: _buildQuickCard(allCards[i], i),
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 28),

                            // ── Stats période (T1/T2/T3 ou S1/S2) ──────
                            if (child != null && child.periodAverages.isNotEmpty) ...[
                              Padding(
                                padding: EdgeInsets.symmetric(horizontal: pad),
                                child: Text(
                                  _t('Mes résultats', 'نتائجي', 'My results'),
                                  style: _font(const TextStyle(
                                    color: _text, fontSize: 18, fontWeight: FontWeight.w800,
                                  )),
                                ),
                              ),
                              const SizedBox(height: 12),
                              _buildPeriodStats(child, pad),
                              const SizedBox(height: 20),
                            ],
                          ],
                        );
                      }),
                    ),

                    const SizedBox(height: 80),
                  ],
                ),
            ),
          ),
        ),
      ),
    );
  }

  // ── Stats périodes ────────────────────────────────────────────
  Widget _buildPeriodStats(ChildModel child, double pad) {
    return SizedBox(
      height: 110,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: EdgeInsets.symmetric(horizontal: pad),
        itemCount: child.periodAverages.length,
        separatorBuilder: (_, _) => const SizedBox(width: 10),
        itemBuilder: (ctx, i) {
          final p = child.periodAverages[i];
          final hasAvg = p.average != null;
          return Container(
            width: 130,
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: _white,
              borderRadius: BorderRadius.circular(16),
              boxShadow: [BoxShadow(
                color: Colors.black.withValues(alpha: 0.05),
                blurRadius: 10, offset: const Offset(0, 3),
              )],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(p.periodName,
                    style: _font(const TextStyle(
                      color: _sub, fontSize: 10, fontWeight: FontWeight.w600,
                    )),
                    overflow: TextOverflow.ellipsis),
                Text(
                  hasAvg ? '${p.average!.toStringAsFixed(2)}/20' : '—',
                  style: _font(TextStyle(
                    color: hasAvg ? _primary : _sub,
                    fontSize: 20, fontWeight: FontWeight.w900,
                  )),
                ),
                if (hasAvg && p.rank != null && p.classSize != null)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(
                      color: _primary.withValues(alpha: 0.10),
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      '${_t('Rang', 'الرتبة', 'Rank')} ${p.rank}/${p.classSize}',
                      style: _font(const TextStyle(
                        color: _primary, fontSize: 9, fontWeight: FontWeight.w700,
                      )),
                    ),
                  )
                else
                  Text(
                    _t('Non disponible', 'غير متاح', 'Unavailable'),
                    style: _font(const TextStyle(color: _sub, fontSize: 9)),
                  ),
              ],
            ),
          );
        },
      ),
    );
  }

  // ── Header ────────────────────────────────────────────────────
  Widget _buildHeader(
    BuildContext context, {
    required ChildModel? child,
    required String schoolName,
    required String? schoolLogo,
    required String? parentPhotoUrl,
    required String parentInitials,
    required bool loading,
    required int unreadCount,
    required bool multipleChildren,
  }) {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft, end: Alignment.bottomRight,
          colors: [_grad1, _grad2, _grad3], stops: [0.0, 0.5, 1.0],
        ),
        borderRadius: BorderRadiusDirectional.only(
          bottomStart: Radius.zero, bottomEnd: Radius.circular(252),
        ),
        boxShadow: [
          BoxShadow(
            color: Color(0xFF80D8FF),
            blurRadius: 24,
            spreadRadius: 2,
            offset: Offset(0, 6),
          ),
          BoxShadow(
            color: Color(0xFF29B6F6),
            blurRadius: 48,
            spreadRadius: 0,
            offset: Offset(0, 8),
          ),
        ],
      ),
      child: Stack(children: [
        PositionedDirectional(
          top: -60, end: -60,
          child: Container(
            width: 200, height: 200,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: Colors.white.withValues(alpha: 0.08),
            ),
          ),
        ),
        SafeArea(
          bottom: false,
          child: Padding(
            padding: EdgeInsets.fromLTRB(
                Responsive.padding(context), 16, Responsive.padding(context), 33),
            child: ResponsiveCenter(
              child: loading && child == null
                ? _buildSkeleton()
                : child == null
                    ? _buildEmpty()
                    : _buildContent(
                        context,
                        child:            child,
                        schoolName:       schoolName,
                        schoolLogo:       schoolLogo,
                        parentPhotoUrl:   parentPhotoUrl,
                        parentInitials:   parentInitials,
                        unreadCount:      unreadCount,
                        multipleChildren: multipleChildren,
                      ),
            ),
          ),
        ),
      ]),
    );
  }

  Widget _buildContent(
    BuildContext context, {
    required ChildModel child,
    required String schoolName,
    required String? schoolLogo,
    required String? parentPhotoUrl,
    required String parentInitials,
    required int unreadCount,
    required bool multipleChildren,
  }) {
    return LayoutBuilder(builder: (context, constraints) {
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
              // ── Ligne 1: avatar + nom + actions ──────────────
              Row(children: [
                Container(
                  width: avatarSmall, height: avatarSmall,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: Colors.white.withValues(alpha: 0.30),
                    border: Border.all(color: Colors.white.withValues(alpha: 0.60), width: 1.5),
                  ),
                  child: ClipOval(
                    child: child.photoUrl != null
                        ? Image.network(child.photoUrl!, width: avatarSmall, height: avatarSmall, fit: BoxFit.cover,
                            errorBuilder: (c, e, s) => Center(child: Text(child.initials,
                                style: _font(TextStyle(
                                  color: _white, fontSize: avatarSmall * 0.36, fontWeight: FontWeight.w800,
                                )))))
                        : Center(child: Text(child.initials,
                            style: _font(TextStyle(
                              color: _white, fontSize: avatarSmall * 0.36, fontWeight: FontWeight.w800,
                            )))),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(child: Text(child.fullName,
                    style: _font(TextStyle(
                      color: _white, fontSize: nameFontSz, fontWeight: FontWeight.w800,
                    )),
                    overflow: TextOverflow.ellipsis)),
                // Swap enfant (seulement si plusieurs)
                if (multipleChildren) ...[
                  GestureDetector(
                    onTap: () => _showChildSelector(context),
                    child: Container(
                      padding: const EdgeInsets.all(6),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.20),
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: const Icon(Icons.swap_vert_rounded, color: _white, size: 18),
                    ),
                  ),
                  const SizedBox(width: 8),
                ],
                // Cloche notif → /parent/notifications
                GestureDetector(
                  onTap: () => context.push('/parent/notifications'),
                  child: Stack(clipBehavior: Clip.none, children: [
                    Container(
                      padding: const EdgeInsets.all(6),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.20),
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: const Icon(Icons.notifications_outlined, color: _white, size: 18),
                    ),
                    if (unreadCount > 0)
                      Positioned(
                        right: -2, top: -2,
                        child: Container(
                          width: 15, height: 15,
                          decoration: const BoxDecoration(color: _red, shape: BoxShape.circle),
                          child: Center(child: Text('$unreadCount',
                              style: _font(const TextStyle(
                                color: _white, fontSize: 7, fontWeight: FontWeight.w900,
                              )))),
                        ),
                      ),
                  ]),
                ),
                const SizedBox(width: 8),
                // Sélecteur langue
                GestureDetector(
                  onTap: () {
                    final lp = context.read<LanguageProvider>();
                    final next = lp.lang == 'fr' ? 'ar' : lp.lang == 'ar' ? 'en' : 'fr';
                    lp.setLang(next);
                  },
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.20),
                      borderRadius: BorderRadius.circular(4),
                    ),
                    child: Text(_lang.toUpperCase(),
                        style: _font(const TextStyle(
                          color: _white, fontSize: 11, fontWeight: FontWeight.w800,
                        ))),
                  ),
                ),
              ]),
              const SizedBox(height: 14),

              // ── Logo + nom école ──────────────────────────────
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.88),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Row(mainAxisSize: MainAxisSize.min, children: [
                  ClipOval(
                    child: schoolLogo != null
                        ? Image.network(schoolLogo, width: logoSize, height: logoSize, fit: BoxFit.cover,
                            errorBuilder: (c, e, s) => _logoFallback())
                        : _logoFallback(),
                  ),
                  const SizedBox(width: 8),
                  Flexible(child: Text(schoolName,
                      style: _font(TextStyle(
                        color: _text, fontSize: infoFontSz, fontWeight: FontWeight.w700,
                      )),
                      overflow: TextOverflow.ellipsis)),
                ]),
              ),
              const SizedBox(height: 10),

              // ── Cycle | Niveau | Classe ────────────────────────
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.88),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Row(mainAxisSize: MainAxisSize.min, children: [
                  _infoChip(_t('Cycle', 'الطور', 'Cycle'), _cycleLabel(child.schoolCycle),
                      labelSz: labelFontSz, valueSz: infoFontSz * 0.92),
                  _divider(),
                  _infoChip(_t('Niveau', 'المستوى', 'Level'), child.levelName,
                      labelSz: labelFontSz, valueSz: infoFontSz * 0.92),
                  _divider(),
                  _infoChip(_t('Classe', 'القسم', 'Class'), child.className,
                      labelSz: labelFontSz, valueSz: infoFontSz * 0.92),
                ]),
              ),
            ],
          ),
        ),
        const SizedBox(width: 16),

        // ── Grand avatar parent ───────────────────────────────
        Container(
          width: avatarBig, height: avatarBig,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: Colors.white.withValues(alpha: 0.25),
            border: Border.all(color: Colors.white.withValues(alpha: 0.60), width: 2.5),
          ),
          child: ClipOval(
            child: parentPhotoUrl != null
                ? Image.network(parentPhotoUrl, width: avatarBig, height: avatarBig, fit: BoxFit.cover,
                    errorBuilder: (c, e, s) => _avatarFallback(parentInitials, avatarBig))
                : _avatarFallback(parentInitials, avatarBig),
          ),
        ),
      ],
    );
    }); // LayoutBuilder
  }

  Widget _buildSkeleton() => Row(children: [
    Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      _skBox(h: 36, r: 10), const SizedBox(height: 14),
      _skBox(h: 44, r: 14), const SizedBox(height: 10),
      _skBox(h: 44, r: 14),
    ])),
    const SizedBox(width: 16),
    Container(width: 110, height: 110, decoration: BoxDecoration(
      shape: BoxShape.circle, color: Colors.white.withValues(alpha: 0.20),
    )),
  ]);

  Widget _skBox({required double h, required double r}) => Container(
    height: h, decoration: BoxDecoration(
      color: Colors.white.withValues(alpha: 0.20),
      borderRadius: BorderRadius.circular(r),
    ),
  );

  Widget _buildEmpty() => Center(child: Padding(
    padding: const EdgeInsets.symmetric(vertical: 20),
    child: Text(_t('Aucun enfant trouvé', 'لا يوجد أبناء', 'No children found'),
        style: _font(const TextStyle(color: _white, fontSize: 14))),
  ));

  Widget _infoChip(String label, String value,
      {double labelSz = 9, double valueSz = 11}) =>
      Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: _font(TextStyle(color: _sub, fontSize: labelSz, fontWeight: FontWeight.w600))),
          Text(value, style: _font(TextStyle(color: _text, fontSize: valueSz, fontWeight: FontWeight.w700))),
        ],
      );

  String _cycleLabel(String cycle) {
    switch (cycle.toLowerCase()) {
      case 'primaire': return _t('Primaire', 'ابتدائي', 'Primary');
      case 'college':  return _t('Collège',  'متوسط',   'Middle');
      case 'lycee':    return _t('Lycée',    'ثانوي',   'High');
      default:         return cycle;
    }
  }

  Widget _logoFallback() => Container(
    width: 28, height: 28,
    color: _primary.withValues(alpha: 0.12),
    child: const Icon(Icons.school_rounded, color: _primary, size: 15),
  );

  Widget _avatarFallback(String initials, [double size = 110]) => Container(
    width: size, height: size,
    color: Colors.white.withValues(alpha: 0.20),
    child: Center(child: Text(initials,
        style: _font(TextStyle(color: _white, fontSize: size * 0.33, fontWeight: FontWeight.w900)))),
  );

  Widget _divider() => Container(
    margin: const EdgeInsets.symmetric(horizontal: 10),
    width: 1, height: 22, color: const Color(0xFFDDE3ED),
  );

  // ── Carte accès rapide ────────────────────────────────────────
  Widget _buildQuickCard(_QuickCard c, int index) {
    final bgColor = _cardColors[index % _cardColors.length];
    return LayoutBuilder(builder: (context, constraints) {
      // Cercle = 72% de la largeur de la carte, entre 56 et 96px
      final circleSize = (constraints.maxWidth * 0.72).clamp(56.0, 96.0);
      final innerSize  = circleSize * 0.855;
      final iconSize   = circleSize * 0.36;
      final titleSize  = (circleSize * 0.138).clamp(10.0, 13.0);
      final subSize    = (circleSize * 0.104).clamp(8.0, 10.0);

      return Container(
        decoration: BoxDecoration(
          color: _white,
          borderRadius: const BorderRadius.only(topRight: Radius.circular(10)),
          boxShadow: [BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 26, offset: const Offset(0, 14),
          )],
        ),
        clipBehavior: Clip.hardEdge,
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Stack(
              clipBehavior: Clip.none,
              alignment: Alignment.center,
              children: [
                Container(
                  width: circleSize, height: circleSize,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle, color: _white,
                    border: Border.all(color: bgColor, width: 2),
                  ),
                  child: Center(child: Container(
                    width: innerSize, height: innerSize,
                    decoration: BoxDecoration(shape: BoxShape.circle, color: bgColor),
                    child: Icon(c.icon, size: iconSize, color: const Color(0xFF4C5656)),
                  )),
                ),
                if (c.badge > 0)
                  Positioned(
                    top: -2, right: -2,
                    child: Container(
                      width: 18, height: 18,
                      decoration: const BoxDecoration(color: _red, shape: BoxShape.circle),
                      child: Center(child: Text('${c.badge}',
                          style: _font(const TextStyle(
                            color: _white, fontSize: 8, fontWeight: FontWeight.w900,
                          )))),
                    ),
                  ),
              ],
            ),
            SizedBox(height: circleSize * 0.14),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              child: Text(c.title,
                  style: _font(TextStyle(
                    fontSize: titleSize, color: const Color(0xFF4C5656),
                    fontWeight: FontWeight.w700,
                  )),
                  textAlign: TextAlign.center, maxLines: 1,
                  overflow: TextOverflow.ellipsis),
            ),
            const SizedBox(height: 2),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              child: Text(c.subtitle,
                  style: _font(TextStyle(fontSize: subSize, color: const Color(0xFF8A9BAB))),
                  textAlign: TextAlign.center, maxLines: 1,
                  overflow: TextOverflow.ellipsis),
            ),
          ],
        ),
      );
    });
  }

  // ── Sélecteur enfant (bottom sheet) ──────────────────────────
  void _showChildSelector(BuildContext context) {
    final children = context.read<ParentProvider>().children;
    showModalBottomSheet(
      context: context,
      useRootNavigator: true,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (ctx) => Directionality(
        textDirection: _lang == 'ar' ? TextDirection.rtl : TextDirection.ltr,
        child: Container(
          decoration: const BoxDecoration(
            color: _white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
          ),
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 36),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                margin: const EdgeInsets.only(top: 12, bottom: 20),
                width: 40, height: 4,
                decoration: BoxDecoration(
                  color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2),
                ),
              ),
              Row(children: [
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(_t('Mes enfants', 'أبنائي', 'My children'),
                      style: _font(const TextStyle(
                        color: _text, fontSize: 18, fontWeight: FontWeight.w800,
                      ))),
                  Text(_t('Sélectionnez un élève', 'اختر طالباً', 'Select a student'),
                      style: _font(const TextStyle(color: _sub, fontSize: 12))),
                ])),
                GestureDetector(
                  onTap: () => Navigator.pop(ctx),
                  child: Container(
                    width: 34, height: 34,
                    decoration: BoxDecoration(color: _bg, borderRadius: BorderRadius.circular(10)),
                    child: const Icon(Icons.close_rounded, color: _sub, size: 18),
                  ),
                ),
              ]),
              const SizedBox(height: 16),
              ...children.asMap().entries.map((e) {
                final i = e.key; final c = e.value;
                final active = i == _selectedIndex;
                return GestureDetector(
                  onTap: () { setState(() => _selectedIndex = i); Navigator.pop(ctx); },
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      gradient: active ? const LinearGradient(
                        colors: [_grad1, _grad2],
                        begin: Alignment.topLeft, end: Alignment.bottomRight,
                      ) : null,
                      color: active ? null : const Color(0xFFF8FAFB),
                      borderRadius: BorderRadius.circular(16),
                      boxShadow: active ? [BoxShadow(
                        color: _grad1.withValues(alpha: 0.28),
                        blurRadius: 12, offset: const Offset(0, 5),
                      )] : null,
                    ),
                    child: Row(children: [
                      Container(
                        width: 46, height: 46,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: active
                              ? Colors.white.withValues(alpha: 0.25)
                              : _primary.withValues(alpha: 0.10),
                        ),
                        child: Center(child: Text(c.initials,
                            style: _font(TextStyle(
                              color: active ? _white : _primary,
                              fontSize: 16, fontWeight: FontWeight.w800,
                            )))),
                      ),
                      const SizedBox(width: 12),
                      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(c.fullName, style: _font(TextStyle(
                          color: active ? _white : _text,
                          fontSize: 14, fontWeight: FontWeight.w700,
                        ))),
                        const SizedBox(height: 2),
                        Text('${c.levelName}  •  ${c.className}',
                            style: _font(TextStyle(
                              color: active ? Colors.white.withValues(alpha: 0.75) : _sub,
                              fontSize: 11,
                            )),
                            overflow: TextOverflow.ellipsis),
                      ])),
                      Container(
                        width: 8, height: 8,
                        decoration: BoxDecoration(
                          color: c.isPresent ? _green : _red,
                          shape: BoxShape.circle,
                        ),
                      ),
                    ]),
                  ),
                );
              }),
            ],
          ),
        ),
      ),
    );
  }
}

String timeAgo(DateTime dt) {
  final d = DateTime.now().difference(dt);
  if (d.inDays > 0)    return 'Il y a ${d.inDays}j';
  if (d.inHours > 0)   return 'Il y a ${d.inHours}h';
  if (d.inMinutes > 0) return 'Il y a ${d.inMinutes}min';
  return "À l'instant";
}
