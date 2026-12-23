from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User


class UserProfilePhotoTests(TestCase):
	def test_user_can_store_profile_photo(self):
		photo = SimpleUploadedFile(
			'profile.jpg',
			b'fake-image-content',
			content_type='image/jpeg',
		)

		user = User.objects.create_user(
			phone='21234567',
			password='secret123',
			role=User.Role.DIRECTOR,
			full_name='Directeur Test',
			profile_photo=photo,
		)

		self.assertTrue(user.profile_photo.name.startswith('profiles/'))


class UserProfilePhotoApiTests(APITestCase):
	def setUp(self):
		self.user = User.objects.create_user(
			phone='21234568',
			password='secret123',
			role=User.Role.DIRECTOR,
			full_name='Directeur API',
		)
		self.client.force_authenticate(self.user)

	def test_user_can_upload_profile_photo(self):
		photo = SimpleUploadedFile('profile.jpg', b'fake-image-content', content_type='image/jpeg')

		response = self.client.patch('/api/accounts/users/photo/', {'profile_photo': photo}, format='multipart')

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.user.refresh_from_db()
		self.assertTrue(self.user.profile_photo.name.startswith('profiles/'))

	def test_user_can_delete_profile_photo(self):
		photo = SimpleUploadedFile('profile.jpg', b'fake-image-content', content_type='image/jpeg')
		self.user.profile_photo = photo
		self.user.save(update_fields=['profile_photo'])

		response = self.client.delete('/api/accounts/users/photo/')

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.user.refresh_from_db()
		self.assertFalse(bool(self.user.profile_photo))
