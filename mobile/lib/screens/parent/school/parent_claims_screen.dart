import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../../models/mock_data.dart';
import '../../../models/models.dart';
import '../../../providers/language_provider.dart';
import '../../../utils/responsive.dart';

// ── Palette (identique à home) ──────────────────────────────────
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
const _green   = Color(0xFF43A047);
const _orange  = Color(0xFFFB8C00);

String _timeAgo(DateTime dt) {
  final d = DateTime.now().difference(dt);
  if (d.inDays >= 2) return 'Il y a ${d.inDays}j';
  if (d.inDays == 1) return 'Hier';
  if (d.inHours >= 1) return 'Il y a ${d.inHours}h';
  return 'Il y a ${d.inMinutes}min';
}

String _fmtTime(DateTime dt) =>
    '${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}';

class ParentClaimsScreen extends StatefulWidget {
  const ParentClaimsScreen({super.key});
  @override
  State<ParentClaimsScreen> createState() => _ParentClaimsScreenState();
}

class _ParentClaimsScreenState extends State<ParentClaimsScreen> {
  TicketStatus? _filterStatus;
  Ticket? _selectedTicket;
  bool _showCreate = false;
  String _lang = 'fr';

  final List<Ticket> _tickets = List.from(MockData.tickets.where((t) => t.parentName == 'Ahmed Diallo'));

  TextStyle _font(TextStyle base) => _lang == 'ar'
      ? GoogleFonts.cairo(textStyle: base)
      : GoogleFonts.titilliumWeb(textStyle: base);

  String _t(String fr, String ar, String en) =>
      _lang == 'ar' ? ar : _lang == 'en' ? en : fr;

  List<Ticket> get _filtered => _filterStatus == null
      ? _tickets
      : _tickets.where((t) => t.status == _filterStatus).toList();

  @override
  Widget build(BuildContext context) {
    _lang = context.watch<LanguageProvider>().lang;
    final isRtl = _lang == 'ar';

    if (_selectedTicket != null) {
      return Directionality(
        textDirection: isRtl ? TextDirection.rtl : TextDirection.ltr,
        child: _buildThreadView(context, _selectedTicket!),
      );
    }
    if (_showCreate) {
      return Directionality(
        textDirection: isRtl ? TextDirection.rtl : TextDirection.ltr,
        child: _buildCreateView(context),
      );
    }
    return Directionality(
      textDirection: isRtl ? TextDirection.rtl : TextDirection.ltr,
      child: _buildListView(context),
    );
  }

  // ── Header ───────────────────────────────────────────────────
  Widget _buildHeader(BuildContext context, {String? title, VoidCallback? onBack}) {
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
              onTap: onBack ?? () => Navigator.of(context).maybePop(),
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
              child: Text(
                title ?? _t('Réclamations', 'الشكاوى', 'Claims'),
                style: _font(const TextStyle(color: _white, fontSize: 18, fontWeight: FontWeight.w800)),
              ),
            ),
            if (onBack == null)
              GestureDetector(
                onTap: () => setState(() => _showCreate = true),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.20),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Row(mainAxisSize: MainAxisSize.min, children: [
                    const Icon(Icons.add_rounded, color: _white, size: 16),
                    const SizedBox(width: 4),
                    Text(_t('Nouveau', 'جديد', 'New'),
                      style: _font(const TextStyle(color: _white, fontSize: 12, fontWeight: FontWeight.w700))),
                  ]),
                ),
              ),
          ]),
        ),
      ),
    );
  }

  // ── Liste des tickets ────────────────────────────────────────
  Widget _buildListView(BuildContext context) {
    return Scaffold(
      backgroundColor: _bg,
      body: Column(children: [
        _buildHeader(context),
        // Filtres
        Container(
          color: _white,
          padding: const EdgeInsets.fromLTRB(14, 10, 14, 12),
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(children: [
              _chipFilter(_t('Tous', 'الكل', 'All'), null),
              const SizedBox(width: 8),
              _chipFilter(_t('Non lu', 'غير مقروء', 'Unread'), TicketStatus.unread),
              const SizedBox(width: 8),
              _chipFilter(_t('Lu', 'مقروء', 'Read'), TicketStatus.read),
              const SizedBox(width: 8),
              _chipFilter(_t('Résolu', 'محلول', 'Resolved'), TicketStatus.resolved),
              const SizedBox(width: 8),
              _chipFilter(_t('Fermé', 'مغلق', 'Closed'), TicketStatus.closed),
            ]),
          ),
        ),
        Expanded(
          child: ResponsiveCenter(
          child: _filtered.isEmpty
              ? Center(
                  child: Column(mainAxisSize: MainAxisSize.min, children: [
                    Container(
                      width: 64, height: 64,
                      decoration: BoxDecoration(
                        color: _primary.withValues(alpha: 0.08),
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(Icons.inbox_outlined, color: _primary, size: 30),
                    ),
                    const SizedBox(height: 12),
                    Text(_t('Aucune demande', 'لا توجد طلبات', 'No claims'),
                      style: _font(const TextStyle(color: _text, fontSize: 15, fontWeight: FontWeight.w700))),
                    const SizedBox(height: 4),
                    Text(_t('Vos demandes apparaîtront ici', 'ستظهر طلباتك هنا', 'Your claims will appear here'),
                      style: _font(const TextStyle(color: _sub, fontSize: 12))),
                  ]),
                )
              : ListView.separated(
                  padding: const EdgeInsets.fromLTRB(14, 14, 14, 100),
                  itemCount: _filtered.length,
                  separatorBuilder: (_, i) => const SizedBox(height: 10),
                  itemBuilder: (ctx, i) => _TicketRow(
                    ticket: _filtered[i],
                    font: _font,
                    onTap: () => setState(() => _selectedTicket = _filtered[i]),
                  ),
                ),
          ),
        ),
      ]),
    );
  }

  Widget _chipFilter(String label, TicketStatus? status) {
    final active = _filterStatus == status;
    return GestureDetector(
      onTap: () => setState(() => _filterStatus = status),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 150),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: active ? _primary.withValues(alpha: 0.10) : _bg,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: active ? _primary.withValues(alpha: 0.40) : _border),
        ),
        child: Text(label, style: _font(TextStyle(
          color: active ? _primary : _sub, fontSize: 12,
          fontWeight: active ? FontWeight.w700 : FontWeight.w500,
        ))),
      ),
    );
  }

  // ── Nouveau ticket ───────────────────────────────────────────
  Widget _buildCreateView(BuildContext context) {
    final typeCtrl    = ValueNotifier<TicketType?>(null);
    final subjectCtrl = TextEditingController();
    final messageCtrl = TextEditingController();

    return Scaffold(
      backgroundColor: _bg,
      body: Column(children: [
        _buildHeader(context,
          title: _t('Nouvelle demande', 'طلب جديد', 'New claim'),
          onBack: () => setState(() => _showCreate = false),
        ),
        Expanded(
          child: ResponsiveCenter(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              // Type
              Text(_t('Type', 'النوع', 'Type'),
                style: _font(const TextStyle(color: _text, fontSize: 13, fontWeight: FontWeight.w700))),
              const SizedBox(height: 10),
              ValueListenableBuilder<TicketType?>(
                valueListenable: typeCtrl,
                builder: (_, selected, child) => Wrap(spacing: 8, runSpacing: 8,
                  children: TicketType.values.map((t) {
                    final isSelected = selected == t;
                    final color = _typeColor(t);
                    return GestureDetector(
                      onTap: () => typeCtrl.value = t,
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 150),
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                        decoration: BoxDecoration(
                          color: isSelected ? color.withValues(alpha: 0.12) : _white,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: isSelected ? color : _border),
                        ),
                        child: Text(_typeLabel(t), style: _font(TextStyle(
                          color: isSelected ? color : _sub, fontSize: 12,
                          fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                        ))),
                      ),
                    );
                  }).toList(),
                ),
              ),
              const SizedBox(height: 20),

              // Sujet
              Text(_t('Sujet *', 'الموضوع *', 'Subject *'),
                style: _font(const TextStyle(color: _text, fontSize: 13, fontWeight: FontWeight.w700))),
              const SizedBox(height: 8),
              _styledField(subjectCtrl, _t('Ex: Erreur de note…', 'مثال: خطأ في النقطة…', 'E.g.: Grade error…')),
              const SizedBox(height: 20),

              // Message
              Text(_t('Message *', 'الرسالة *', 'Message *'),
                style: _font(const TextStyle(color: _text, fontSize: 13, fontWeight: FontWeight.w700))),
              const SizedBox(height: 8),
              _styledField(messageCtrl, _t('Décrivez votre demande…', 'صف طلبك…', 'Describe your claim…'), maxLines: 5),
              const SizedBox(height: 28),

              // Bouton
              GestureDetector(
                onTap: () {
                  if (subjectCtrl.text.isNotEmpty && messageCtrl.text.isNotEmpty) {
                    final t = Ticket(
                      id: 't${DateTime.now().millisecondsSinceEpoch}',
                      reference: '#${DateTime.now().millisecondsSinceEpoch.toString().substring(8)}',
                      subject: subjectCtrl.text,
                      type: typeCtrl.value ?? TicketType.other,
                      status: TicketStatus.unread,
                      createdAt: DateTime.now(),
                      parentName: 'Ahmed Diallo',
                      parentPhone: '+22201234567',
                      studentName: 'Moussa Diallo',
                      messages: [TicketMessage(
                        id: 'm${DateTime.now().millisecondsSinceEpoch}',
                        content: messageCtrl.text, isParent: true,
                        senderName: 'Ahmed Diallo', sentAt: DateTime.now(),
                      )],
                    );
                    setState(() { _tickets.insert(0, t); _showCreate = false; });
                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
                      content: Text(_t('Demande envoyée', 'تم إرسال الطلب', 'Claim sent'),
                        style: _font(const TextStyle(color: _white))),
                      backgroundColor: _green,
                    ));
                  }
                },
                child: Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [_grad1, Color(0xFF00ACC1)],
                      begin: Alignment.centerLeft, end: Alignment.centerRight,
                    ),
                    borderRadius: BorderRadius.circular(12),
                    boxShadow: [BoxShadow(color: _primary.withValues(alpha: 0.35), blurRadius: 12, offset: const Offset(0, 4))],
                  ),
                  child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                    const Icon(Icons.send_rounded, color: _white, size: 18),
                    const SizedBox(width: 8),
                    Text(_t('Envoyer', 'إرسال', 'Send'),
                      style: _font(const TextStyle(color: _white, fontSize: 15, fontWeight: FontWeight.w700))),
                  ]),
                ),
              ),
            ]),
          ),
          ),
        ),
      ]),
    );
  }

  Widget _styledField(TextEditingController ctrl, String hint, {int maxLines = 1}) {
    return Container(
      decoration: BoxDecoration(
        color: _white, borderRadius: BorderRadius.circular(12),
        boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.04), blurRadius: 8, offset: const Offset(0, 2))],
      ),
      child: TextField(
        controller: ctrl, maxLines: maxLines,
        style: _font(const TextStyle(color: _text, fontSize: 13)),
        decoration: InputDecoration(
          hintText: hint,
          hintStyle: _font(const TextStyle(color: _sub, fontSize: 13)),
          contentPadding: const EdgeInsets.all(14),
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
          filled: true, fillColor: _white,
        ),
      ),
    );
  }

  // ── Thread ───────────────────────────────────────────────────
  Widget _buildThreadView(BuildContext context, Ticket ticket) {
    final replyCtrl = TextEditingController();
    return Scaffold(
      backgroundColor: _bg,
      body: Column(children: [
        _buildHeader(context,
          title: ticket.subject,
          onBack: () => setState(() => _selectedTicket = null),
        ),
        // Status badge
        Container(
          color: _white,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          child: Row(children: [
            Text(ticket.reference, style: _font(const TextStyle(color: _sub, fontSize: 12, fontWeight: FontWeight.w500))),
            const Spacer(),
            _StatusBadge(status: ticket.status, font: _font),
          ]),
        ),
        Expanded(
          child: ResponsiveCenter(
          child: ticket.messages.isEmpty
              ? Center(child: Text(_t('Aucun message', 'لا توجد رسائل', 'No messages'),
                  style: _font(const TextStyle(color: _sub, fontSize: 14))))
              : ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: ticket.messages.length,
                  itemBuilder: (ctx, i) => _MsgBubble(msg: ticket.messages[i], font: _font),
                ),
          ),
        ),
        if (ticket.status != TicketStatus.closed)
          Container(
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 16),
            color: _white,
            child: Row(children: [
              Expanded(
                child: Container(
                  decoration: BoxDecoration(
                    color: _bg, borderRadius: BorderRadius.circular(24),
                    border: Border.all(color: _border),
                  ),
                  child: TextField(
                    controller: replyCtrl,
                    style: _font(const TextStyle(color: _text, fontSize: 13)),
                    decoration: InputDecoration(
                      hintText: _t('Répondre…', 'رد…', 'Reply…'),
                      hintStyle: _font(const TextStyle(color: _sub, fontSize: 13)),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                      border: InputBorder.none,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              GestureDetector(
                onTap: () {
                  if (replyCtrl.text.isNotEmpty) {
                    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Message envoyé.')));
                    replyCtrl.clear();
                  }
                },
                child: Container(
                  width: 42, height: 42,
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(colors: [_grad1, _primary]),
                    shape: BoxShape.circle,
                    boxShadow: [BoxShadow(color: _primary.withValues(alpha: 0.35), blurRadius: 8, offset: const Offset(0, 2))],
                  ),
                  child: const Icon(Icons.send_rounded, color: _white, size: 18),
                ),
              ),
            ]),
          ),
      ]),
    );
  }

  Color _typeColor(TicketType t) {
    switch (t) {
      case TicketType.note:       return _primary;
      case TicketType.absence:    return _orange;
      case TicketType.document:   return const Color(0xFF8E24AA);
      case TicketType.complaint:  return _red;
      case TicketType.suggestion: return _green;
      case TicketType.other:      return _sub;
    }
  }

  String _typeLabel(TicketType t) {
    switch (t) {
      case TicketType.note:       return 'Note';
      case TicketType.absence:    return 'Absence';
      case TicketType.document:   return 'Document';
      case TicketType.complaint:  return 'Plainte';
      case TicketType.suggestion: return 'Suggestion';
      case TicketType.other:      return 'Autre';
    }
  }
}

// ── Ligne ticket ────────────────────────────────────────────────
class _TicketRow extends StatelessWidget {
  final Ticket ticket;
  final TextStyle Function(TextStyle) font;
  final VoidCallback onTap;
  const _TicketRow({required this.ticket, required this.font, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final isUnread = ticket.status == TicketStatus.unread;
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: _white,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: isUnread ? const Color(0xFF00ACC1).withValues(alpha: 0.30) : _border),
          boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.04), blurRadius: 8, offset: const Offset(0, 2))],
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Text(ticket.reference, style: font(const TextStyle(color: _sub, fontSize: 11))),
            const Spacer(),
            _StatusBadge(status: ticket.status, font: font),
          ]),
          const SizedBox(height: 6),
          Text(ticket.subject,
            style: font(TextStyle(color: _text, fontSize: 13, fontWeight: isUnread ? FontWeight.w800 : FontWeight.w600)),
            maxLines: 2, overflow: TextOverflow.ellipsis),
          const SizedBox(height: 8),
          Row(children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(
                color: _typeColor(ticket.type).withValues(alpha: 0.10),
                borderRadius: BorderRadius.circular(6),
              ),
              child: Text(_typeLabel(ticket.type), style: font(TextStyle(
                color: _typeColor(ticket.type), fontSize: 10, fontWeight: FontWeight.w600,
              ))),
            ),
            const Spacer(),
            Text(_timeAgo(ticket.createdAt), style: font(const TextStyle(color: _sub, fontSize: 11))),
            const SizedBox(width: 4),
            const Icon(Icons.chevron_right_rounded, color: _sub, size: 16),
          ]),
        ]),
      ),
    );
  }

  Color _typeColor(TicketType t) {
    switch (t) {
      case TicketType.note:       return const Color(0xFF00ACC1);
      case TicketType.absence:    return const Color(0xFFFB8C00);
      case TicketType.document:   return const Color(0xFF8E24AA);
      case TicketType.complaint:  return const Color(0xFFE53935);
      case TicketType.suggestion: return const Color(0xFF43A047);
      case TicketType.other:      return const Color(0xFF7A8BA0);
    }
  }

  String _typeLabel(TicketType t) {
    switch (t) {
      case TicketType.note:       return 'Note';
      case TicketType.absence:    return 'Absence';
      case TicketType.document:   return 'Document';
      case TicketType.complaint:  return 'Plainte';
      case TicketType.suggestion: return 'Suggestion';
      case TicketType.other:      return 'Autre';
    }
  }
}

// ── Bulle message ────────────────────────────────────────────────
class _MsgBubble extends StatelessWidget {
  final TicketMessage msg;
  final TextStyle Function(TextStyle) font;
  const _MsgBubble({required this.msg, required this.font});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Row(
        mainAxisAlignment: msg.isParent ? MainAxisAlignment.end : MainAxisAlignment.start,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          if (!msg.isParent) ...[
            Container(
              width: 28, height: 28,
              decoration: BoxDecoration(
                color: _primary.withValues(alpha: 0.12), shape: BoxShape.circle,
              ),
              child: Center(child: Text('S', style: font(const TextStyle(color: _primary, fontSize: 12, fontWeight: FontWeight.w700)))),
            ),
            const SizedBox(width: 8),
          ],
          Flexible(
            child: Container(
              constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.75),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(
                color: msg.isParent ? const Color.fromARGB(255, 1, 52, 59) : _white,
                borderRadius: BorderRadius.only(
                  topLeft: const Radius.circular(14),
                  topRight: const Radius.circular(14),
                  bottomLeft: msg.isParent ? const Radius.circular(14) : const Radius.circular(4),
                  bottomRight: msg.isParent ? const Radius.circular(4) : const Radius.circular(14),
                ),
                boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 6, offset: const Offset(0, 2))],
              ),
              child: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                Text(msg.content, style: font(TextStyle(
                  color: msg.isParent ? _white : _text, fontSize: 13, height: 1.4,
                ))),
                const SizedBox(height: 4),
                Text(_fmtTime(msg.sentAt), style: font(TextStyle(
                  color: msg.isParent ? Colors.white60 : _sub, fontSize: 10,
                ))),
              ]),
            ),
          ),
        ],
      ),
    );
  }
}

// ── Badge statut ─────────────────────────────────────────────────
class _StatusBadge extends StatelessWidget {
  final TicketStatus status;
  final TextStyle Function(TextStyle) font;
  const _StatusBadge({required this.status, required this.font});

  @override
  Widget build(BuildContext context) {
    final (label, color) = switch (status) {
      TicketStatus.unread   => ('Non lu', const Color(0xFF00ACC1)),
      TicketStatus.read     => ('Lu', const Color(0xFF7A8BA0)),
      TicketStatus.resolved => ('Résolu', const Color(0xFF43A047)),
      TicketStatus.closed   => ('Fermé', const Color(0xFFE53935)),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(6),
      ),
      child: Text(label, style: font(TextStyle(color: color, fontSize: 10, fontWeight: FontWeight.w700))),
    );
  }
}
