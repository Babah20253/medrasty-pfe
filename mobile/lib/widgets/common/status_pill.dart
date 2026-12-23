import 'package:flutter/material.dart';
import '../../models/models.dart';
import '../../theme/app_colors.dart';
import '../../theme/app_typography.dart';

class StatusPill extends StatelessWidget {
  final TicketStatus status;

  const StatusPill({super.key, required this.status});

  Color get _color {
    switch (status) {
      case TicketStatus.unread: return AppColors.error;
      case TicketStatus.read: return AppColors.warning;
      case TicketStatus.resolved: return AppColors.success;
      case TicketStatus.closed: return AppColors.neutral500;
    }
  }

  Color get _bgColor {
    switch (status) {
      case TicketStatus.unread: return AppColors.errorSoft;
      case TicketStatus.read: return AppColors.warningSoft;
      case TicketStatus.resolved: return AppColors.successSoft;
      case TicketStatus.closed: return AppColors.neutral100;
    }
  }

  String get _label {
    switch (status) {
      case TicketStatus.unread: return 'Non lu';
      case TicketStatus.read: return 'Lu';
      case TicketStatus.resolved: return 'Résolu';
      case TicketStatus.closed: return 'Fermé';
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
      decoration: BoxDecoration(
        color: _bgColor,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 6,
            height: 6,
            decoration: BoxDecoration(color: _color, shape: BoxShape.circle),
          ),
          const SizedBox(width: 5),
          Text(
            _label,
            style: AppTypography.textTheme.labelSmall?.copyWith(
              color: _color,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}

class TicketTypeBadge extends StatelessWidget {
  final TicketType type;

  const TicketTypeBadge({super.key, required this.type});

  Color get _color {
    switch (type) {
      case TicketType.note: return AppColors.primary;
      case TicketType.absence: return AppColors.warning;
      case TicketType.document: return AppColors.secondary;
      case TicketType.complaint: return AppColors.error;
      case TicketType.suggestion: return AppColors.success;
      case TicketType.other: return AppColors.neutral500;
    }
  }

  String get _label {
    switch (type) {
      case TicketType.note: return 'Note';
      case TicketType.absence: return 'Absence';
      case TicketType.document: return 'Document';
      case TicketType.complaint: return 'Plainte';
      case TicketType.suggestion: return 'Suggestion';
      case TicketType.other: return 'Autre';
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: _color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        _label,
        style: AppTypography.textTheme.labelSmall?.copyWith(
          color: _color,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}

class AbsenceStatusPill extends StatelessWidget {
  final AbsenceStatus status;

  const AbsenceStatusPill({super.key, required this.status});

  Color get _color {
    switch (status) {
      case AbsenceStatus.absent: return AppColors.error;
      case AbsenceStatus.late: return AppColors.warning;
      case AbsenceStatus.justified: return AppColors.success;
    }
  }

  Color get _bgColor {
    switch (status) {
      case AbsenceStatus.absent: return AppColors.errorSoft;
      case AbsenceStatus.late: return AppColors.warningSoft;
      case AbsenceStatus.justified: return AppColors.successSoft;
    }
  }

  String get _label {
    switch (status) {
      case AbsenceStatus.absent: return 'Absent';
      case AbsenceStatus.late: return 'Retard';
      case AbsenceStatus.justified: return 'Justifié';
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
      decoration: BoxDecoration(
        color: _bgColor,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        _label,
        style: AppTypography.textTheme.labelSmall?.copyWith(
          color: _color,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}
