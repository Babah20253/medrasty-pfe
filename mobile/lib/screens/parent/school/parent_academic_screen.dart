import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:open_file/open_file.dart';
import 'package:path_provider/path_provider.dart';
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

const _green  = Color(0xFF43A047);
const _red    = Color(0xFFE53935);

// ── Icônes / couleurs matières ───────────────────────────────────

Color _gradeColor(double v) {
  if (v >= 14) return _green;
  if (v >= 10) return _text;
  return _red;
}

Color _statusColor(String? s) {
  switch (s?.toLowerCase()) {
    case 'valid':      return _green;
    case 'rattrapage': return _red;
    case 'ajournee':
    case 'ajourné':
    case 'ajournée':   return _red;
    default:           return _sub;
  }
}

String _statusLabel(String? s, String lang) {
  switch (s?.toLowerCase()) {
    case 'valid':
      return lang == 'ar' ? 'ناجح' : lang == 'en' ? 'Passed' : 'Admis';
    case 'rattrapage':
      return lang == 'ar' ? 'استدراك' : lang == 'en' ? 'Remedial' : 'Rattrapage';
    case 'ajournee':
    case 'ajourné':
    case 'ajournée':
      return lang == 'ar' ? 'راسب' : lang == 'en' ? 'Failed' : 'Ajourné';
    default:
      return s ?? '—';
  }
}

// ── Modèles ─────────────────────────────────────────────────────

class _SchoolLine {
  final String  subject;
  final int     coefficient;
  final double? test1, test2, test3, exam, testAverage, average, min, max, classAverage;
  final String? status;
  final int?    absences;

  const _SchoolLine({
    required this.subject,
    required this.coefficient,
    this.test1, this.test2, this.test3,
    this.exam, this.testAverage,
    this.average, this.min, this.max, this.classAverage,
    this.status, this.absences,
  });

  factory _SchoolLine.fromJson(Map<String, dynamic> j) => _SchoolLine(
    subject:      (j['subject_name'] ?? j['name'] ?? '').toString(),
    coefficient:  double.tryParse(j['coefficient']?.toString() ?? '')?.round() ?? 1,
    test1:        double.tryParse(j['test_1']?.toString() ?? ''),
    test2:        double.tryParse(j['test_2']?.toString() ?? ''),
    test3:        double.tryParse(j['test_3']?.toString() ?? ''),
    exam:         double.tryParse(j['exam']?.toString() ?? ''),
    testAverage:  double.tryParse(j['test_average']?.toString() ?? ''),
    average:      double.tryParse((j['subject_average'] ?? j['average'])?.toString() ?? ''),
    min:          double.tryParse(j['min']?.toString() ?? ''),
    max:          double.tryParse(j['max']?.toString() ?? ''),
    classAverage: double.tryParse(j['class_average']?.toString() ?? ''),
    status:       j['status']?.toString(),
    absences:     int.tryParse(j['absences']?.toString() ?? ''),
  );
}

class _SchoolBulletin {
  final String  studentName, className, periodName;
  final String? schoolName, academicYear, cycle, level, matricule;
  final double? generalAverage;
  final int?    rank, classSize, absences;
  final String? status;
  final List<_SchoolLine> lines;

  const _SchoolBulletin({
    required this.studentName,
    required this.className,
    required this.periodName,
    this.schoolName, this.academicYear, this.cycle, this.level, this.matricule,
    this.generalAverage, this.rank, this.classSize, this.absences,
    this.status, required this.lines,
  });

  factory _SchoolBulletin.fromJson(Map<String, dynamic> j) {
    final rawStudent = j['student'];
    final student = rawStudent is Map<String, dynamic> ? rawStudent : <String, dynamic>{};

    final rawLines = (j['lines'] ?? j['modules'] ?? j['grades'] ?? j['subjects'] ?? []) as List?;
    return _SchoolBulletin(
      studentName:    student['full_name']?.toString() ?? j['student_name']?.toString() ?? '',
      matricule:      student['matricule']?.toString() ?? j['matricule']?.toString(),
      className:      j['class_name']?.toString() ?? '',
      periodName:     j['period_name']?.toString() ?? '',
      schoolName:     j['school_name']?.toString(),
      academicYear:   j['academic_year']?.toString(),
      cycle:          j['cycle']?.toString(),
      level:          j['level']?.toString() ?? j['level_name']?.toString(),
      generalAverage: double.tryParse(j['general_average']?.toString() ?? ''),
      rank:           int.tryParse(j['rank']?.toString() ?? ''),
      classSize:      int.tryParse(j['class_size']?.toString() ?? ''),
      absences:       int.tryParse((j['absences_count'] ?? j['absences'])?.toString() ?? ''),
      status:         j['status']?.toString(),
      lines: (rawLines ?? [])
          .whereType<Map<String, dynamic>>()
          .map(_SchoolLine.fromJson)
          .toList(),
    );
  }

  bool get hasTest2 => lines.any((l) => l.test2 != null);
  bool get hasTest3 => lines.any((l) => l.test3 != null);
}

class _UnivSubject {
  final String  subjectName;
  final int     coefficient;
  final double? devoir, compos, noteRattrapage, average, credit;
  final String? status;

  const _UnivSubject({
    required this.subjectName,
    required this.coefficient,
    this.devoir, this.compos, this.noteRattrapage, this.average, this.credit, this.status,
  });

  factory _UnivSubject.fromJson(Map<String, dynamic> j) => _UnivSubject(
    subjectName:     (j['subject_name'] ?? j['name'] ?? '').toString(),
    coefficient:     double.tryParse(j['coefficient']?.toString() ?? '')?.round() ?? 1,
    devoir:          double.tryParse(j['devoir']?.toString() ?? ''),
    compos:          double.tryParse(j['compos']?.toString() ?? ''),
    noteRattrapage:  double.tryParse(
                       (j['note_rattrapage'] ?? j['rattrapage'])?.toString() ?? ''),
    average:         double.tryParse(
                       (j['subject_average'] ?? j['note_finale'] ?? j['average'])?.toString() ?? ''),
    credit:          double.tryParse(
                       (j['credit'] ?? j['subject_credit'] ?? j['credits']
                        ?? j['credit_points'] ?? j['credit_obtenu']
                        ?? j['credit_ue'] ?? j['ects'])?.toString() ?? ''),
    status:          j['status']?.toString(),
  );
}

class _UnivModule {
  final String  moduleName;
  final int     coefficient;
  final double? moduleAverage, moduleCredit;
  final String? status;
  final List<_UnivSubject> subjects;

  const _UnivModule({
    required this.moduleName,
    required this.coefficient,
    this.moduleAverage, this.moduleCredit, this.status,
    required this.subjects,
  });

  factory _UnivModule.fromJson(Map<String, dynamic> j) {
    final rawSubs = (j['subjects'] ?? j['matieres'] ?? j['lines'] ?? j['grades'] ?? []) as List?;
    final parsedSubs = (rawSubs ?? [])
        .whereType<Map<String, dynamic>>()
        .map(_UnivSubject.fromJson)
        .toList();

    final effectiveSubs = parsedSubs.isNotEmpty
        ? parsedSubs
        : (j['subject_name'] != null || j['devoir'] != null || j['compos'] != null
            ? [_UnivSubject.fromJson(j)]
            : <_UnivSubject>[]);

    return _UnivModule(
      moduleName:    (j['module_name'] ?? j['name'] ?? j['subject_name'] ?? '').toString(),
      coefficient:   double.tryParse(j['coefficient']?.toString() ?? '')?.round() ?? 1,
      moduleAverage: double.tryParse(
                       (j['module_average'] ?? j['note_finale'] ?? j['average'])?.toString() ?? ''),
      moduleCredit:  double.tryParse(
                       (j['module_credit'] ?? j['credit'])?.toString() ?? ''),
      status:        j['status']?.toString(),
      subjects:      effectiveSubs,
    );
  }
}

class _UnivBulletin {
  final String  studentName, periodName;
  final String? matricule, department, specialty, level, academicYear;
  final String? birthDate, birthPlace, nni, city, filiere;
  final double? generalAverage, credits;
  final int?    rank, classSize, totalCredits;
  final String? status;
  final List<_UnivModule> modules;

  const _UnivBulletin({
    required this.studentName,
    required this.periodName,
    this.matricule, this.department, this.specialty, this.level, this.academicYear,
    this.birthDate, this.birthPlace, this.nni, this.city, this.filiere,
    this.generalAverage, this.credits, this.rank, this.classSize,
    this.totalCredits, this.status,
    required this.modules,
  });

  factory _UnivBulletin.fromJson(Map<String, dynamic> j) {
    final rawStudent = j['student'];
    final student = rawStudent is Map<String, dynamic> ? rawStudent : <String, dynamic>{};

    final rawMods = (j['modules'] ?? j['lines'] ?? j['subjects'] ?? []) as List?;
    return _UnivBulletin(
      studentName:  student['full_name']?.toString() ?? j['student_name']?.toString() ?? '',
      matricule:    student['matricule']?.toString()  ?? j['matricule']?.toString(),
      birthDate:    student['date_of_birth']?.toString() ?? j['date_of_birth']?.toString()
                    ?? j['birth_date']?.toString(),
      birthPlace:   student['place_of_birth']?.toString() ?? j['place_of_birth']?.toString()
                    ?? j['birth_place']?.toString(),
      nni:          student['nni']?.toString() ?? j['nni']?.toString(),
      city:         j['city']?.toString() ?? j['a']?.toString(),
      periodName:   j['period_name']?.toString() ?? '',
      department:   j['department']?.toString() ?? j['department_name']?.toString(),
      specialty:    j['specialty']?.toString() ?? j['specialty_name']?.toString(),
      filiere:      j['filiere']?.toString() ?? j['field_of_study']?.toString(),
      level:        j['level']?.toString() ?? j['level_name']?.toString(),
      academicYear: j['academic_year']?.toString(),
      generalAverage: double.tryParse(j['general_average']?.toString() ?? ''),
      credits:      double.tryParse((j['credits_obtained'] ?? j['credits'] ?? j['credit_obtained'])?.toString() ?? ''),
      totalCredits: int.tryParse((j['total_credits'] ?? j['credit_total'])?.toString() ?? ''),
      rank:      int.tryParse(j['rank']?.toString() ?? ''),
      classSize: int.tryParse(j['class_size']?.toString() ?? ''),
      status:    j['status']?.toString(),
      modules: (rawMods ?? [])
          .whereType<Map<String, dynamic>>()
          .map(_UnivModule.fromJson)
          .toList(),
    );
  }
}

// ── Screen ───────────────────────────────────────────────────────
class ParentAcademicScreen extends StatefulWidget {
  const ParentAcademicScreen({super.key});
  @override
  State<ParentAcademicScreen> createState() => _ParentAcademicScreenState();
}

class _ParentAcademicScreenState extends State<ParentAcademicScreen> {
  static const _storage = FlutterSecureStorage();

  int  _periodIndex = 0;
  int  _childIndex  = 0;
  bool _loading     = false;
  bool _pdfLoading  = false;
  String? _error;
  _SchoolBulletin? _school;
  _UnivBulletin?  _univ;
  String _lang = 'fr';

  TextStyle _font(TextStyle base) => _lang == 'ar'
      ? GoogleFonts.cairo(textStyle: base)
      : GoogleFonts.titilliumWeb(textStyle: base);

  String _t(String fr, String ar, String en) =>
      _lang == 'ar' ? ar : _lang == 'en' ? en : fr;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final prov = context.read<ParentProvider>();
      // Si les enfants ne sont pas encore chargés, lancer le chargement du provider
      if (prov.children.isEmpty && !prov.isLoading) {
        prov.load().then((_) => _load());
      } else {
        _load();
      }
    });
  }

  Future<void> _load() async {
    final prov = context.read<ParentProvider>();
    if (prov.children.isEmpty) {
      if (mounted) setState(() { _loading = false; });
      return;
    }
    final child  = prov.children[_childIndex.clamp(0, prov.children.length - 1)];
    if (child.periodAverages.isEmpty) {
      if (mounted) setState(() { _loading = false; _error = null; _school = null; _univ = null; });
      return;
    }
    final period = child.periodAverages[_periodIndex.clamp(0, child.periodAverages.length - 1)];
    if (period.academicYearId == null) {
      if (mounted) setState(() { _loading = false; _error = 'Année académique introuvable'; });
      return;
    }

    setState(() { _loading = true; _error = null; _school = null; _univ = null; });
    try {
      final token = await _storage.read(key: 'access');
      if (token == null) throw Exception('Non connecté');

      if (child.schoolType == 'university') {
        final data = await ApiService.getUniversityReportCard(
          token, child.id,
          academicYearId: period.academicYearId!,
          periodId: period.periodId,
        );
        if (mounted) setState(() { _univ = _UnivBulletin.fromJson(data); _loading = false; });
      } else {
        final data = await ApiService.getReportCard(
          token, child.id,
          academicYearId: period.academicYearId!,
          periodId: period.periodId,
        );
        if (mounted) setState(() { _school = _SchoolBulletin.fromJson(data); _loading = false; });
      }
    } catch (e) {
      if (mounted) setState(() { _error = e.toString(); _loading = false; });
    }
  }

  Future<void> _downloadPdf() async {
    final prov = context.read<ParentProvider>();
    if (prov.children.isEmpty) return;
    final child  = prov.children[_childIndex.clamp(0, prov.children.length - 1)];
    if (child.periodAverages.isEmpty) return;
    final period = child.periodAverages[_periodIndex.clamp(0, child.periodAverages.length - 1)];
    if (period.academicYearId == null) return;

    setState(() => _pdfLoading = true);
    try {
      final token = await _storage.read(key: 'access');
      if (token == null) throw Exception('Non connecté');

      final bytes = child.schoolType == 'university'
          ? await ApiService.downloadUniversityReportCardPdf(
              token, child.id,
              academicYearId: period.academicYearId!, periodId: period.periodId)
          : await ApiService.downloadReportCardPdf(
              token, child.id,
              academicYearId: period.academicYearId!, periodId: period.periodId);

      final dir  = await getTemporaryDirectory();
      final name = 'bulletin_${child.id}_${period.periodId}.pdf';
      final file = File('${dir.path}/$name');
      await file.writeAsBytes(bytes);

      final result = await OpenFile.open(file.path, type: 'application/pdf');
      if (result.type != ResultType.done && mounted) {
        final msg = result.type == ResultType.noAppToOpen
            ? _t('Aucun lecteur PDF installé', 'لا يوجد تطبيق PDF', 'No PDF reader installed')
            : result.message.isNotEmpty
                ? result.message
                : _t('Impossible d\'ouvrir le PDF', 'تعذر فتح PDF', 'Cannot open PDF');
        ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(msg), backgroundColor: _red));
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(e.toString().replaceFirst('Exception: ', '')),
          backgroundColor: _red,
        ));
      }
    } finally {
      if (mounted) setState(() => _pdfLoading = false);
    }
  }

  // ── Build ────────────────────────────────────────────────────
  @override
  Widget build(BuildContext context) {
    _lang      = context.watch<LanguageProvider>().lang;
    final isRtl    = _lang == 'ar';
    final prov     = context.watch<ParentProvider>();
    final children = prov.children;
    final safeChild = children.isEmpty
        ? null
        : children[_childIndex.clamp(0, children.length - 1)];
    final periods = safeChild?.periodAverages ?? [];
    final isUniv  = safeChild?.schoolType == 'university';

    return Directionality(
      textDirection: isRtl ? TextDirection.rtl : TextDirection.ltr,
      child: Scaffold(
        backgroundColor: _bg,
        body: Column(children: [
          _buildHeader(context, safeChild, periods, isUniv),
          Expanded(child: _buildBody(context, safeChild, periods, isUniv)),
        ]),
      ),
    );
  }

  // ── Header ───────────────────────────────────────────────────
  Widget _buildHeader(BuildContext context, ChildModel? child,
      List<PeriodAvg> periods, bool isUniv) {
    final safeIdx = periods.isEmpty ? 0 : _periodIndex.clamp(0, periods.length - 1);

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
          padding: EdgeInsets.fromLTRB(
              Responsive.padding(context), 16, Responsive.padding(context), 24),
          child: ResponsiveCenter(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            // Titre + bouton PDF
            Row(children: [
              GestureDetector(
                onTap: () => Navigator.of(context).maybePop(),
                child: Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.20),
                    borderRadius: BorderRadius.circular(4),
                  ),
                  child: const Icon(Icons.arrow_back_ios_new_rounded,
                      color: _white, size: 16),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(child: Text(
                isUniv
                    ? _t('Relevé de notes', 'كشف النقاط', 'Transcript')
                    : _t('Bulletin scolaire', 'كشف النقاط', 'Report card'),
                style: _font(const TextStyle(
                    color: _white, fontSize: 18, fontWeight: FontWeight.w800)),
              )),
              GestureDetector(
                onTap: _pdfLoading ? null : _downloadPdf,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.20),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: _pdfLoading
                      ? const SizedBox(width: 16, height: 16,
                          child: CircularProgressIndicator(
                              color: _white, strokeWidth: 2))
                      : Row(mainAxisSize: MainAxisSize.min, children: [
                          const Icon(Icons.download_outlined,
                              color: _white, size: 15),
                          const SizedBox(width: 4),
                          Text('PDF', style: _font(const TextStyle(
                              color: _white, fontSize: 11,
                              fontWeight: FontWeight.w700))),
                        ]),
                ),
              ),
            ]),

            const SizedBox(height: 16),

            // Sélecteur enfant (si plusieurs)
            if (context.read<ParentProvider>().children.length > 1)
              _buildChildSelector(context),

            // Tabs période
            if (periods.isNotEmpty)
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(children: periods.asMap().entries.map((e) {
                  final active = e.key == safeIdx;
                  return GestureDetector(
                    onTap: () {
                      setState(() => _periodIndex = e.key);
                      _load();
                    },
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 180),
                      margin: const EdgeInsets.only(right: 8),
                      padding: const EdgeInsets.symmetric(
                          horizontal: 14, vertical: 7),
                      decoration: BoxDecoration(
                        color: active
                            ? _white
                            : Colors.white.withValues(alpha: 0.20),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(e.value.periodName, style: _font(TextStyle(
                        color: active ? _primary : _white,
                        fontSize: 12, fontWeight: FontWeight.w700,
                      ))),
                    ),
                  );
                }).toList()),
              )
            else
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.20),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(_t('Période', 'الفترة', 'Period'),
                    style: _font(const TextStyle(
                        color: _white, fontSize: 12, fontWeight: FontWeight.w700))),
              ),
          ]),
          ),
        ),
      ),
    );
  }

  Widget _buildChildSelector(BuildContext context) {
    final children = context.read<ParentProvider>().children;
    final safeIdx  = _childIndex.clamp(0, children.length - 1);
    return GestureDetector(
      onTap: () => _showChildPicker(context, children),
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.20),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Text(children[safeIdx].fullName, style: _font(const TextStyle(
              color: _white, fontSize: 13, fontWeight: FontWeight.w700))),
          const SizedBox(width: 6),
          const Icon(Icons.expand_more_rounded, color: _white, size: 16),
        ]),
      ),
    );
  }

  void _showChildPicker(BuildContext context, List<ChildModel> children) {
    showModalBottomSheet(
      context: context,
      useRootNavigator: true,
      backgroundColor: _white,
      shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (_) => Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            margin: const EdgeInsets.symmetric(vertical: 12),
            width: 40, height: 4,
            decoration: BoxDecoration(
                color: Colors.grey.shade300,
                borderRadius: BorderRadius.circular(2)),
          ),
          ...children.asMap().entries.map((e) => ListTile(
            title: Text(e.value.fullName, style: _font(TextStyle(
              color: _childIndex == e.key ? _primary : _text,
              fontWeight: _childIndex == e.key
                  ? FontWeight.w700 : FontWeight.w500,
            ))),
            trailing: _childIndex == e.key
                ? const Icon(Icons.check_rounded, color: _primary)
                : null,
            onTap: () {
              setState(() {
                _childIndex  = e.key;
                _periodIndex = 0;
                _school = null;
                _univ   = null;
              });
              Navigator.pop(context);
              _load();
            },
          )),
          const SizedBox(height: 16),
        ],
      ),
    );
  }

  // ── Corps ────────────────────────────────────────────────────
  Widget _buildBody(BuildContext context, ChildModel? child,
      List<PeriodAvg> periods, bool isUniv) {
    final prov = context.read<ParentProvider>();

    // Attendre que le provider finisse de charger les enfants
    if (prov.isLoading && child == null) {
      return const Center(child: CircularProgressIndicator(color: _primary));
    }
    if (child == null || periods.isEmpty) {
      return Center(child: Text(
          _t('Aucune donnée disponible', 'لا توجد بيانات', 'No data available'),
          style: _font(const TextStyle(color: _sub, fontSize: 14))));
    }
    if (_loading) {
      return const Center(child: CircularProgressIndicator(color: _primary));
    }
    if (_error != null) {
      return Center(child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          const Icon(Icons.cloud_off_rounded, color: _sub, size: 40),
          const SizedBox(height: 12),
          Text(_error!.replaceFirst('Exception: ', ''),
              style: _font(const TextStyle(color: _sub, fontSize: 13)),
              textAlign: TextAlign.center),
          const SizedBox(height: 16),
          GestureDetector(
            onTap: _load,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
              decoration: BoxDecoration(
                  color: _primary, borderRadius: BorderRadius.circular(10)),
              child: Text(_t('Réessayer', 'إعادة المحاولة', 'Retry'),
                  style: _font(const TextStyle(
                      color: _white, fontSize: 13, fontWeight: FontWeight.w700))),
            ),
          ),
        ]),
      ));
    }
    // Vérifie que les bonnes données sont disponibles pour le type d'élève
    if (isUniv && _univ == null) {
      return const Center(child: CircularProgressIndicator(color: _primary));
    }
    if (!isUniv && _school == null) {
      return const Center(child: CircularProgressIndicator(color: _primary));
    }

    return isUniv ? _buildUnivLayout(child) : _buildSchoolLayout(child);
  }

  // ════════════════════════════════════════════════════════════════
  // ÉCOLE — Bulletin
  // ════════════════════════════════════════════════════════════════

  Widget _buildSchoolLayout(ChildModel child) {
    final b = _school!;
    return Column(children: [
      _buildSchoolInfoCard(child, b),
      Expanded(child: _buildSchoolTable(b)),
      _buildSchoolSummaryBar(b),
    ]);
  }

  // ── Carte info élève (style web) ──────────────────────────────
  Widget _buildSchoolInfoCard(ChildModel child, _SchoolBulletin b) {
    final schoolName = b.schoolName ?? child.schoolName ?? '';
    final year       = b.academicYear ?? '';
    final name       = b.studentName.isNotEmpty ? b.studentName : child.fullName;
    final cls        = b.className.isNotEmpty ? b.className : child.className;
    final cycle      = b.cycle ?? child.schoolCycle;
    final level      = b.level ?? child.levelName;
    final period     = b.periodName;

    Widget row(String label, String value) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(children: [
        SizedBox(
          width: 100,
          child: Text(label, style: _font(const TextStyle(
              color: _sub, fontSize: 11, fontWeight: FontWeight.w600))),
        ),
        Expanded(child: Text(value, style: _font(const TextStyle(
            color: _text, fontSize: 11, fontWeight: FontWeight.w700)),
            overflow: TextOverflow.ellipsis)),
      ]),
    );

    return Container(
      color: _white,
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        if (schoolName.isNotEmpty)
          Text(schoolName, style: _font(const TextStyle(
              color: _text, fontSize: 13, fontWeight: FontWeight.w800))),
        if (year.isNotEmpty)
          Text(_t('Année : $year', 'السنة : $year', 'Year: $year'),
              style: _font(const TextStyle(color: _sub, fontSize: 11))),
        const SizedBox(height: 8),
        row(_t('Élève', 'التلميذ', 'Student'), name),
        row(_t('Classe', 'القسم', 'Class'), cls),
        if (cycle.isNotEmpty) row(_t('Cycle', 'الطور', 'Cycle'), cycle),
        if (level.isNotEmpty) row(_t('Niveau', 'المستوى', 'Level'), level),
        if (period.isNotEmpty) row(_t('Période', 'الفترة', 'Period'), period),
      ]),
    );
  }

  // ── Tableau des notes (style web) ─────────────────────────────
  Widget _buildSchoolTable(_SchoolBulletin b) {
    if (b.lines.isEmpty) {
      return _emptyCard(_t('Aucune note disponible', 'لا نتائج', 'No grades'));
    }

    final showT2   = b.hasTest2;
    final showT3   = b.hasTest3;
    final showExam = b.lines.any((l) => l.exam != null);
    final showTAvg = b.lines.any((l) => l.testAverage != null);

    return LayoutBuilder(builder: (context, constraints) {
      final scale  = Responsive.fontScale(context);
      final availW = constraints.maxWidth;

      // Colonnes: Matière(35%) | Coef(8%) | Test1(?) | [Test2] | [Test3] | [Exam] | [MoyTests] | MoyMatière(18%)
      final extraCols = (showT2 ? 1 : 0) + (showT3 ? 1 : 0) +
                        (showExam ? 1 : 0) + (showTAvg ? 1 : 0);
      final baseCols  = 3 + extraCols; // Matière + Coef + Test1 + extras + MoyMatière
      final nameW  = availW * 0.34;
      final coefW  = availW * 0.08;
      final avgW   = availW * 0.18;
      final restW  = availW - nameW - coefW - avgW;
      final colW   = baseCols > 1 ? restW / (baseCols - 2) : restW;

      const headBg = Color(0xFFE8EDF5);

      Widget th(String txt, double w, {TextAlign ta = TextAlign.center}) =>
          Container(
            width: w, color: headBg,
            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 10),
            child: Text(txt, style: _font(TextStyle(
                color: _text, fontSize: 10 * scale, fontWeight: FontWeight.w700)),
                textAlign: ta, maxLines: 2, overflow: TextOverflow.ellipsis),
          );

      Widget td(Widget child, double w, {Color bg = _white}) =>
          Container(
            width: w, color: bg,
            height: 48 * scale,
            padding: const EdgeInsets.symmetric(horizontal: 4),
            alignment: Alignment.center,
            child: child,
          );

      Widget numCell(double? v, double w, {Color bg = _white}) =>
          td(Text(v != null ? v.toStringAsFixed(2) : '—',
              style: _font(TextStyle(color: _sub, fontSize: 11 * scale))),
              w, bg: bg);

      final rows = <Widget>[];

      // En-tête
      rows.add(Row(children: [
        th(_t('MATIÈRE', 'المادة', 'SUBJECT'), nameW, ta: TextAlign.left),
        th(_t('COEF', 'م', 'COEF'), coefW),
        th(_t('TEST 1', 'اخت 1', 'TEST 1'), colW),
        if (showT2) th(_t('TEST 2', 'اخت 2', 'TEST 2'), colW),
        if (showT3) th(_t('TEST 3', 'اخت 3', 'TEST 3'), colW),
        if (showExam) th(_t('EXAMEN', 'الفرض', 'EXAM'), colW),
        if (showTAvg) th(_t('MOY. TESTS', 'متوسط', 'AVG TESTS'), colW),
        th(_t('MOY. MATIÈRE', 'مت. المادة', 'SUBJECT AVG'), avgW),
      ]));
      rows.add(Divider(height: 1, thickness: 1, color: _border));

      for (int i = 0; i < b.lines.length; i++) {
        final line  = b.lines[i];
        final avg   = line.average;
        final color = avg != null ? _gradeColor(avg) : _sub;
        final rowBg = i.isOdd ? const Color(0xFFF8FAFB) : _white;

        rows.add(Row(children: [
          Container(
            width: nameW, color: rowBg, height: 48 * scale,
            padding: const EdgeInsets.symmetric(horizontal: 8),
            alignment: Alignment.centerLeft,
            child: Text(line.subject,
                style: _font(TextStyle(
                    color: _text, fontSize: 11 * scale, fontWeight: FontWeight.w500)),
                overflow: TextOverflow.ellipsis),
          ),
          td(Text('${line.coefficient}',
              style: _font(TextStyle(color: _sub, fontSize: 11 * scale))), coefW, bg: rowBg),
          numCell(line.test1, colW, bg: rowBg),
          if (showT2) numCell(line.test2, colW, bg: rowBg),
          if (showT3) numCell(line.test3, colW, bg: rowBg),
          if (showExam) numCell(line.exam, colW, bg: rowBg),
          if (showTAvg) numCell(line.testAverage, colW, bg: rowBg),
          // Moyenne matière — en gras coloré
          td(avg != null
              ? Text(avg.toStringAsFixed(2), style: _font(TextStyle(
                  color: color, fontSize: 12 * scale, fontWeight: FontWeight.w800)))
              : Text('—', style: _font(TextStyle(color: _sub, fontSize: 11 * scale))),
              avgW, bg: rowBg),
        ]));
        rows.add(Divider(height: 1, thickness: 1, color: _border));
      }

      return RefreshIndicator(
        color: _primary,
        onRefresh: _load,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: rows),
        ),
      );
    });
  }

  // ── Barre résumé bas (style web) ──────────────────────────────
  Widget _buildSchoolSummaryBar(_SchoolBulletin b) {
    final avg    = b.generalAverage;
    final color  = avg != null ? _gradeColor(avg) : _sub;
    final rank   = b.rank;
    final size   = b.classSize;
    final abs    = b.absences;
    final status = b.status;

    Widget item(String label, String value, {Color? valueColor}) => Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(label, style: _font(const TextStyle(
            color: _sub, fontSize: 9, fontWeight: FontWeight.w700,
            letterSpacing: 0.5))),
        const SizedBox(height: 4),
        Text(value, style: _font(TextStyle(
            color: valueColor ?? _text, fontSize: 14, fontWeight: FontWeight.w800))),
      ],
    );

    return Container(
      color: _white,
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 14),
      child: Row(children: [
        item(_t('MOYENNE GÉNÉRALE', 'المعدل العام', 'GENERAL AVG'),
            avg != null ? '${avg.toStringAsFixed(2)} / 20' : '— / 20',
            valueColor: color),
        const SizedBox(width: 20),
        item(_t('RANG', 'الرتبة', 'RANK'),
            rank != null ? '$rank/${size ?? 0}' : '—'),
        const SizedBox(width: 20),
        item(_t('ABSENCES', 'الغيابات', 'ABSENCES'),
            abs != null ? '$abs' : '0'),
        const Spacer(),
        if (status != null)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(
              color: _statusColor(status).withValues(alpha: 0.10),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: _statusColor(status).withValues(alpha: 0.30)),
            ),
            child: Text(_statusLabel(status, _lang), style: _font(TextStyle(
                color: _statusColor(status), fontSize: 12, fontWeight: FontWeight.w700))),
          ),
      ]),
    );
  }

  // ════════════════════════════════════════════════════════════════
  // UNIVERSITÉ — Relevé
  // ════════════════════════════════════════════════════════════════

  Widget _buildUnivLayout(ChildModel child) {
    final b = _univ!;
    return Column(children: [
      _buildUnivInfoCard(child, b),
      Expanded(child: _buildUnivTable(b)),
    ]);
  }

  Widget _buildUnivSemesterSummary(_UnivBulletin b, [double scale = 1.0]) {
    final avg    = b.generalAverage;
    final status = b.status;
    final credits      = b.credits;

    // N'afficher que si au moins une donnée est disponible
    if (avg == null && credits == null) return const SizedBox.shrink();

    const rowBg    = Color(0xFFD0D0D0);
    const cellBg   = Color(0xFFE8E8E8);

    Widget cell(String text, {bool bold = false, Color? color, TextAlign align = TextAlign.center}) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
        color: cellBg,
        child: Text(text,
          textAlign: align,
          style: _font(TextStyle(
            fontSize: 12 * scale,
            fontWeight: bold ? FontWeight.w800 : FontWeight.w600,
            color: color ?? _text,
          )),
        ),
      );
    }

    Widget labelCell(String text) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
        color: rowBg,
        child: Text(text,
          style: _font(TextStyle(
            fontSize: 12 * scale, fontWeight: FontWeight.w800, color: _text,
          )),
        ),
      );
    }

    final statusLabel = status != null ? _statusLabel(status, _lang) : '';
    final statusColor = status != null ? _statusColor(status) : _sub;
    final avgLabel    = avg != null ? avg.toStringAsFixed(2) : '—';
    final creditLabel = credits != null ? credits.toStringAsFixed(1) : '—';

    const headBg = Color(0xFF1A2340);

    Widget headCell(String text) => Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 9),
      color: headBg,
      child: Text(text,
        textAlign: TextAlign.center,
        style: _font(TextStyle(
          fontSize: 10 * scale, fontWeight: FontWeight.w700, color: Colors.white,
        )),
      ),
    );

    return Container(
      margin: const EdgeInsets.fromLTRB(12, 0, 12, 4),
      decoration: BoxDecoration(
        border: Border.all(color: const Color(0xFFAAAAAA), width: 0.8),
        borderRadius: BorderRadius.circular(6),
      ),
      clipBehavior: Clip.hardEdge,
      child: Table(
        columnWidths: const {
          0: FlexColumnWidth(3),
          1: FlexColumnWidth(1.2),
          2: FlexColumnWidth(1.2),
          3: FlexColumnWidth(1.5),
        },
        border: TableBorder(
          horizontalInside: BorderSide(color: const Color(0xFFAAAAAA), width: 0.8),
          verticalInside:   BorderSide(color: const Color(0xFFAAAAAA), width: 0.8),
        ),
        children: [
          // En-tête
          TableRow(children: [
            headCell('—'),
            headCell(_t('Note', 'النقطة', 'Note')),
            headCell(_t('Crédit', 'الرصيد', 'Crédit')),
            headCell(_t('Statut', 'القرار', 'Statut')),
          ]),
          // Ligne unique : Moyenne du semestre
          TableRow(children: [
            labelCell(_t('Moyenne du semestre / 20', 'معدل الفصل / 20', 'Semester avg / 20')),
            cell(avgLabel, bold: true, color: avg != null ? _gradeColor(avg) : _sub),
            cell(creditLabel, bold: true),
            cell(statusLabel, bold: true, color: statusColor),
          ]),
        ],
      ),
    );
  }

  Widget _buildUnivInfoCard(ChildModel child, _UnivBulletin b) {
    final name      = b.studentName.isNotEmpty ? b.studentName : child.fullName;
    final matricule = b.matricule ?? '—';
    final nni       = b.nni ?? '—';

    // Date et lieu de naissance combinés
    final birthParts = <String>[
      if (b.birthDate?.isNotEmpty == true)   b.birthDate!,
      if (b.birthPlace?.isNotEmpty == true)  b.birthPlace!,
    ];
    final birthInfo = birthParts.isNotEmpty ? birthParts.join('  ') : '—';

    // Filière : filiere > specialty > department > child.specialty
    final filiere = (b.filiere?.isNotEmpty == true ? b.filiere
        : b.specialty?.isNotEmpty == true ? b.specialty
        : b.department?.isNotEmpty == true ? b.department
        : child.specialty ?? child.department) ?? '—';

    return Container(
      color: _white,
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _univRow(_t('Nom et prénom', 'الاسم واللقب', 'Full name'), name),
        const SizedBox(height: 6),
        // Ligne : date/lieu de naissance
        _univRow(
          _t('Date et lieu de Naissance', 'تاريخ ومكان الميلاد', 'Date & place of birth'),
          birthInfo,
        ),
        const SizedBox(height: 6),
        // Ligne : numéro d'inscription + NNI
        Row(children: [
          Expanded(child: _univRow(
            _t("Numéro d'inscription", 'رقم التسجيل', 'Registration No.'),
            matricule,
          )),
          const SizedBox(width: 8),
          _univRow('NNI', nni),
        ]),
        const SizedBox(height: 6),
        _univRow(_t('Filière', 'الشعبة', 'Field of study'), filiere),
      ]),
    );
  }

  Widget _univRow(String label, String value) {
    return RichText(
      text: TextSpan(children: [
        TextSpan(text: '$label :  ', style: _font(const TextStyle(
            color: _text, fontSize: 12, fontWeight: FontWeight.w700))),
        TextSpan(text: value, style: _font(const TextStyle(
            color: _text, fontSize: 12, fontWeight: FontWeight.w500))),
      ]),
    );
  }

  Widget _buildUnivTable(_UnivBulletin b) {
    if (b.modules.isEmpty) {
      return Center(child: Text(
          _t('Aucun module disponible', 'لا توجد وحدات', 'No modules'),
          style: _font(const TextStyle(color: _sub, fontSize: 13))));
    }

    const modBg  = Color(0xFFDDE1E7);
    const headBg = Color(0xFF1A2340);
    final scale  = Responsive.fontScale(context);
    // Proportions : Libellé 28% | CC 11% | CF 11% | NR 13% | NF 12% | Crédit 10% | Décision 15%
    final ratios = [0.28, 0.11, 0.11, 0.13, 0.12, 0.10, 0.15];
    final availW = MediaQuery.of(context).size.width;
    final cw     = ratios.map((r) => availW * r).toList();
    final totalW = availW;

    Widget tc(String txt, double w, {
      Color bg = _white,
      Color fg = _text,
      FontWeight fw = FontWeight.w500,
      double fs = 11,
      TextAlign ta = TextAlign.center,
    }) {
      return Container(
        width: w, color: bg,
        padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 8),
        child: Text(txt,
            style: _font(TextStyle(color: fg, fontSize: fs * scale, fontWeight: fw)),
            textAlign: ta, maxLines: 2, overflow: TextOverflow.ellipsis),
      );
    }

    Widget sc(String? status, double w, {Color bg = _white}) {
      return Container(
        width: w, color: bg,
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 6),
        child: FittedBox(
          fit: BoxFit.scaleDown,
          alignment: Alignment.center,
          child: _statusBadge(status),
        ),
      );
    }

    final rows = <Widget>[];

    // Header
    rows.add(Container(
      color: headBg,
      child: Row(children: [
        tc(_t('Libellé de la Matière', 'اسم المادة', 'Subject'),
           cw[0], bg: headBg, fg: _white, fw: FontWeight.w700, fs: 10,
           ta: TextAlign.left),
        tc(_t('Contrôle\nContinu', 'التحكم\nالمستمر', 'Ctrl\nCont.'),
           cw[1], bg: headBg, fg: _white, fw: FontWeight.w700, fs: 10),
        tc(_t('Contrôle\nFinal', 'الفرض\nالنهائي', 'Ctrl\nFinal'),
           cw[2], bg: headBg, fg: _white, fw: FontWeight.w700, fs: 10),
        tc(_t('Note\nRattrapage', 'الاستدراك', 'Rattrapage'),
           cw[3], bg: headBg, fg: _white, fw: FontWeight.w700, fs: 10),
        tc(_t('Note\nFinale', 'النتيجة', 'Note\nFinale'),
           cw[4], bg: headBg, fg: _white, fw: FontWeight.w700, fs: 10),
        tc(_t('Crédit', 'الرصيد', 'Credit'),
           cw[5], bg: headBg, fg: _white, fw: FontWeight.w700, fs: 10),
        tc(_t('Décisions', 'القرار', 'Decision'),
           cw[6], bg: headBg, fg: _white, fw: FontWeight.w700, fs: 10),
      ]),
    ));

    for (final mod in b.modules) {
      final modAvg    = mod.moduleAverage;
      final modCredit = mod.moduleCredit;
      final modColor  = modAvg != null ? _gradeColor(modAvg) : _sub;

      // Module row (gray)
      rows.add(Container(
        color: modBg,
        child: Row(children: [
          tc(mod.moduleName, cw[0], bg: modBg, fg: _text,
             fw: FontWeight.w800, fs: 12, ta: TextAlign.left),
          tc('', cw[1], bg: modBg),
          tc('', cw[2], bg: modBg),
          tc('', cw[3], bg: modBg),
          tc(modAvg != null ? modAvg.toStringAsFixed(2) : '—',
             cw[4], bg: modBg, fg: modColor, fw: FontWeight.w800, fs: 12),
          tc(modCredit != null ? modCredit.toStringAsFixed(0) : '—',
             cw[5], bg: modBg, fw: FontWeight.w800, fs: 12),
          sc(mod.status, cw[6], bg: modBg),
        ]),
      ));

      // Subject rows
      for (int i = 0; i < mod.subjects.length; i++) {
        final s      = mod.subjects[i];
        final avg    = s.average;
        final avgClr = avg != null ? _gradeColor(avg) : _sub;
        rows.add(Container(
          color: _white,
          child: Row(children: [
            tc(s.subjectName, cw[0], ta: TextAlign.left,
               fw: FontWeight.w600, fs: 11),
            tc(s.devoir != null ? s.devoir!.toStringAsFixed(2) : '—', cw[1]),
            tc(s.compos != null ? s.compos!.toStringAsFixed(2) : '—', cw[2]),
            tc(s.noteRattrapage != null
               ? s.noteRattrapage!.toStringAsFixed(2) : '—', cw[3]),
            tc(avg != null ? avg.toStringAsFixed(2) : '—',
               cw[4], fg: avgClr, fw: FontWeight.w700),
            tc(s.credit != null ? s.credit!.toStringAsFixed(0) : '—', cw[5]),
            sc(s.status, cw[6]),
          ]),
        ));
        if (i < mod.subjects.length - 1) {
          rows.add(Divider(height: 1, thickness: 1, color: _border));
        }
      }
    }

    // Résumé semestre à la fin du scroll vertical
    rows.add(const SizedBox(height: 12));
    rows.add(SizedBox(width: totalW, child: _buildUnivSemesterSummary(b, scale)));
    // Padding bas = hauteur navbar + safe area pour ne pas être caché
    rows.add(SizedBox(height: MediaQuery.of(context).padding.bottom + 90));

    return Center(
      child: SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: SizedBox(
        width: totalW,
        child: RefreshIndicator(
          color: _primary,
          onRefresh: _load,
          child: SingleChildScrollView(
            scrollDirection: Axis.vertical,
            physics: const AlwaysScrollableScrollPhysics(),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: rows,
            ),
          ),
        ),
      ),
      ),
    );
  }

  // ── Widgets partagés ─────────────────────────────────────────

  // Bande info compacte (avatar + nom + sous-titre + badge période)

  // Barre résumé épinglée en bas
  Widget _emptyCard(String msg) {
    return Container(
      margin: const EdgeInsets.all(12),
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
          color: _white, borderRadius: BorderRadius.circular(16)),
      child: Center(child: Text(msg,
          style: _font(const TextStyle(color: _sub, fontSize: 13)))),
    );
  }

  Widget _statusBadge(String? status) {
    if (status == null) return const SizedBox.shrink();
    final color = _statusColor(status);
    final label = _statusLabel(status, _lang);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.10),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: color.withValues(alpha: 0.30)),
      ),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Container(width: 6, height: 6,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
        const SizedBox(width: 5),
        Text(label, style: _font(TextStyle(
            color: color, fontSize: 11, fontWeight: FontWeight.w700))),
      ]),
    );
  }

}
