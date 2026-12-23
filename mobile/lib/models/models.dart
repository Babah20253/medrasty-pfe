enum UserRole { parent, superAdmin }

enum TicketStatus { unread, read, resolved, closed }

enum TicketType { note, absence, document, complaint, suggestion, other }

enum AbsenceStatus { absent, late, justified }

UserRole roleFromString(String value) {
  switch (value) {
    case 'superadmin': return UserRole.superAdmin;
    default:           return UserRole.parent;
  }
}

class AppUser {
  final String id;
  final String fullName;
  final String phone;
  final String? photoUrl;
  final UserRole role;
  final String schoolName;
  final int schoolId;
  final String schoolType;
  final String? schoolLogo;
  final String? subjectName;

  const AppUser({
    required this.id,
    required this.fullName,
    required this.phone,
    this.photoUrl,
    required this.role,
    required this.schoolName,
    this.schoolId = 0,
    this.schoolType = 'school',
    this.schoolLogo,
    this.subjectName,
  });

  factory AppUser.fromJson(Map<String, dynamic> json) => AppUser(
    id:          json['id'].toString(),
    fullName:    json['full_name']   ?? '',
    phone:       json['phone']       ?? '',
    photoUrl:    json['profile_photo'],
    role:        roleFromString(json['role'] ?? ''),
    schoolName:  json['school_name'] ?? '',
    schoolId:    json['school_id']   ?? 0,
    schoolType:  json['school_type'] ?? 'school',
    schoolLogo:  json['school_logo'],
  );

  String get initials {
    final parts = fullName.trim().split(' ');
    if (parts.length >= 2) return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
    return fullName.isNotEmpty ? fullName[0].toUpperCase() : '?';
  }
}

class Student {
  final String id;
  final String fullName;
  final String className;
  final String cycle;
  final String? parentPhone;
  final String? photoUrl;

  const Student({
    required this.id,
    required this.fullName,
    required this.className,
    required this.cycle,
    this.parentPhone,
    this.photoUrl,
  });

  String get initials {
    final parts = fullName.trim().split(' ');
    if (parts.length >= 2) return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
    return fullName.isNotEmpty ? fullName[0].toUpperCase() : '?';
  }
}

class SubjectGrade {
  final String subjectName;
  final double? homeworkScore;
  final double? examScore;
  final double average;

  const SubjectGrade({
    required this.subjectName,
    this.homeworkScore,
    this.examScore,
    required this.average,
  });
}

class PeriodReport {
  final String periodName;
  final double generalAverage;
  final int rank;
  final int totalStudents;
  final List<SubjectGrade> subjects;

  const PeriodReport({
    required this.periodName,
    required this.generalAverage,
    required this.rank,
    required this.totalStudents,
    required this.subjects,
  });
}

class Ticket {
  final String id;
  final String reference;
  final String subject;
  final TicketType type;
  final TicketStatus status;
  final DateTime createdAt;
  final String parentName;
  final String parentPhone;
  final String studentName;
  final List<TicketMessage> messages;
  final bool isParentBlocked;

  const Ticket({
    required this.id,
    required this.reference,
    required this.subject,
    required this.type,
    required this.status,
    required this.createdAt,
    required this.parentName,
    required this.parentPhone,
    required this.studentName,
    this.messages = const [],
    this.isParentBlocked = false,
  });

  String get typeLabel {
    switch (type) {
      case TicketType.note: return 'Réclamation de note';
      case TicketType.absence: return 'Réclamation d\'absence';
      case TicketType.document: return 'Demande de document';
      case TicketType.complaint: return 'Plainte';
      case TicketType.suggestion: return 'Suggestion';
      case TicketType.other: return 'Autre';
    }
  }

  String get statusLabel {
    switch (status) {
      case TicketStatus.unread: return 'Non lu';
      case TicketStatus.read: return 'Lu';
      case TicketStatus.resolved: return 'Résolu';
      case TicketStatus.closed: return 'Fermé';
    }
  }
}

class TicketMessage {
  final String id;
  final String content;
  final bool isParent;
  final String senderName;
  final DateTime sentAt;

  const TicketMessage({
    required this.id,
    required this.content,
    required this.isParent,
    required this.senderName,
    required this.sentAt,
  });
}

class AppNotification {
  final String id;
  final String title;
  final String body;
  final String type;
  final bool isRead;
  final DateTime createdAt;
  final String? studentName;

  const AppNotification({
    required this.id,
    required this.title,
    required this.body,
    required this.type,
    required this.isRead,
    required this.createdAt,
    this.studentName,
  });
}

class Announcement {
  final String id;
  final String title;
  final String content;
  final DateTime createdAt;
  final String source;

  const Announcement({
    required this.id,
    required this.title,
    required this.content,
    required this.createdAt,
    required this.source,
  });
}

class Absence {
  final String id;
  final Student student;
  final AbsenceStatus status;
  final DateTime dateTime;
  final String? reason;

  const Absence({
    required this.id,
    required this.student,
    required this.status,
    required this.dateTime,
    this.reason,
  });
}

class SchoolClass {
  final String id;
  final String name;
  final int studentCount;
  final String subject;

  const SchoolClass({
    required this.id,
    required this.name,
    required this.studentCount,
    required this.subject,
  });
}

