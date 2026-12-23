import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../../providers/parent_provider.dart';
import '../../../services/api_service.dart';
import '../../../utils/responsive.dart';

class ParentAbsencesScreen extends StatefulWidget {
  const ParentAbsencesScreen({super.key});
  @override
  State<ParentAbsencesScreen> createState() => _ParentAbsencesScreenState();
}

class _ParentAbsencesScreenState extends State<ParentAbsencesScreen> {
  static const _primary = Color(0xFF6C6671);
  static const _storage = FlutterSecureStorage();

  static const _frDays = [
    'Dimanche', 'Lundi', 'Mardi', 'Mercredi',
    'Jeudi', 'Vendredi', 'Samedi',
  ];
  static const _frMonthsFull = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
  ];

  late DateTime _day;
  List<Map<String, dynamic>> _records = [];
  bool _loading = true;
  bool _needsLoad = false; // provider was still loading when _load() was first called
  String? _error;
  int? _selectedChildId;

  @override
  void initState() {
    super.initState();
    _day = _today();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  static DateTime _today() {
    final n = DateTime.now();
    return DateTime(n.year, n.month, n.day);
  }

  static String _pad(int n) => n.toString().padLeft(2, '0');
  static String _isoDate(DateTime d) =>
      '${d.year}-${_pad(d.month)}-${_pad(d.day)}';

  String _dayLabel(DateTime d) =>
      '${_frDays[d.weekday % 7]} ${d.day} ${_frMonthsFull[d.month - 1]}';

  String? _subjectName(Map<String, dynamic> r) {
    // École (lycée, collège, primaire) → subject_name
    // Université → structured_subject_name
    final s = r['subject_name'] ?? r['structured_subject_name'];
    if (s is String && s.isNotEmpty) return s;
    return null;
  }

  String? _timeRange(Map<String, dynamic> r) {
    final start = r['start_time'] as String?;
    final end   = r['end_time']   as String?;
    if (start != null && end != null) {
      return '${start.substring(0, 5)} – ${end.substring(0, 5)}';
    }
    return null;
  }

  Future<void> _load() async {
    final prov = context.read<ParentProvider>();

    // Provider encore en train de charger — lever le flag et attendre
    if (prov.isLoading && prov.children.isEmpty) {
      _needsLoad = true;
      return;
    }
    _needsLoad = false;

    if (prov.children.isEmpty) {
      if (mounted) setState(() { _loading = false; _error = null; });
      return;
    }

    // Réinitialise si l'enfant sélectionné n'existe plus
    if (_selectedChildId != null &&
        !prov.children.any((c) => c.id == _selectedChildId)) {
      _selectedChildId = null;
    }
    _selectedChildId ??= prov.children.first.id;
    final child = prov.children.firstWhere((c) => c.id == _selectedChildId);

    // Efface le badge sur la carte du dashboard
    prov.markAbsencesSeen(child.id);

    final token = await _storage.read(key: 'access');
    if (token == null) {
      if (mounted) setState(() { _loading = false; _error = 'Non connecté'; });
      return;
    }

    if (mounted) setState(() { _loading = true; _error = null; });
    try {
      final list = await ApiService.getAbsences(
        token,
        studentId: child.id,
        date: _isoDate(_day),
      );
      if (mounted) {
        setState(() {
          _records = list.cast<Map<String, dynamic>>();
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) setState(() { _error = e.toString(); _loading = false; });
    }
  }

  void _prevDay() {
    setState(() { _day = _day.subtract(const Duration(days: 1)); });
    _load();
  }

  void _nextDay() {
    if (_day.isBefore(_today())) {
      setState(() { _day = _day.add(const Duration(days: 1)); });
      _load();
    }
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _day,
      firstDate: DateTime(2020),
      lastDate: _today(),
    );
    if (picked != null && picked != _day) {
      setState(() { _day = picked; });
      _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    final prov = context.watch<ParentProvider>();
    final fs   = Responsive.fontScale(context);

    // Le provider vient de finir de charger et on attendait ses données
    if (_needsLoad && !prov.isLoading && prov.children.isNotEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _load();
      });
    }

    return Scaffold(
      backgroundColor: const Color(0xFFF5F5F7),
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        title: Text(
          'Absences',
          style: GoogleFonts.titilliumWeb(
            fontSize: 20 * fs,
            fontWeight: FontWeight.w700,
            color: Colors.black87,
          ),
        ),
      ),
      body: RefreshIndicator(
        color: _primary,
        onRefresh: _load,
        child: CustomScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: [
            if (prov.children.length > 1)
              SliverToBoxAdapter(child: _buildChildSelector(prov, fs)),
            SliverToBoxAdapter(child: _buildDateNav(fs)),
            _buildBody(fs),
          ],
        ),
      ),
    );
  }

  // ── Child selector ─────────────────────────────────────────────
  Widget _buildChildSelector(ParentProvider prov, double fs) {
    return Container(
      color: Colors.white,
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: prov.children.map((c) {
            final sel = c.id == _selectedChildId;
            return GestureDetector(
              onTap: () { setState(() { _selectedChildId = c.id; }); _load(); },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 150),
                margin: const EdgeInsets.only(right: 8),
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                decoration: BoxDecoration(
                  color: sel ? _primary : const Color(0xFFF0F0F2),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(
                  c.fullName,
                  style: GoogleFonts.titilliumWeb(
                    color: sel ? Colors.white : Colors.black54,
                    fontSize: 13 * fs,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            );
          }).toList(),
        ),
      ),
    );
  }

  // ── Date navigator ──────────────────────────────────────────────
  Widget _buildDateNav(double fs) {
    final isToday = _day == _today();
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
      child: GestureDetector(
        onTap: _pickDate,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
          ),
          child: Row(
            children: [
              IconButton(
                icon: const Icon(Icons.chevron_left_rounded,
                    color: Colors.black54, size: 26),
                onPressed: _prevDay,
              ),
              Expanded(
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: _primary.withValues(alpha: 0.10),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Icon(Icons.calendar_today_rounded,
                          color: _primary, size: 18),
                    ),
                    const SizedBox(width: 10),
                    Column(
                      children: [
                        Text(
                          _dayLabel(_day),
                          style: GoogleFonts.titilliumWeb(
                            fontSize: 15 * fs,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        if (isToday)
                          Text(
                            "Aujourd'hui",
                            style: GoogleFonts.titilliumWeb(
                              fontSize: 11 * fs,
                              color: _primary,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
              IconButton(
                icon: Icon(Icons.chevron_right_rounded,
                    color: isToday ? Colors.black12 : Colors.black54,
                    size: 26),
                onPressed: isToday ? null : _nextDay,
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ── Body ────────────────────────────────────────────────────────
  Widget _buildBody(double fs) {
    if (_loading) {
      return const SliverFillRemaining(
        child: Center(child: CircularProgressIndicator()),
      );
    }
    if (_error != null) {
      return SliverFillRemaining(
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.wifi_off_rounded, size: 40, color: Colors.grey),
              const SizedBox(height: 10),
              Text(
                _error!,
                style: TextStyle(color: Colors.red[400], fontSize: 13 * fs),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 14),
              TextButton.icon(
                onPressed: _load,
                icon: const Icon(Icons.refresh_rounded),
                label: const Text('Réessayer'),
              ),
            ],
          ),
        ),
      );
    }
    if (_records.isEmpty) {
      return SliverFillRemaining(
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 72, height: 72,
                decoration: BoxDecoration(
                  color: const Color(0xFF16A34A).withValues(alpha: 0.10),
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.check_circle_outline_rounded,
                    size: 38, color: Color(0xFF16A34A)),
              ),
              const SizedBox(height: 14),
              Text(
                'Présent ce jour',
                style: GoogleFonts.titilliumWeb(
                  fontSize: 17 * fs,
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFF16A34A),
                ),
              ),
              const SizedBox(height: 4),
              Text(
                'Aucune absence enregistrée',
                style: GoogleFonts.titilliumWeb(
                  fontSize: 13 * fs,
                  color: Colors.grey,
                ),
              ),
            ],
          ),
        ),
      );
    }

    return SliverPadding(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 100),
      sliver: SliverList(
        delegate: SliverChildBuilderDelegate(
          (ctx, i) => _AbsenceCard(
            record: _records[i],
            subjectName: _subjectName(_records[i]),
            timeRange: _timeRange(_records[i]),
            fs: fs,
          ),
          childCount: _records.length,
        ),
      ),
    );
  }
}

// ── Single absence card ─────────────────────────────────────────────
class _AbsenceCard extends StatelessWidget {
  final Map<String, dynamic> record;
  final String? subjectName;
  final String? timeRange;
  final double fs;

  const _AbsenceCard({
    required this.record,
    required this.subjectName,
    required this.timeRange,
    required this.fs,
  });

  @override
  Widget build(BuildContext context) {
    final justified = record['is_justified'] == true;

    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
        ),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
          child: Row(
            children: [
              // Icon
              Container(
                width: 44, height: 44,
                decoration: BoxDecoration(
                  color: const Color(0xFFF5F5F7),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(
                  subjectName != null
                      ? Icons.book_outlined
                      : Icons.today_rounded,
                  color: Colors.black54, size: 22,
                ),
              ),
              const SizedBox(width: 12),
              // Subject + time
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (subjectName != null) ...[
                      Text(
                        'Matière',
                        style: GoogleFonts.titilliumWeb(
                          fontSize: 11 * fs,
                          color: Colors.grey,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        subjectName!,
                        style: GoogleFonts.titilliumWeb(
                          fontSize: 15 * fs,
                          fontWeight: FontWeight.w700,
                          color: Colors.black87,
                        ),
                      ),
                    ] else
                      Text(
                        'Absence journalière',
                        style: GoogleFonts.titilliumWeb(
                          fontSize: 15 * fs,
                          fontWeight: FontWeight.w700,
                          color: Colors.black87,
                        ),
                      ),
                    if (timeRange != null) ...[
                      const SizedBox(height: 2),
                      Text(
                        timeRange!,
                        style: GoogleFonts.titilliumWeb(
                          fontSize: 13 * fs,
                          color: Colors.grey,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              // Status badge
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    'Statut',
                    style: GoogleFonts.titilliumWeb(
                      fontSize: 11 * fs,
                      color: Colors.grey,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 12, vertical: 5),
                    decoration: BoxDecoration(
                      color: justified
                          ? const Color(0xFF16A34A).withValues(alpha: 0.10)
                          : const Color(0xFFDC2626).withValues(alpha: 0.10),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Text(
                      justified ? 'Justifiée' : 'Absent',
                      style: GoogleFonts.titilliumWeb(
                        fontSize: 13 * fs,
                        fontWeight: FontWeight.w700,
                        color: justified
                            ? const Color(0xFF16A34A)
                            : const Color(0xFFDC2626),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
