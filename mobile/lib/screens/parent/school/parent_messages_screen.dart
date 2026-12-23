import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:http/http.dart' as http;
import 'package:open_file/open_file.dart';
import 'package:path_provider/path_provider.dart';
import 'package:provider/provider.dart';
import '../../../providers/language_provider.dart';
import '../../../providers/parent_provider.dart';
import '../../../services/api_service.dart';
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
const _border  = Color(0xFFE5EBF0);
const _red     = Color(0xFFE53935);

// ── Modèles ────────────────────────────────────────────────────
class _MsgAttachment {
  final int    id;
  final String filename;
  final String url;
  final int    size;

  const _MsgAttachment({
    required this.id, required this.filename,
    required this.url, required this.size,
  });

  factory _MsgAttachment.fromJson(Map<String, dynamic> j) => _MsgAttachment(
    id:       j['id']       ?? 0,
    filename: j['filename'] ?? j['name'] ?? '',
    url:      j['file']     ?? j['url']  ?? '',
    size:     int.tryParse(j['size']?.toString() ?? '') ?? 0,
  );

  String get sizeLabel {
    if (size >= 1024 * 1024) return '${(size / (1024 * 1024)).toStringAsFixed(1)} Mo';
    if (size >= 1024)        return '${(size / 1024).toStringAsFixed(0)} Ko';
    return '$size o';
  }

  bool get isPdf   => filename.toLowerCase().endsWith('.pdf');
  bool get isImage => filename.toLowerCase().endsWith('.jpg') ||
                      filename.toLowerCase().endsWith('.jpeg') ||
                      filename.toLowerCase().endsWith('.png') ||
                      filename.toLowerCase().endsWith('.gif');

  String get mimeType {
    if (isPdf) { return 'application/pdf'; }
    if (filename.toLowerCase().endsWith('.jpg') ||
        filename.toLowerCase().endsWith('.jpeg')) { return 'image/jpeg'; }
    if (filename.toLowerCase().endsWith('.png'))  { return 'image/png'; }
    if (filename.toLowerCase().endsWith('.doc'))  { return 'application/msword'; }
    if (filename.toLowerCase().endsWith('.docx')) {
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    }
    return 'application/octet-stream';
  }
}

class _Message {
  final int    id;
  final String senderName;
  final String? senderPhoto;
  final String subject;
  final String body;
  final DateTime date;
  bool   isRead;
  final bool   isUrgent;
  final List<_MsgAttachment> attachments;

  _Message({
    required this.id, required this.senderName, this.senderPhoto,
    required this.subject, required this.body, required this.date,
    required this.isRead, required this.isUrgent, required this.attachments,
  });

  factory _Message.fromJson(Map<String, dynamic> j) {
    final rawSender = j['sender'];
    final sender = rawSender is Map<String, dynamic> ? rawSender : <String, dynamic>{};
    return _Message(
      id:          j['id'] ?? 0,
      senderName:  sender['full_name'] as String? ?? j['sender_name'] as String? ?? 'Inconnu',
      senderPhoto: sender['profile_photo'] as String?,
      subject:     j['subject'] as String? ?? '',
      body:        j['body'] as String? ?? j['content'] as String? ?? '',
      date:        DateTime.tryParse(j['sent_at'] as String? ?? j['created_at'] as String? ?? '') ?? DateTime.now(),
      isRead:      j['is_read'] as bool? ?? false,
      isUrgent:    (j['message_type'] as String? ?? '') == 'urgent',
      attachments: ((j['attachments'] as List?) ?? [])
          .whereType<Map<String, dynamic>>()
          .map(_MsgAttachment.fromJson)
          .toList(),
    );
  }

  bool get hasAttachments => attachments.isNotEmpty;
  String get senderInitials {
    final p = senderName.trim().split(' ');
    if (p.length >= 2) return '${p[0][0]}${p[1][0]}'.toUpperCase();
    return senderName.isNotEmpty ? senderName[0].toUpperCase() : '?';
  }
}

// ── Screen principal ────────────────────────────────────────────
class ParentMessagesScreen extends StatefulWidget {
  const ParentMessagesScreen({super.key});
  @override
  State<ParentMessagesScreen> createState() => _ParentMessagesScreenState();
}

class _ParentMessagesScreenState extends State<ParentMessagesScreen>
    with SingleTickerProviderStateMixin {
  late final TabController _tabs;
  String _lang = 'fr';

  @override
  void initState() {
    super.initState();
    _tabs = TabController(length: 2, vsync: this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) context.read<ParentProvider>().markMessagesSeen();
    });
  }
  @override
  void dispose()   { _tabs.dispose(); super.dispose(); }

  TextStyle _font(TextStyle b) => _lang == 'ar'
      ? GoogleFonts.cairo(textStyle: b)
      : GoogleFonts.titilliumWeb(textStyle: b);

  String _t(String fr, String ar, String en) =>
      _lang == 'ar' ? ar : _lang == 'en' ? en : fr;

  @override
  Widget build(BuildContext context) {
    _lang = context.watch<LanguageProvider>().lang;
    return Directionality(
      textDirection: _lang == 'ar' ? TextDirection.rtl : TextDirection.ltr,
      child: Scaffold(
        backgroundColor: _bg,
        body: Column(children: [
          _buildHeader(context),
          _buildTabBar(),
          Expanded(
            child: ResponsiveCenter(
              child: TabBarView(
                controller: _tabs,
                children: [
                  _MessageList(senderRole: 'teacher',   font: _font, t: _t, lang: _lang),
                  _MessageList(senderRole: 'secretary', font: _font, t: _t, lang: _lang),
                ],
              ),
            ),
          ),
        ]),
      ),
    );
  }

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
            Expanded(child: Text(_t('Messages', 'الرسائل', 'Messages'),
                style: _font(const TextStyle(color: _white, fontSize: 18, fontWeight: FontWeight.w800)))),
          ]),
        ),
      ),
    );
  }

  Widget _buildTabBar() {
    return Container(
      color: _white,
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
      child: TabBar(
        controller: _tabs,
        indicatorColor: _primary,
        indicatorWeight: 3,
        labelColor: _primary,
        unselectedLabelColor: _sub,
        labelStyle: _font(const TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
        unselectedLabelStyle: _font(const TextStyle(fontSize: 13)),
        tabs: [
          Tab(text: _t('Professeurs', 'الأساتذة', 'Teachers')),
          Tab(text: _t('Direction', 'الإدارة', 'Management')),
        ],
      ),
    );
  }
}

// ── Liste ───────────────────────────────────────────────────────
class _MessageList extends StatefulWidget {
  final String senderRole;
  final TextStyle Function(TextStyle) font;
  final String Function(String, String, String) t;
  final String lang;
  const _MessageList({required this.senderRole, required this.font, required this.t, required this.lang});
  @override
  State<_MessageList> createState() => _MessageListState();
}

class _MessageListState extends State<_MessageList> with AutomaticKeepAliveClientMixin {
  static const _storage = FlutterSecureStorage();
  List<_Message> _messages = [];
  bool   _loading = true;
  String? _error;

  @override
  bool get wantKeepAlive => true;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final token = await _storage.read(key: 'access');
      if (token == null) throw Exception('Non connecté');
      final data    = await ApiService.getMessagingInbox(token, senderRole: widget.senderRole);
      final results = data
          .whereType<Map<String, dynamic>>()
          .map(_Message.fromJson)
          .toList();
      if (mounted) setState(() { _messages = results; _loading = false; });
    } catch (e) {
      if (mounted) setState(() { _error = e.toString(); _loading = false; });
    }
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    if (_loading)     return _buildShimmer();
    if (_error != null) return _buildError();
    if (_messages.isEmpty) return _buildEmpty();

    return RefreshIndicator(
      color: _primary,
      onRefresh: _load,
      child: ListView.separated(
        padding: const EdgeInsets.fromLTRB(14, 14, 14, 100),
        itemCount: _messages.length,
        separatorBuilder: (_, _) => const SizedBox(height: 10),
        itemBuilder: (ctx, i) => _MsgCard(
          msg: _messages[i], senderRole: widget.senderRole,
          font: widget.font, t: widget.t,
          onTap: () => _openMessage(ctx, _messages[i]),
        ),
      ),
    );
  }

  void _openMessage(BuildContext context, _Message msg) {
    if (!msg.isRead) {
      setState(() => msg.isRead = true);
      _markRead(msg.id);
    }
    Navigator.push(context, MaterialPageRoute(
      builder: (_) => _MessageDetailScreen(msg: msg, senderRole: widget.senderRole, font: widget.font, t: widget.t),
    ));
  }

  Future<void> _markRead(int id) async {
    try {
      final token = await _storage.read(key: 'access');
      if (token != null) await ApiService.getMessageDetail(token, id);
    } catch (_) {}
  }

  Widget _buildShimmer() => ListView.builder(
    padding: const EdgeInsets.all(14),
    itemCount: 5,
    itemBuilder: (_, _) => Container(
      margin: const EdgeInsets.only(bottom: 10), height: 90,
      decoration: BoxDecoration(color: _white, borderRadius: BorderRadius.circular(14)),
    ),
  );

  Widget _buildError() => Center(
    child: Padding(
      padding: const EdgeInsets.all(32),
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        const Icon(Icons.wifi_off_rounded, color: _sub, size: 40),
        const SizedBox(height: 12),
        Text(_error ?? '', style: widget.font(const TextStyle(color: _sub, fontSize: 13)), textAlign: TextAlign.center),
        const SizedBox(height: 16),
        GestureDetector(
          onTap: _load,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
            decoration: BoxDecoration(color: _primary, borderRadius: BorderRadius.circular(10)),
            child: Text(widget.t('Réessayer', 'إعادة المحاولة', 'Retry'),
                style: widget.font(const TextStyle(color: _white, fontSize: 13, fontWeight: FontWeight.w700))),
          ),
        ),
      ]),
    ),
  );

  Widget _buildEmpty() => Center(
    child: Column(mainAxisSize: MainAxisSize.min, children: [
      Container(width: 64, height: 64,
          decoration: BoxDecoration(color: _primary.withValues(alpha: 0.08), shape: BoxShape.circle),
          child: const Icon(Icons.chat_bubble_outline_rounded, color: _primary, size: 30)),
      const SizedBox(height: 12),
      Text(widget.t('Aucun message', 'لا توجد رسائل', 'No messages'),
          style: widget.font(const TextStyle(color: _text, fontSize: 15, fontWeight: FontWeight.w700))),
      const SizedBox(height: 4),
      Text(widget.t('Pas encore de messages', 'لا رسائل بعد', 'No messages yet'),
          style: widget.font(const TextStyle(color: _sub, fontSize: 12))),
    ]),
  );
}

// ── Carte message (liste) ───────────────────────────────────────
class _MsgCard extends StatelessWidget {
  final _Message msg;
  final String   senderRole;
  final TextStyle Function(TextStyle) font;
  final String Function(String, String, String) t;
  final VoidCallback onTap;
  const _MsgCard({required this.msg, required this.senderRole, required this.font, required this.t, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        decoration: BoxDecoration(
          color: _white,
          borderRadius: BorderRadius.circular(14),
          border: msg.isUrgent
              ? null
              : Border.all(color: msg.isRead ? _border : _primary.withValues(alpha: 0.30)),
          boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.04), blurRadius: 8, offset: const Offset(0, 2))],
        ),
        clipBehavior: Clip.hardEdge,
        child: IntrinsicHeight(
          child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          // Barre rouge urgente (utilise toute la hauteur de la carte)
          if (msg.isUrgent) Container(width: 4, color: _red),
          Expanded(child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              // Indicateur non-lu
              if (!msg.isRead)
                Padding(padding: const EdgeInsets.only(top: 18, right: 6),
                    child: Container(width: 7, height: 7,
                        decoration: const BoxDecoration(color: _primary, shape: BoxShape.circle)))
              else
                const SizedBox(width: 13),

              // Avatar
              Container(
                width: 44, height: 44,
                decoration: BoxDecoration(
                  color: senderRole == 'teacher'
                      ? _primary.withValues(alpha: 0.10)
                      : const Color(0xFF1A2340).withValues(alpha: 0.08),
                  shape: BoxShape.circle,
                ),
                child: senderRole == 'teacher' && msg.senderPhoto != null
                    ? ClipOval(child: Image.network(msg.senderPhoto!, fit: BoxFit.cover,
                        errorBuilder: (_, _, _) => Center(child: Text(msg.senderInitials,
                            style: font(const TextStyle(color: _primary, fontSize: 15, fontWeight: FontWeight.w800))))))
                    : Center(child: senderRole == 'teacher'
                        ? Text(msg.senderInitials,
                            style: font(const TextStyle(color: _primary, fontSize: 15, fontWeight: FontWeight.w800)))
                        : const Icon(Icons.apartment_rounded,
                            color: Color(0xFF1A2340), size: 22)),
              ),
              const SizedBox(width: 12),

              // Contenu
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Expanded(child: Text(
                    senderRole == 'teacher'
                        ? msg.senderName
                        : t('Direction', 'الإدارة', 'Direction'),
                    style: font(TextStyle(
                      color: _text, fontSize: 13,
                      fontWeight: msg.isRead ? FontWeight.w600 : FontWeight.w800,
                    )),
                  )),
                  Text(_timeAgo(msg.date), style: font(const TextStyle(color: _sub, fontSize: 11))),
                ]),
                const SizedBox(height: 4),
                Text(msg.subject, style: font(TextStyle(
                    color: msg.isUrgent ? _red : _sub,
                    fontSize: 11,
                    fontWeight: msg.isUrgent ? FontWeight.w700 : FontWeight.w500)),
                    overflow: TextOverflow.ellipsis),
                const SizedBox(height: 4),
                Text(msg.body, style: font(const TextStyle(color: _text, fontSize: 12, height: 1.4)),
                    maxLines: 2, overflow: TextOverflow.ellipsis),
                if (msg.hasAttachments) ...[
                  const SizedBox(height: 6),
                  Row(children: [
                    const Icon(Icons.attach_file_rounded, size: 13, color: _sub),
                    const SizedBox(width: 3),
                    Text('${msg.attachments.length} ${t('pièce(s)', 'مرفق', 'file(s)')}',
                        style: font(const TextStyle(color: _sub, fontSize: 11))),
                  ]),
                ],
              ])),
            ]),
          )),
          ]),
        ),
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

// ── Écran détail ────────────────────────────────────────────────
class _MessageDetailScreen extends StatelessWidget {
  final _Message msg;
  final String   senderRole;
  final TextStyle Function(TextStyle) font;
  final String Function(String, String, String) t;
  const _MessageDetailScreen({
    required this.msg,
    required this.senderRole,
    required this.font,
    required this.t,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF5F7FA),
      body: Column(children: [
        // ── Barre de navigation ──────────────────────────────────
        Container(
          color: _white,
          child: SafeArea(
            bottom: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(8, 8, 16, 8),
              child: Row(children: [
                IconButton(
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(Icons.arrow_back_rounded, color: _text, size: 22),
                ),
                Expanded(child: Text(
                  t('Messages', 'الرسائل', 'Messages'),
                  style: font(const TextStyle(
                      color: _text, fontSize: 17, fontWeight: FontWeight.w800)),
                )),
              ]),
            ),
          ),
        ),
        const Divider(height: 1, thickness: 1, color: Color(0xFFE8EDF2)),

        // ── Contenu ──────────────────────────────────────────────
        Expanded(
          child: ResponsiveCenter(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [

                // ── Carte principale ────────────────────────────
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: _white,
                    borderRadius: BorderRadius.circular(16),
                    boxShadow: [BoxShadow(
                      color: Colors.black.withValues(alpha: 0.06),
                      blurRadius: 12, offset: const Offset(0, 3),
                    )],
                  ),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [

                    // ── Ligne : avatar + nom + date ─────────────
                    Row(crossAxisAlignment: CrossAxisAlignment.center, children: [
                      Container(
                        width: 44, height: 44,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: senderRole == 'teacher'
                              ? _primary.withValues(alpha: 0.12)
                              : const Color(0xFF1A2340).withValues(alpha: 0.08),
                          border: Border.all(
                              color: senderRole == 'teacher'
                                  ? _primary.withValues(alpha: 0.20)
                                  : const Color(0xFF1A2340).withValues(alpha: 0.15),
                              width: 1.5),
                        ),
                        child: senderRole == 'teacher' && msg.senderPhoto != null
                            ? ClipOval(child: Image.network(msg.senderPhoto!,
                                fit: BoxFit.cover,
                                errorBuilder: (_, _, _) => Center(child: Text(
                                    _directionInitials(senderRole, msg.senderName),
                                    style: font(const TextStyle(
                                        color: _primary, fontSize: 14,
                                        fontWeight: FontWeight.w800))))))
                            : Center(child: senderRole == 'teacher'
                                ? Text(_directionInitials(senderRole, msg.senderName),
                                    style: font(const TextStyle(
                                        color: _primary, fontSize: 14,
                                        fontWeight: FontWeight.w800)))
                                : const Icon(Icons.apartment_rounded,
                                    color: Color(0xFF1A2340), size: 22)),
                      ),
                      const SizedBox(width: 12),
                      Expanded(child: Text(
                        _displayName(senderRole, msg.senderName, t),
                        style: font(const TextStyle(
                            color: _text, fontSize: 16, fontWeight: FontWeight.w800)),
                      )),
                      Text(_formatDate(msg.date),
                          style: font(const TextStyle(
                              color: _sub, fontSize: 11))),
                    ]),

                    const SizedBox(height: 20),

                    // ── Sujet en grand ───────────────────────────
                    Text(msg.subject.toUpperCase(), style: font(const TextStyle(
                        color: _text, fontSize: 18, fontWeight: FontWeight.w900,
                        letterSpacing: 0.5))),

                    const SizedBox(height: 20),
                    const Divider(color: Color(0xFFEDF2F7), thickness: 1),
                    const SizedBox(height: 16),

                    // ── Corps du message ─────────────────────────
                    Text(msg.body, style: font(const TextStyle(
                        color: _text, fontSize: 14, height: 1.8,
                        fontWeight: FontWeight.w400))),

                    // ── Pièces jointes ───────────────────────────
                    if (msg.hasAttachments) ...[
                      const SizedBox(height: 20),
                      // Images : grille de miniatures
                      if (msg.attachments.any((a) => a.isImage)) ...[
                        Wrap(
                          spacing: 8, runSpacing: 8,
                          children: msg.attachments
                              .where((a) => a.isImage)
                              .map((a) => _ImageThumb(att: a))
                              .toList(),
                        ),
                        const SizedBox(height: 12),
                      ],
                      // Fichiers non-image (PDF, etc.)
                      ...msg.attachments
                          .where((a) => !a.isImage)
                          .map((a) => Padding(
                            padding: const EdgeInsets.only(bottom: 8),
                            child: _AttachmentTile(att: a, font: font, t: t),
                          )),
                    ],
                  ]),
                ),

                SizedBox(height: MediaQuery.of(context).padding.bottom + 20),
              ]),
            ),
          ),
        ),
      ]),
    );
  }

  // Secrétaire/Surveillant → "Direction", Professeur → nom réel
  String _displayName(String role, String name,
      String Function(String, String, String) t) {
    if (role == 'teacher') return name;
    return t('Direction', 'الإدارة', 'Direction');
  }

  // Initiales : "D" pour Direction, initiales du nom pour prof
  String _directionInitials(String role, String name) {
    if (role != 'teacher') return 'D';
    final parts = name.trim().split(' ');
    if (parts.length >= 2) return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
    return name.isNotEmpty ? name[0].toUpperCase() : '?';
  }

  String _formatDate(DateTime dt) {
    final months = ['jan.','fév.','mar.','avr.','mai','jun.','jul.','aoû.','sep.','oct.','nov.','déc.'];
    final h = dt.hour.toString().padLeft(2, '0');
    final m = dt.minute.toString().padLeft(2, '0');
    return '${dt.day} ${months[dt.month - 1]} ${dt.year}, $h:$m';
  }
}

// ── Tuile pièce jointe avec téléchargement ──────────────────────
class _AttachmentTile extends StatefulWidget {
  final _MsgAttachment att;
  final TextStyle Function(TextStyle) font;
  final String Function(String, String, String) t;
  const _AttachmentTile({required this.att, required this.font, required this.t});
  @override
  State<_AttachmentTile> createState() => _AttachmentTileState();
}

class _AttachmentTileState extends State<_AttachmentTile> {
  static const _storage = FlutterSecureStorage();
  bool _downloading = false;

  Color get _typeColor {
    if (widget.att.isPdf)   return _red;
    if (widget.att.isImage) return const Color(0xFF43A047);
    return _primary;
  }

  IconData get _typeIcon {
    if (widget.att.isPdf)   return Icons.picture_as_pdf_outlined;
    if (widget.att.isImage) return Icons.image_outlined;
    return Icons.insert_drive_file_outlined;
  }

  Future<void> _download() async {
    if (_downloading) return;
    setState(() => _downloading = true);
    try {
      final token = await _storage.read(key: 'access');
      if (token == null) throw Exception('Non connecté');

      // Construire l'URL complète si c'est un chemin relatif
      final rawUrl = widget.att.url;
      final uri = rawUrl.startsWith('http')
          ? Uri.parse(rawUrl)
          : Uri.parse('http://localhost:8000$rawUrl');

      // Télécharger avec token
      final res = await http.get(uri, headers: {'Authorization': 'Bearer $token'});
      if (res.statusCode != 200) throw Exception('Erreur ${res.statusCode}');

      // Écrire dans le dossier temporaire
      final dir  = await getTemporaryDirectory();
      final file = File('${dir.path}/${widget.att.filename}');
      await file.writeAsBytes(res.bodyBytes);

      // Ouvrir avec l'app système
      final result = await OpenFile.open(file.path, type: widget.att.mimeType);
      if (result.type != ResultType.done && mounted) {
        final msg = result.type == ResultType.noAppToOpen
            ? widget.t('Aucune app pour ouvrir ce fichier', 'لا تطبيق لفتح هذا الملف', 'No app to open this file')
            : result.message;
        _showSnack(msg, isError: true);
      }
    } catch (e) {
      if (mounted) _showSnack(e.toString().replaceFirst('Exception: ', ''), isError: true);
    } finally {
      if (mounted) setState(() => _downloading = false);
    }
  }

  void _showSnack(String msg, {bool isError = false}) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      content: Text(msg),
      backgroundColor: isError ? _red : _primary,
    ));
  }

  @override
  Widget build(BuildContext context) {
    final color = _typeColor;
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: _white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: _border),
        boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.04), blurRadius: 8, offset: const Offset(0, 2))],
      ),
      child: Row(children: [
        Container(
          width: 40, height: 40,
          decoration: BoxDecoration(
            color: color.withValues(alpha: 0.10),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Icon(_typeIcon, color: color, size: 20),
        ),
        const SizedBox(width: 12),
        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(widget.att.filename,
              style: widget.font(const TextStyle(color: _text, fontSize: 12, fontWeight: FontWeight.w600)),
              overflow: TextOverflow.ellipsis),
          const SizedBox(height: 2),
          Text(widget.att.sizeLabel,
              style: widget.font(const TextStyle(color: _sub, fontSize: 10))),
        ])),
        const SizedBox(width: 8),
        GestureDetector(
          onTap: _downloading ? null : _download,
          child: Container(
            width: 36, height: 36,
            decoration: BoxDecoration(
              color: _downloading ? _sub.withValues(alpha: 0.10) : _primary.withValues(alpha: 0.10),
              borderRadius: BorderRadius.circular(10),
            ),
            child: _downloading
                ? Padding(
                    padding: const EdgeInsets.all(8),
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: _primary,
                    ),
                  )
                : Icon(Icons.download_outlined, color: _primary, size: 20),
          ),
        ),
      ]),
    );
  }
}

// ── Miniature image cliquable ────────────────────────────────────
class _ImageThumb extends StatefulWidget {
  final _MsgAttachment att;
  const _ImageThumb({required this.att});
  @override
  State<_ImageThumb> createState() => _ImageThumbState();
}

class _ImageThumbState extends State<_ImageThumb> {
  static const _storage = FlutterSecureStorage();
  bool _downloading = false;

  String get _imageUrl {
    final raw = widget.att.url;
    return raw.startsWith('http') ? raw : 'http://localhost:8000$raw';
  }

  Future<void> _open() async {
    if (_downloading) return;
    setState(() => _downloading = true);
    try {
      final token = await _storage.read(key: 'access');
      if (token == null) return;
      final res = await http.get(Uri.parse(_imageUrl),
          headers: {'Authorization': 'Bearer $token'});
      if (res.statusCode != 200) throw Exception('Erreur ${res.statusCode}');
      final dir  = await getTemporaryDirectory();
      final file = File('${dir.path}/${widget.att.filename}');
      await file.writeAsBytes(res.bodyBytes);
      await OpenFile.open(file.path, type: widget.att.mimeType);
    } catch (_) {
    } finally {
      if (mounted) setState(() => _downloading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: _open,
      child: Container(
        width: 100, height: 100,
        decoration: BoxDecoration(
          color: _border,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: _border),
        ),
        clipBehavior: Clip.hardEdge,
        child: Stack(fit: StackFit.expand, children: [
          // Prévisualisation de l'image
          Image.network(
            _imageUrl,
            fit: BoxFit.cover,
            errorBuilder: (_, _, _) => Center(
              child: Icon(Icons.broken_image_outlined, color: _sub, size: 32)),
            loadingBuilder: (_, child, loadingProgress) {
              if (loadingProgress == null) return child;
              return Center(child: CircularProgressIndicator(
                  strokeWidth: 2, color: _primary,
                  value: loadingProgress.expectedTotalBytes != null
                      ? loadingProgress.cumulativeBytesLoaded /
                          loadingProgress.expectedTotalBytes!
                      : null));
            },
          ),
          // Overlay téléchargement
          if (_downloading)
            Container(
              color: Colors.black.withValues(alpha: 0.35),
              child: const Center(child: SizedBox(
                  width: 20, height: 20,
                  child: CircularProgressIndicator(
                      strokeWidth: 2, color: _white))),
            ),
          // Icône téléchargement en bas à droite
          if (!_downloading)
            Positioned(
              right: 4, bottom: 4,
              child: Container(
                width: 24, height: 24,
                decoration: BoxDecoration(
                  color: Colors.black.withValues(alpha: 0.45),
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.download_rounded,
                    color: _white, size: 14),
              ),
            ),
        ]),
      ),
    );
  }
}
