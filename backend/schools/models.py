from django.db import models
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone


class School(models.Model):
	class SchoolType(models.TextChoices):
		UNIVERSITY = 'university', 'University'
		SCHOOL = 'school', 'School'

	name = models.CharField(max_length=255)
	code = models.CharField(max_length=50, unique=True)
	address = models.TextField()
	phone = models.CharField(max_length=20, blank=True, null=True)
	logo = models.ImageField(upload_to='schools/logos/', blank=True, null=True)
	school_type = models.CharField(max_length=20, choices=SchoolType.choices, default=SchoolType.SCHOOL)
	is_active = models.BooleanField(default=True)
	created_at = models.DateTimeField(auto_now_add=True)
	updated_at = models.DateTimeField(auto_now=True)

	class Meta:
		db_table = 'schools'
		constraints = [
			models.UniqueConstraint(fields=['name'], name='unique_school_name'),
		]

	def __str__(self):
		return f'{self.name} ({self.code})'

	def deactivate(self):
		"""Désactiver l'école et tous ses directeurs."""
		if not self.is_active:
			return
		self.is_active = False
		self.save(update_fields=['is_active'])
		# Désactiver tous les directeurs associés
		from accounts.models import User
		directors = User.objects.filter(director_profile__school=self, is_active=True)
		directors.update(is_active=False)

	def delete(self, *args, **kwargs):
		"""Supprimer l'école et tous ses directeurs."""
		from accounts.models import User
		# Supprimer les utilisateurs directeurs associés
		User.objects.filter(director_profile__school=self).delete()
		super().delete(*args, **kwargs)


class SchoolDocument(models.Model):
	class DocumentType(models.TextChoices):
		ACCREDITATION = 'accreditation', 'Accréditation'
		LICENSE = 'autorisation', 'Autorisation d\'ouverture'
		OFFICIAL_LETTER = 'courrier_officiel', 'Courrier officiel'
		CONVENTION = 'convention', 'Convention'
		REPORT = 'rapport', 'Rapport'
		OTHER = 'other', 'Autre'

	school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='documents')
	document_type = models.CharField(max_length=30, choices=DocumentType.choices)
	label = models.CharField(max_length=255, blank=True, default='')
	file = models.FileField(upload_to='schools/documents/')
	uploaded_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		db_table = 'school_documents'


@receiver(post_save, sender=School)
def create_default_academic_year_for_school(sender, instance, created, **kwargs):
	"""Initialize academic years for a new institution using realtime calendar rules."""
	if not created or kwargs.get('raw'):  # raw : import loaddata
		return

	from academics.services import sync_school_academic_year

	sync_school_academic_year(instance)
