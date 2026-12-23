import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../services/api_service.dart';

// ── Modèle période ─────────────────────────────────────────────
class PeriodAvg {
  final int    periodId;
  final String periodName;
  final int?   academicYearId;
  final double? average;
  final int?   rank;
  final int?   classSize;

  const PeriodAvg({
    required this.periodId,
    required this.periodName,
    this.academicYearId,
    this.average,
    this.rank,
    this.classSize,
  });

  factory PeriodAvg.fromJson(Map<String, dynamic> j) => PeriodAvg(
    periodId:       j['period_id']       ?? 0,
    periodName:     j['period_name']     ?? '',
    academicYearId: j['academic_year_id'] as int?,
    average:        double.tryParse(j['general_average']?.toString() ?? ''),
    rank:           j['rank']      as int?,
    classSize:      j['class_size'] as int?,
  );
}

// ── Modèle enfant ──────────────────────────────────────────────
class ChildModel {
  final int    id;
  final String fullName;
  final String firstName;
  final String lastName;
  final String schoolType;
  final String className;
  final String levelName;
  final String schoolCycle;
  final int    absencesToday;
  final int    incidentsCount;
  final List<PeriodAvg> periodAverages;
  final String? photoUrl;
  final String? schoolName;
  final String? schoolLogo;
  // Université
  final String? department;
  final String? specialty;
  final String? cycle;
  final String? cycleLevel;

  bool get isPresent => absencesToday == 0;

  PeriodAvg? get latestPeriod =>
      periodAverages.isNotEmpty ? periodAverages.last : null;

  String get initials {
    final p = fullName.trim().split(' ');
    if (p.length >= 2) return '${p[0][0]}${p[1][0]}'.toUpperCase();
    return fullName.isNotEmpty ? fullName[0].toUpperCase() : '?';
  }

  // Compat avec ancien code
  double? get generalAverage => latestPeriod?.average;
  int?    get rank            => latestPeriod?.rank;
  int?    get classSize       => latestPeriod?.classSize;

  const ChildModel({
    required this.id,
    required this.fullName,
    required this.firstName,
    required this.lastName,
    required this.schoolType,
    required this.className,
    required this.levelName,
    required this.schoolCycle,
    required this.absencesToday,
    required this.incidentsCount,
    required this.periodAverages,
    this.photoUrl,
    this.schoolName,
    this.schoolLogo,
    this.department,
    this.specialty,
    this.cycle,
    this.cycleLevel,
  });

  factory ChildModel.fromDashboard(Map<String, dynamic> j) {
    final fn   = j['first_name'] as String? ?? '';
    final ln   = j['last_name']  as String? ?? '';
    final full = j['full_name']  as String? ?? '$fn $ln'.trim();

    final periods = ((j['period_averages'] as List?) ?? [])
        .whereType<Map<String, dynamic>>()
        .map(PeriodAvg.fromJson)
        .toList();

    return ChildModel(
      id:             j['id']             ?? 0,
      fullName:       full,
      firstName:      fn,
      lastName:       ln,
      schoolType:     j['school_type']        ?? 'school',
      className:      j['class_name']         ?? '',
      levelName:      j['cycle_level_name']   ?? j['level_name'] ?? '',
      schoolCycle:    j['cycle_name']         ?? j['school_cycle'] ?? '',
      absencesToday:  j['absences_today']     ?? 0,
      incidentsCount: j['incidents_count']    ?? 0,
      periodAverages: periods,
      photoUrl:       j['profile_photo']?.toString(),
      schoolName:     j['school_name']?.toString(),
      schoolLogo:     j['school_logo']?.toString(),
      department:     j['department_name']?.toString() ?? j['department']?.toString(),
      specialty:      j['specialty_name']?.toString()  ?? j['specialty']?.toString(),
      cycle:          j['cycle_name']?.toString()      ?? j['cycle']?.toString(),
      cycleLevel:     j['cycle_level_name']?.toString() ?? j['cycle_level']?.toString(),
    );
  }
}

// ── Données agrégées du dashboard ──────────────────────────────
class DashboardSummary {
  final int childrenCount;
  final int unreadNotifications;

  const DashboardSummary({
    this.childrenCount       = 0,
    this.unreadNotifications = 0,
  });

  factory DashboardSummary.fromJson(Map<String, dynamic> j) =>
      DashboardSummary(
        childrenCount:       j['children_count']       ?? 0,
        unreadNotifications: j['unread_notifications'] ?? 0,
      );
}

// ── Provider ────────────────────────────────────────────────────
class ParentProvider extends ChangeNotifier {
  static const _storage = FlutterSecureStorage();

  List<ChildModel>  _children  = [];
  DashboardSummary  _summary   = const DashboardSummary();
  bool              _isLoading = false;
  String?           _error;
  // childId → absencesToday au moment de la dernière visite
  final Map<int, int> _seenAbsenceCounts = {};
  int _unreadMessages  = 0;
  int _seenMessageCount = -1;

  List<ChildModel>  get children  => _children;
  DashboardSummary  get summary   => _summary;
  bool              get isLoading => _isLoading;
  String?           get error     => _error;

  /// Retourne le nombre de nouvelles absences depuis la dernière visite.
  int absenceBadge(int childId) {
    final child = _children.where((c) => c.id == childId).firstOrNull;
    if (child == null) return 0;
    final seenCount = _seenAbsenceCounts[childId] ?? -1;
    if (seenCount < 0) return child.absencesToday;          // jamais visité
    return (child.absencesToday - seenCount).clamp(0, 99); // nouvelles seulement
  }

  void markAbsencesSeen(int childId) {
    final child = _children.where((c) => c.id == childId).firstOrNull;
    if (child == null) return;
    _seenAbsenceCounts[childId] = child.absencesToday;
    notifyListeners();
  }

  int get messagesBadge {
    if (_seenMessageCount < 0) return _unreadMessages;
    return (_unreadMessages - _seenMessageCount).clamp(0, 99);
  }

  void markMessagesSeen() {
    _seenMessageCount = _unreadMessages;
    notifyListeners();
  }

  Future<void> load() async {
    _isLoading = true;
    _error     = null;
    notifyListeners();

    try {
      final token = await _storage.read(key: 'access');
      if (token == null) throw Exception('Non connecté');

      final responses = await Future.wait([
        ApiService.getParentDashboard(token),
        ApiService.getMessagingUnreadCount(token).then((v) => v).catchError((_) => 0),
      ]);
      final data = responses[0] as Map<String, dynamic>;
      _unreadMessages = responses[1] as int;

      _summary  = DashboardSummary.fromJson(data);
      _children = ((data['children'] as List?) ?? [])
          .map((e) => ChildModel.fromDashboard(e as Map<String, dynamic>))
          .toList();
    } catch (e) {
      _error = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> refresh() => load();

  void decrementUnread() {
    _summary = DashboardSummary(
      childrenCount:       _summary.childrenCount,
      unreadNotifications: (_summary.unreadNotifications - 1).clamp(0, 9999),
    );
    notifyListeners();
  }

  void clearUnread() {
    _summary = DashboardSummary(
      childrenCount: _summary.childrenCount,
      unreadNotifications: 0,
    );
    notifyListeners();
  }
}
