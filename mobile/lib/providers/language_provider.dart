import 'package:flutter/material.dart';

class LanguageProvider extends ChangeNotifier {
  String _lang = 'fr';
  String get lang => _lang;

  void setLang(String lang) {
    if (_lang == lang) return;
    _lang = lang;
    notifyListeners();
  }
}
