import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../../providers/language_provider.dart';
import '../../../providers/parent_provider.dart';
import '../../../services/api_service.dart';
import '../../../utils/responsive.dart';

// ── Palette ─────────────────────────────────────────────────────
const _bg      = Color(0xFFF2F4F8);
const _white   = Colors.white;
const _grad1   = Color.fromARGB(255, 1, 52, 59);
const _grad2   = Color.fromARGB(128, 28, 89, 97);
const _grad3   = Color(0xFFE0F7FA);
const _primary = Color(0xFF00ACC1);
const _text    = Color(0xFF1A2340);
const _sub     = Color(0xFF7A8BA0);
const _border  = Color(0xFFE5EBF0);

// ── Modèle ──────────────────────────────────────────────────────
class _Attachment {
  final int    id;
  final String name;
  final String url;
  final int    size;
  const _Attachment({required this.id, required this.name, required this.url, required this.size});

  factory _Attachment.fromJson(Map<String, dynamic> j) => _Attachment(
    id: j['id'] ?? 0, name: j['filename'] ?? '',
    url: j['file'] ?? '', size: j['size'] ?? 0,
  );

  String get sizeLabel {
    if (size >= 1024 * 1024) return '${(size / (1024 * 1024)).toStringAsFixed(1)} Mo';
    if (size >= 1024) return '${(size / 1024).toStringAsFixed(0)} Ko';
    return '$size o';
  }

  bool get isPdf => name.toLowerCase().endsWith('.pdf');
}

class _Notif {
  final int    id;
  final String category, title, senderName, body;
  final DateTime date;
  final List<_Attachment> attachments;
  bool isRead;

  _Notif({
    required this.id, required this.category, required this.title,
    required this.senderName, required this.body, required this.date,
    required this.isRead, required this.attachments,
  });

  factory _Notif.fromJson(Map<String, dynamic> j) => _Notif(
    id:         j['id'] ?? 0,
    category:   j['category'] ?? 'announcement',
    title:      j['title'] ?? '',
    senderName: j['sender_name'] ?? '',
    body:       j['message'] ?? j['body'] ?? '',
    date:       DateTime.tryParse(j['created_at'] ?? '') ?? DateTime.now(),
    isRead:     j['is_read'] ?? false,
    attachments: ((j['attachments'] as List?) ?? [])
        .map((e) => _Attachment.fromJson(e as Map<String, dynamic>))
        .toList(),
  );

  bool get hasAttachment => attachments.isNotEmpty;
  String get source => senderName.isNotEmpty ? 'Par : $senderName' : '';
}

// ── Screen ───────────────────────────────────────────────────────
class ParentAnnouncementsScreen extends StatefulWidget {
  const ParentAnnouncementsScreen({super.key});
  @override
  State<ParentAnnouncementsScreen> createState() => _ParentAnnouncementsScreenState();
}

class _ParentAnnouncementsScreenState extends State<ParentAnnouncementsScreen> {
  static const _storage = FlutterSecureStorage();

  List<_Notif> _notifs   = [];
  bool   _loading        = true;
  String? _error;
  bool   _showUnreadOnly = false;
  String _lang           = 'fr';
  final Map<int, Timer> _removeTimers = {};

  final _scrollCtrl = ScrollController();
  double _topGradientOpacity    = 0;
  double _bottomGradientOpacity = 1;

  TextStyle _font(TextStyle base) => _lang == 'ar'
      ? GoogleFonts.cairo(textStyle: base)
      : GoogleFonts.titilliumWeb(textStyle: base);

  String _t(String fr, String ar, String en) =>
      _lang == 'ar' ? ar : _lang == 'en' ? en : fr;

  int get _unreadCount => _notifs.where((n) => !n.isRead).length;
  List<_Notif> get _filtered =>
      _showUnreadOnly ? _notifs.where((n) => !n.isRead).toList() : _notifs;

  @override
  void initState() {
    super.initState();
    _scrollCtrl.addListener(_onScroll);
    _load();
  }

  @override
  void dispose() {
    for (final t in _removeTimers.values) { t.cancel(); }
    _scrollCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final token = await _storage.read(key: 'access');
      if (token == null) throw Exception('Non connecté');
      final data = await ApiService.getEventNotifications(token);
      final results = ((data['results'] as List?) ?? [])
          .map((e) => _Notif.fromJson(e as Map<String, dynamic>))
          .toList();
      if (mounted) {
        // On n'affiche que les non-lues ; les déjà-lues restent cachées
        for (final t in _removeTimers.values) { t.cancel(); }
        _removeTimers.clear();
        setState(() {
          _notifs = results.where((n) => !n.isRead).toList();
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) setState(() { _error = e.toString(); _loading = false; });
    }
  }

  void _onScroll() {
    final pos = _scrollCtrl.position;
    final topOpacity    = (pos.pixels / 50).clamp(0.0, 1.0);
    final bottomDist    = pos.maxScrollExtent - pos.pixels;
    final bottomOpacity = pos.maxScrollExtent <= 0
        ? 0.0 : (bottomDist / 50).clamp(0.0, 1.0);
    if (topOpacity != _topGradientOpacity || bottomOpacity != _bottomGradientOpacity) {
      setState(() {
        _topGradientOpacity    = topOpacity;
        _bottomGradientOpacity = bottomOpacity;
      });
    }
  }

  Future<void> _markAllRead() async {
    final unread = _notifs.where((n) => !n.isRead).toList();
    if (unread.isEmpty) return;
    setState(() { for (final n in unread) { n.isRead = true; } });
    context.read<ParentProvider>().clearUnread();
    for (final n in unread) { _scheduleRemoval(n.id); }
    final token = await _storage.read(key: 'access');
    if (token == null) return;
    for (final n in unread) {
      ApiService.markEventNotificationRead(token, n.id).ignore();
    }
  }

  Future<void> _markOneRead(_Notif notif) async {
    if (notif.isRead) return;
    setState(() => notif.isRead = true);
    context.read<ParentProvider>().decrementUnread();
    _scheduleRemoval(notif.id);
    final token = await _storage.read(key: 'access');
    if (token != null) {
      ApiService.markEventNotificationRead(token, notif.id).ignore();
    }
  }

  void _scheduleRemoval(int id) {
    _removeTimers[id]?.cancel();
    _removeTimers[id] = Timer(const Duration(minutes: 1), () {
      if (mounted) setState(() => _notifs.removeWhere((n) => n.id == id));
      _removeTimers.remove(id);
    });
  }

  @override
  Widget build(BuildContext context) {
    _lang = context.watch<LanguageProvider>().lang;
    final isRtl = _lang == 'ar';
    return Directionality(
      textDirection: isRtl ? TextDirection.rtl : TextDirection.ltr,
      child: Scaffold(
        backgroundColor: _bg,
        body: Column(children: [
          _buildHeader(context),
          if (!_loading && _error == null) _buildFilters(),
          Expanded(child: ResponsiveCenter(child: _buildBody(context))),
        ]),
      ),
    );
  }

  // ── Header ───────────────────────────────────────────────────
  Widget _buildHeader(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft, end: Alignment.bottomRight,
          colors: [_grad1, _grad2, _grad3], stops: [0.0, 0.5, 1.0],
        ),
        borderRadius: BorderRadiusDirectional.only(
          bottomStart: Radius.circular(5), bottomEnd: Radius.circular(40),
        ),
      ),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
          child: Row(children: [
            GestureDetector(
              onTap: () => Navigator.of(context).maybePop(),
              child: Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.20),
                  borderRadius: BorderRadius.circular(4),
                ),
                child: const Icon(Icons.arrow_back_ios_new_rounded, color: _white, size: 16),
              ),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Text(_t('Notifications', 'الإشعارات', 'Notifications'),
                  style: _font(const TextStyle(color: _white, fontSize: 18, fontWeight: FontWeight.w800))),
            ),
            if (_unreadCount > 0) ...[
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.20),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text('$_unreadCount', style: _font(const TextStyle(
                  color: _white, fontSize: 12, fontWeight: FontWeight.w700,
                ))),
              ),
              const SizedBox(width: 8),
              GestureDetector(
                onTap: _markAllRead,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.20),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(_t('Tout lire', 'تحديد الكل', 'Mark all'),
                      style: _font(const TextStyle(color: _white, fontSize: 11, fontWeight: FontWeight.w600))),
                ),
              ),
            ],
          ]),
        ),
      ),
    );
  }

  // ── Filtres ───────────────────────────────────────────────────
  Widget _buildFilters() {
    return Container(
      color: _white,
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
      child: Row(children: [
        _FilterChip(
          label: _t('Toutes', 'الكل', 'All'), count: _notifs.length,
          active: !_showUnreadOnly, font: _font,
          onTap: () => setState(() => _showUnreadOnly = false),
        ),
        const SizedBox(width: 10),
        _FilterChip(
          label: _t('Non lues', 'غير مقروء', 'Unread'), count: _unreadCount,
          active: _showUnreadOnly, font: _font, isRed: true,
          onTap: () => setState(() => _showUnreadOnly = true),
        ),
        const Spacer(),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          decoration: BoxDecoration(
            color: _bg, borderRadius: BorderRadius.circular(8),
            border: Border.all(color: _border),
          ),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            const Icon(Icons.tune_rounded, size: 15, color: _sub),
            const SizedBox(width: 4),
            Text(_t('Filtrer', 'فلتر', 'Filter'),
                style: _font(const TextStyle(color: _sub, fontSize: 12))),
          ]),
        ),
      ]),
    );
  }

  // ── Corps principal ───────────────────────────────────────────
  Widget _buildBody(BuildContext context) {
    if (_loading) return _buildShimmer();
    if (_error != null) return _buildError();
    final list = _filtered;
    if (list.isEmpty) return _buildEmpty();

    return RefreshIndicator(
      color: _primary,
      onRefresh: _load,
      child: Stack(children: [
        ListView.separated(
          controller: _scrollCtrl,
          padding: const EdgeInsets.fromLTRB(14, 14, 14, 100),
          itemCount: list.length,
          separatorBuilder: (_, _) => const SizedBox(height: 10),
          itemBuilder: (ctx, i) => _NotifCard(
            notif: list[i], font: _font, t: _t,
            onTap: () => _openDetail(ctx, list[i]),
            onMarkRead: () => _markOneRead(list[i]),
          ),
        ),
        IgnorePointer(
          child: AnimatedOpacity(
            opacity: _topGradientOpacity,
            duration: const Duration(milliseconds: 200),
            child: Container(
              height: 60,
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter, end: Alignment.bottomCenter,
                  colors: [_bg, _bg.withValues(alpha: 0)],
                ),
              ),
            ),
          ),
        ),
        Positioned(
          bottom: 0, left: 0, right: 0,
          child: IgnorePointer(
            child: AnimatedOpacity(
              opacity: _bottomGradientOpacity,
              duration: const Duration(milliseconds: 200),
              child: Container(
                height: 110,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.bottomCenter, end: Alignment.topCenter,
                    colors: [_bg, _bg.withValues(alpha: 0)],
                  ),
                ),
              ),
            ),
          ),
        ),
      ]),
    );
  }

  Widget _buildShimmer() => ListView.builder(
    padding: const EdgeInsets.all(14),
    itemCount: 5,
    itemBuilder: (_, _) => Container(
      margin: const EdgeInsets.only(bottom: 10), height: 110,
      decoration: BoxDecoration(color: _white, borderRadius: BorderRadius.circular(14)),
    ),
  );

  Widget _buildError() => Center(
    child: Padding(
      padding: const EdgeInsets.all(32),
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        const Icon(Icons.wifi_off_rounded, color: _sub, size: 40),
        const SizedBox(height: 12),
        Text(_error ?? '', style: _font(const TextStyle(color: _sub, fontSize: 13)), textAlign: TextAlign.center),
        const SizedBox(height: 16),
        GestureDetector(
          onTap: _load,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
            decoration: BoxDecoration(color: _primary, borderRadius: BorderRadius.circular(10)),
            child: Text(_t('Réessayer', 'إعادة المحاولة', 'Retry'),
                style: _font(const TextStyle(color: _white, fontSize: 13, fontWeight: FontWeight.w700))),
          ),
        ),
      ]),
    ),
  );

  Widget _buildEmpty() => Center(
    child: Column(mainAxisSize: MainAxisSize.min, children: [
      Container(
        width: 64, height: 64,
        decoration: BoxDecoration(color: _primary.withValues(alpha: 0.08), shape: BoxShape.circle),
        child: const Icon(Icons.notifications_none_rounded, color: _primary, size: 30),
      ),
      const SizedBox(height: 12),
      Text(_t('Aucune notification', 'لا توجد إشعارات', 'No notifications'),
          style: _font(const TextStyle(color: _text, fontSize: 15, fontWeight: FontWeight.w700))),
    ]),
  );

  void _openDetail(BuildContext context, _Notif n) {
    _markOneRead(n);
    Navigator.push(context, MaterialPageRoute(
        builder: (_) => _NotifDetailScreen(notif: n, font: _font, t: _t)));
  }
}

// ── Carte notification ────────────────────────────────────────────
class _NotifCard extends StatelessWidget {
  final _Notif notif;
  final TextStyle Function(TextStyle) font;
  final String Function(String, String, String) t;
  final VoidCallback onTap;
  final VoidCallback onMarkRead;
  const _NotifCard({required this.notif, required this.font, required this.t,
      required this.onTap, required this.onMarkRead});

  IconData get _icon {
    switch (notif.category) {
      case 'grade':    return Icons.bar_chart_rounded;
      case 'absence':  return Icons.person_remove_outlined;
      case 'incident': return Icons.warning_amber_outlined;
      default:         return Icons.campaign_outlined;
    }
  }

  Color get _color {
    switch (notif.category) {
      case 'grade':    return const Color(0xFF43A047);
      case 'absence':  return const Color(0xFFFB8C00);
      case 'incident': return const Color(0xFFE53935);
      default:         return _primary;
    }
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        decoration: BoxDecoration(
          color: _white,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: notif.isRead ? _border : _primary.withValues(alpha: 0.25)),
          boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.04), blurRadius: 8, offset: const Offset(0, 2))],
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Padding(
            padding: const EdgeInsets.all(14),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              if (!notif.isRead)
                Padding(
                  padding: const EdgeInsets.only(top: 10, right: 8),
                  child: Container(width: 7, height: 7,
                      decoration: const BoxDecoration(color: _primary, shape: BoxShape.circle)),
                )
              else
                const SizedBox(width: 15),
              Container(
                width: 42, height: 42,
                decoration: BoxDecoration(color: _color.withValues(alpha: 0.10), borderRadius: BorderRadius.circular(12)),
                child: Icon(_icon, color: _color, size: 20),
              ),
              const SizedBox(width: 12),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Expanded(child: Text(notif.title, style: font(TextStyle(
                    color: _text, fontSize: 13,
                    fontWeight: notif.isRead ? FontWeight.w600 : FontWeight.w800,
                  )))),
                  Text(_timeAgo(notif.date), style: font(const TextStyle(color: _sub, fontSize: 11))),
                ]),
                const SizedBox(height: 2),
                if (notif.source.isNotEmpty)
                  Text(notif.source, style: font(const TextStyle(color: _sub, fontSize: 11))),
                const SizedBox(height: 5),
                Text(notif.body,
                    style: font(const TextStyle(color: _text, fontSize: 12, height: 1.4)),
                    maxLines: 2, overflow: TextOverflow.ellipsis),
              ])),
            ]),
          ),
          if (notif.hasAttachment)
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 0, 14, 10),
              child: _AttachmentChip(att: notif.attachments.first, font: font),
            ),
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 0, 14, 14),
            child: GestureDetector(
              onTap: onTap,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                decoration: BoxDecoration(
                  color: _primary.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Row(mainAxisSize: MainAxisSize.min, children: [
                  Text(t('Voir détails', 'عرض التفاصيل', 'View details'),
                      style: font(const TextStyle(color: _primary, fontSize: 11, fontWeight: FontWeight.w600))),
                  const SizedBox(width: 4),
                  const Icon(Icons.chevron_right_rounded, color: _primary, size: 14),
                ]),
              ),
            ),
          ),
        ]),
      ),
    );
  }

  String _timeAgo(DateTime dt) {
    final d = DateTime.now().difference(dt);
    if (d.inDays >= 2) return 'Il y a ${d.inDays}j';
    if (d.inDays == 1) return 'Hier';
    if (d.inHours >= 1) return 'Il y a ${d.inHours}h';
    return 'Il y a ${d.inMinutes}min';
  }
}

class _AttachmentChip extends StatelessWidget {
  final _Attachment att;
  final TextStyle Function(TextStyle) font;
  const _AttachmentChip({required this.att, required this.font});

  @override
  Widget build(BuildContext context) {
    final isPdf  = att.isPdf;
    final fgColor = isPdf ? const Color(0xFFE53935) : const Color(0xFF43A047);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(color: _bg, borderRadius: BorderRadius.circular(10), border: Border.all(color: _border)),
      child: Row(children: [
        Container(
          width: 30, height: 30,
          decoration: BoxDecoration(color: fgColor.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(7)),
          child: Icon(isPdf ? Icons.picture_as_pdf_outlined : Icons.image_outlined, color: fgColor, size: 15),
        ),
        const SizedBox(width: 8),
        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(att.name, style: font(const TextStyle(color: _text, fontSize: 11, fontWeight: FontWeight.w600)),
              overflow: TextOverflow.ellipsis),
          Text(att.sizeLabel, style: font(const TextStyle(color: _sub, fontSize: 10))),
        ])),
        const Icon(Icons.download_outlined, color: _primary, size: 17),
      ]),
    );
  }
}

// ── Écran détail notification ─────────────────────────────────────
class _NotifDetailScreen extends StatelessWidget {
  final _Notif notif;
  final TextStyle Function(TextStyle) font;
  final String Function(String, String, String) t;
  const _NotifDetailScreen({required this.notif, required this.font, required this.t});

  IconData get _icon {
    switch (notif.category) {
      case 'grade':    return Icons.bar_chart_rounded;
      case 'absence':  return Icons.person_remove_outlined;
      case 'incident': return Icons.warning_amber_outlined;
      default:         return Icons.campaign_outlined;
    }
  }

  Color get _color {
    switch (notif.category) {
      case 'grade':    return const Color(0xFF43A047);
      case 'absence':  return const Color(0xFFFB8C00);
      case 'incident': return const Color(0xFFE53935);
      default:         return _primary;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _bg,
      body: Column(children: [
        Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft, end: Alignment.bottomRight,
              colors: [_grad1, _grad2, _grad3], stops: [0.0, 0.5, 1.0],
            ),
            borderRadius: BorderRadiusDirectional.only(
              bottomStart: Radius.circular(5), bottomEnd: Radius.circular(40),
            ),
          ),
          child: SafeArea(
            bottom: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
              child: Row(children: [
                GestureDetector(
                  onTap: () => Navigator.pop(context),
                  child: Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.20),
                      borderRadius: BorderRadius.circular(4),
                    ),
                    child: const Icon(Icons.arrow_back_ios_new_rounded, color: _white, size: 16),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(child: Text(t('Détails', 'التفاصيل', 'Details'),
                    style: font(const TextStyle(color: _white, fontSize: 18, fontWeight: FontWeight.w800)))),
              ]),
            ),
          ),
        ),
        Expanded(
          child: ResponsiveCenter(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: _white, borderRadius: BorderRadius.circular(14),
                  boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.04), blurRadius: 8, offset: const Offset(0, 2))],
                ),
                child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Container(
                    width: 44, height: 44,
                    decoration: BoxDecoration(color: _color.withValues(alpha: 0.10), borderRadius: BorderRadius.circular(12)),
                    child: Icon(_icon, color: _color, size: 22),
                  ),
                  const SizedBox(width: 12),
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Expanded(child: Text(notif.title, style: font(const TextStyle(
                          color: _text, fontSize: 14, fontWeight: FontWeight.w800)))),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: notif.isRead ? _bg : _primary.withValues(alpha: 0.10),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(notif.isRead ? t('Lu', 'مقروء', 'Read') : t('Non lu', 'غير مقروء', 'Unread'),
                            style: font(TextStyle(
                              color: notif.isRead ? _sub : _primary,
                              fontSize: 10, fontWeight: FontWeight.w600,
                            ))),
                      ),
                    ]),
                    const SizedBox(height: 4),
                    if (notif.source.isNotEmpty)
                      Text(notif.source, style: font(const TextStyle(color: _sub, fontSize: 12))),
                  ])),
                ]),
              ),
              const SizedBox(height: 14),
              Container(
                width: double.infinity, padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: _white, borderRadius: BorderRadius.circular(14),
                  boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.04), blurRadius: 8, offset: const Offset(0, 2))],
                ),
                child: Text(notif.body, style: font(const TextStyle(color: _text, fontSize: 13, height: 1.7))),
              ),
              if (notif.hasAttachment) ...[
                const SizedBox(height: 14),
                Text(t('Pièces jointes (${notif.attachments.length})',
                    'المرفقات (${notif.attachments.length})',
                    'Attachments (${notif.attachments.length})'),
                    style: font(const TextStyle(color: _text, fontSize: 13, fontWeight: FontWeight.w700))),
                const SizedBox(height: 8),
                ...notif.attachments.map((a) => Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: _AttachmentChip(att: a, font: font),
                )),
              ],
            ]),
          ),
          ),
        ),
      ]),
    );
  }
}

// ── Filter chip ───────────────────────────────────────────────────
class _FilterChip extends StatelessWidget {
  final String label;
  final int count;
  final bool active, isRed;
  final VoidCallback onTap;
  final TextStyle Function(TextStyle) font;
  const _FilterChip({required this.label, required this.count, required this.active,
      required this.onTap, required this.font, this.isRed = false});

  @override
  Widget build(BuildContext context) {
    final accent = isRed ? const Color(0xFFE53935) : _primary;
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
        decoration: BoxDecoration(
          color: active ? accent.withValues(alpha: 0.10) : _bg,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: active ? accent.withValues(alpha: 0.35) : _border),
        ),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Text(label, style: font(TextStyle(
            color: active ? accent : _sub, fontSize: 12,
            fontWeight: active ? FontWeight.w700 : FontWeight.w500,
          ))),
          if (count > 0) ...[
            const SizedBox(width: 6),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
              decoration: BoxDecoration(
                color: active ? accent : _sub.withValues(alpha: 0.25),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text('$count', style: font(const TextStyle(
                  color: _white, fontSize: 10, fontWeight: FontWeight.w700))),
            ),
          ],
        ]),
      ),
    );
  }
}
