import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../models/models.dart';
import '../services/api_service.dart';

class AuthProvider extends ChangeNotifier {
  static const _storage = FlutterSecureStorage();

  AppUser? _currentUser;
  bool _isLoading = false;
  String? _errorMessage;

  AppUser? get currentUser  => _currentUser;
  bool get isLoading        => _isLoading;
  bool get isAuthenticated  => _currentUser != null;
  String? get errorMessage  => _errorMessage;

  // Appelé au démarrage — restaure la session si un token valide existe
  Future<void> tryAutoLogin() async {
    final token = await _storage.read(key: 'access');
    if (token == null) return;
    try {
      final profile = await ApiService.getProfile(token);
      _currentUser = AppUser.fromJson(profile);
      notifyListeners();
    } catch (_) {
      await _storage.deleteAll();
    }
  }

  Future<bool> login(String phone, String password) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      // 1. Login → tokens + role
      final data = await ApiService.login(phone.trim(), password);
      final accessToken  = data['access']  as String;
      final refreshToken = data['refresh'] as String;

      // 2. Sauvegarder les tokens
      await _storage.write(key: 'access',  value: accessToken);
      await _storage.write(key: 'refresh', value: refreshToken);

      // 3. Récupérer le profil complet
      final profile = await ApiService.getProfile(accessToken);
      _currentUser = AppUser.fromJson(profile);

      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _errorMessage = e.toString().contains('Identifiants')
          ? 'Identifiant ou mot de passe incorrect.'
          : 'Connexion impossible. Vérifiez votre réseau.';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  // Recharge le profil depuis le backend (appelé au pull-to-refresh)
  Future<void> refreshProfile() async {
    final token = await _storage.read(key: 'access');
    if (token == null) return;
    try {
      final profile = await ApiService.getProfile(token);
      _currentUser = AppUser.fromJson(profile);
      notifyListeners();
    } catch (_) {
      // Token expiré ou réseau coupé → on garde l'ancien profil
    }
  }

  Future<void> logout() async {
    await _storage.deleteAll();
    _currentUser = null;
    _errorMessage = null;
    notifyListeners();
  }

  void updateUserPhoto(String? url) {
    if (_currentUser == null) return;
    _currentUser = AppUser(
      id: _currentUser!.id, fullName: _currentUser!.fullName,
      phone: _currentUser!.phone, photoUrl: url,
      role: _currentUser!.role, schoolName: _currentUser!.schoolName,
      schoolId: _currentUser!.schoolId, schoolType: _currentUser!.schoolType,
      schoolLogo: _currentUser!.schoolLogo, subjectName: _currentUser!.subjectName,
    );
    notifyListeners();
  }

  void updateUserPhone(String phone) {
    if (_currentUser == null) return;
    _currentUser = AppUser(
      id: _currentUser!.id, fullName: _currentUser!.fullName,
      phone: phone, photoUrl: _currentUser!.photoUrl,
      role: _currentUser!.role, schoolName: _currentUser!.schoolName,
      schoolId: _currentUser!.schoolId, schoolType: _currentUser!.schoolType,
      schoolLogo: _currentUser!.schoolLogo, subjectName: _currentUser!.subjectName,
    );
    notifyListeners();
  }

  String get homeRoute {
    if (_currentUser?.schoolType == 'university') return '/parent/universite';
    return '/parent';
  }
}
