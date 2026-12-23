from django.contrib import admin

from operations.models import Absence, Grade, Incident, ReportCard, ReportCardLine, SubjectCoefficient, UniversityReportCard, UniversityReportCardLine, UniversityReportCardModule


@admin.register(Grade)
class GradeAdmin(admin.ModelAdmin):
    list_display = ('student', 'subject', 'academic_year', 'period', 'type', 'test_number', 'value', 'entered_by', 'created_at')
    list_filter = ('type', 'test_number', 'academic_year', 'period', 'subject')
    search_fields = ('student__full_name', 'student__registration_number')


@admin.register(SubjectCoefficient)
class SubjectCoefficientAdmin(admin.ModelAdmin):
    list_display = ('subject', 'level', 'academic_year', 'coefficient')
    list_filter = ('level', 'academic_year')


@admin.register(Absence)
class AbsenceAdmin(admin.ModelAdmin):
    list_display = ('student', 'date', 'is_justified', 'recorded_by', 'created_at')
    list_filter = ('is_justified', 'date')
    search_fields = ('student__full_name',)


@admin.register(Incident)
class IncidentAdmin(admin.ModelAdmin):
    list_display = ('student', 'title', 'severity', 'date', 'recorded_by', 'created_at')
    list_filter = ('severity', 'date')
    search_fields = ('student__full_name', 'title')


@admin.register(ReportCard)
class ReportCardAdmin(admin.ModelAdmin):
    list_display = ('student', 'academic_year', 'period', 'class_name', 'general_average', 'status', 'is_complete', 'generated_at')
    list_filter = ('academic_year', 'period', 'is_complete')
    search_fields = ('student__full_name', 'class_name')


@admin.register(ReportCardLine)
class ReportCardLineAdmin(admin.ModelAdmin):
    list_display = ('report_card', 'subject', 'coefficient', 'test_average', 'subject_average', 'status')
    list_filter = ('subject',)


@admin.register(UniversityReportCard)
class UniversityReportCardAdmin(admin.ModelAdmin):
    list_display = ('student', 'academic_year', 'period', 'department_name', 'specialty_name', 'level_name', 'general_average', 'status', 'is_complete', 'generated_at')
    list_filter = ('academic_year', 'period', 'is_complete')
    search_fields = ('student__full_name', 'department_name', 'specialty_name')


@admin.register(UniversityReportCardModule)
class UniversityReportCardModuleAdmin(admin.ModelAdmin):
    list_display = ('report_card', 'module_name', 'module_average', 'status')


@admin.register(UniversityReportCardLine)
class UniversityReportCardLineAdmin(admin.ModelAdmin):
    list_display = ('module', 'subject_name', 'coefficient', 'devoir', 'compos', 'subject_average', 'status')
