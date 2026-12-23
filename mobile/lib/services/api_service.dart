import 'dart:convert';
import 'package:http/http.dart' as http;

class ApiService {
  static const _base = 'http://localhost:8000/api';

  // ── Auth ────────────────────────────────────────────────────
  static Future<Map<String, dynamic>> login(
      String phone, String password) async {
    final res = await http.post(
      Uri.parse('$_base/accounts/login/'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'phone': phone, 'password': password}),
    );
    if (res.statusCode == 200) return jsonDecode(res.body);
    if (res.statusCode == 401) throw Exception('Identifiants incorrects');
    throw Exception('Erreur serveur (${res.statusCode})');
  }

  static Future<String> refreshToken(String refresh) async {
    final res = await http.post(
      Uri.parse('$_base/token/refresh/'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'refresh': refresh}),
    );
    if (res.statusCode == 200) return jsonDecode(res.body)['access'] as String;
    throw Exception('Token expiré');
  }

  static Future<Map<String, dynamic>> getProfile(String token) async {
    final res = await http.get(
      Uri.parse('$_base/accounts/users/me/'),
      headers: _auth(token),
    );
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception('Impossible de récupérer le profil');
  }

  // ── Enfants ─────────────────────────────────────────────────
  static Future<List<dynamic>> getMyChildren(String token) async {
    final res = await http.get(
      Uri.parse('$_base/academics/students/my-children/'),
      headers: _auth(token),
    );
    if (res.statusCode == 200) return jsonDecode(res.body) as List;
    throw Exception('Impossible de récupérer les enfants');
  }

  static Future<Map<String, dynamic>> getChildProfile(
      String token, {int? studentId}) async {
    final uri = Uri.parse('$_base/academics/students/my-child-profile/')
        .replace(queryParameters:
            studentId != null ? {'student_id': '$studentId'} : null);
    final res = await http.get(uri, headers: _auth(token));
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception('Impossible de récupérer le profil enfant');
  }

  // ── Dashboard parent ─────────────────────────────────────────
  // Response: { children_count, unread_notifications, children: [...] }
  // Each child: { id, full_name, school_type, class_name, level_name,
  //   school_cycle, absences_today, incidents_count, period_averages: [...] }
  static Future<Map<String, dynamic>> getParentDashboard(String token) async {
    final res = await http.get(
      Uri.parse('$_base/academics/students/parent-dashboard/'),
      headers: _auth(token),
    );
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception('Impossible de récupérer le dashboard');
  }

  // ── Notes ───────────────────────────────────────────────────
  static Future<List<dynamic>> getGrades(String token) async {
    final res = await http.get(
      Uri.parse('$_base/operations/grades/'),
      headers: _auth(token),
    );
    if (res.statusCode == 200) return jsonDecode(res.body) as List;
    throw Exception('Impossible de récupérer les notes');
  }

  static Future<Map<String, dynamic>> getGradesSummary(
      String token, int studentId, {int? periodId}) async {
    final params = periodId != null ? {'period_id': '$periodId'} : null;
    final uri = Uri.parse(
            '$_base/operations/grades/student/$studentId/summary/')
        .replace(queryParameters: params);
    final res = await http.get(uri, headers: _auth(token));
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception('Impossible de récupérer le résumé');
  }

  static Future<Map<String, dynamic>> getReportCard(
      String token, int studentId,
      {required int academicYearId, required int periodId}) async {
    final uri = Uri.parse(
            '$_base/operations/grades/student/$studentId/report-card/')
        .replace(queryParameters: {
      'academic_year_id': '$academicYearId',
      'period_id': '$periodId',
    });
    final res = await http.get(uri, headers: _auth(token));
    if (res.statusCode == 200) {
      final decoded = jsonDecode(res.body);
      if (decoded is Map<String, dynamic>) {
        return (decoded['report_card'] as Map<String, dynamic>?) ?? decoded;
      }
      throw Exception('Format de réponse inattendu (${decoded.runtimeType})');
    }
    throw Exception('Bulletin non disponible (HTTP ${res.statusCode})');
  }

  // ── Absences ────────────────────────────────────────────────
  // Filters: date (single day), date_from/date_to (range), student_id
  // Response: { count, results: [...] }  or  [ ... ]
  static Future<List<dynamic>> getAbsences(String token,
      {int? studentId, String? date,
       String? dateFrom, String? dateTo,
       int page = 1, int pageSize = 100}) async {
    final params = <String, String>{
      'page': '$page',
      'page_size': '$pageSize',
    };
    if (studentId != null) params['student_id'] = '$studentId';
    if (date     != null) params['date']      = date;
    if (dateFrom != null) params['date_from'] = dateFrom;
    if (dateTo   != null) params['date_to']   = dateTo;
    final uri = Uri.parse('$_base/operations/absences/')
        .replace(queryParameters: params);
    final res = await http.get(uri, headers: _auth(token));
    if (res.statusCode == 200) {
      final decoded = jsonDecode(res.body);
      if (decoded is List) return decoded;
      return (decoded['results'] as List?) ?? [];
    }
    throw Exception('Impossible de récupérer les absences');
  }

  // ── Incidents ───────────────────────────────────────────────
  // Response: { count, page, page_size, results: [...] }
  static Future<Map<String, dynamic>> getIncidents(String token,
      {int? studentId, String? severity, String? date,
       int page = 1, int pageSize = 20}) async {
    final params = <String, String>{
      'page': '$page',
      'page_size': '$pageSize',
    };
    if (studentId != null) params['student_id'] = '$studentId';
    if (severity != null) params['severity'] = severity;
    if (date != null) params['date'] = date;
    final uri = Uri.parse('$_base/operations/incidents/')
        .replace(queryParameters: params);
    final res = await http.get(uri, headers: _auth(token));
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception('Impossible de récupérer les incidents');
  }

  // ── Notifications inbox ──────────────────────────────────────
  // Response: { count, page, page_size, num_pages, unread_count, results: [...] }
  static Future<Map<String, dynamic>> getInbox(String token,
      {String? q, int page = 1, int pageSize = 20}) async {
    final params = <String, String>{
      'page': '$page',
      'page_size': '$pageSize',
    };
    if (q != null && q.isNotEmpty) params['q'] = q;
    final uri = Uri.parse('$_base/notifications/inbox/')
        .replace(queryParameters: params);
    final res = await http.get(uri, headers: _auth(token));
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception('Impossible de récupérer les annonces');
  }

  static Future<void> markNotificationRead(String token, int id) async {
    await http.post(
      Uri.parse('$_base/notifications/inbox/$id/mark-read/'),
      headers: _auth(token),
    );
  }

  static Future<void> markAllNotificationsRead(String token) async {
    await http.post(
      Uri.parse('$_base/notifications/inbox/mark-all-read/'),
      headers: _auth(token),
    );
  }

  // ── Event notifications — mark-read ─────────────────────────
  static Future<void> markEventNotificationRead(String token, int id) async {
    await http.post(
      Uri.parse('$_base/notifications/event-notifications/$id/mark-read/'),
      headers: {..._auth(token), 'Content-Type': 'application/json'},
      body: '{}',
    );
  }

  // ── Event notifications ──────────────────────────────────────
  // Response: { count, page, page_size, num_pages, unread_count, results: [...] }
  static Future<Map<String, dynamic>> getEventNotifications(String token,
      {String? category, int page = 1, int pageSize = 20}) async {
    final params = <String, String>{
      'page': '$page',
      'page_size': '$pageSize',
    };
    if (category != null) params['category'] = category;
    final uri = Uri.parse('$_base/notifications/event-notifications/')
        .replace(queryParameters: params);
    final res = await http.get(uri, headers: _auth(token));
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception('Impossible de récupérer les notifications');
  }

  // ── Réclamations ────────────────────────────────────────────
  // Response: { count, page, page_size, num_pages, results: [...] }
  static Future<Map<String, dynamic>> getTickets(String token,
      {String? type, String? status,
       int page = 1, int pageSize = 20}) async {
    final params = <String, String>{
      'page': '$page',
      'page_size': '$pageSize',
    };
    if (type != null) params['type'] = type;
    if (status != null) params['status'] = status;
    final uri = Uri.parse('$_base/reclamations/parent/tickets/')
        .replace(queryParameters: params);
    final res = await http.get(uri, headers: _auth(token));
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception('Impossible de récupérer les tickets');
  }

  static Future<Map<String, dynamic>> createTicket(
      String token, Map<String, dynamic> body) async {
    final res = await http.post(
      Uri.parse('$_base/reclamations/parent/tickets/'),
      headers: {..._auth(token), 'Content-Type': 'application/json'},
      body: jsonEncode(body),
    );
    if (res.statusCode == 201) return jsonDecode(res.body);
    throw Exception('Impossible de créer le ticket');
  }

  static Future<Map<String, dynamic>> replyToTicket(
      String token, int ticketId, String body) async {
    final res = await http.post(
      Uri.parse('$_base/reclamations/parent/tickets/$ticketId/reply/'),
      headers: {..._auth(token), 'Content-Type': 'application/json'},
      body: jsonEncode({'body': body}),
    );
    if (res.statusCode == 200 || res.statusCode == 201) {
      return jsonDecode(res.body);
    }
    throw Exception('Impossible d\'envoyer la réponse');
  }

  // ── Messagerie ──────────────────────────────────────────────
  // Retourne le nombre de messages non lus (appel léger page_size=1)
  static Future<int> getMessagingUnreadCount(String token) async {
    final uri = Uri.parse('$_base/messaging/inbox/')
        .replace(queryParameters: {'page': '1', 'page_size': '1'});
    final res = await http.get(uri, headers: _auth(token));
    if (res.statusCode == 200) {
      final body = jsonDecode(res.body);
      if (body is Map) return (body['unread_count'] as int?) ?? 0;
    }
    return 0;
  }

  // sender_role = "teacher" | "secretary"
  static Future<List<dynamic>> getMessagingInbox(String token,
      {String? senderRole, int page = 1, int pageSize = 20}) async {
    final params = <String, String>{'page': '$page', 'page_size': '$pageSize'};
    if (senderRole != null) params['sender_role'] = senderRole;
    final uri = Uri.parse('$_base/messaging/inbox/')
        .replace(queryParameters: params);
    final res = await http.get(uri, headers: _auth(token));
    if (res.statusCode == 200) {
      final body = jsonDecode(res.body);
      // Supporte liste directe ou objet paginé {results:[...]}
      if (body is List) return body;
      if (body is Map) return (body['results'] as List?) ?? [];
      return [];
    }
    throw Exception('Impossible de récupérer les messages');
  }

  // Ouvrir un message (le marque comme lu)
  static Future<Map<String, dynamic>> getMessageDetail(
      String token, int id) async {
    final res = await http.get(
      Uri.parse('$_base/messaging/inbox/$id/'),
      headers: _auth(token),
    );
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception('Impossible de récupérer le message');
  }

  // ── Université — Relevé ──────────────────────────────────────
  static Future<Map<String, dynamic>> getUniversityReportCard(
      String token, int studentId,
      {required int academicYearId, required int periodId}) async {
    final uri = Uri.parse(
            '$_base/operations/grades/student/$studentId/university-report-card/')
        .replace(queryParameters: {
      'academic_year_id': '$academicYearId',
      'period_id': '$periodId',
    });
    final res = await http.get(uri, headers: _auth(token));
    if (res.statusCode == 200) {
      final decoded = jsonDecode(res.body);
      if (decoded is Map<String, dynamic>) {
        return (decoded['report_card'] as Map<String, dynamic>?) ?? decoded;
      }
      throw Exception('Format de réponse inattendu (${decoded.runtimeType})');
    }
    throw Exception('Relevé non disponible (HTTP ${res.statusCode})');
  }

  // ── PDF ─────────────────────────────────────────────────────
  static Future<List<int>> downloadReportCardPdf(
      String token, int studentId,
      {required int academicYearId, required int periodId}) async {
    final uri = Uri.parse(
            '$_base/operations/grades/student/$studentId/report-card/pdf/')
        .replace(queryParameters: {
      'academic_year_id': '$academicYearId',
      'period_id': '$periodId',
    });
    final res = await http.get(uri, headers: _auth(token));
    if (res.statusCode == 200) return res.bodyBytes.toList();
    throw Exception('Impossible de télécharger le bulletin PDF');
  }

  static Future<List<int>> downloadUniversityReportCardPdf(
      String token, int studentId,
      {required int academicYearId, required int periodId}) async {
    final uri = Uri.parse(
            '$_base/operations/grades/student/$studentId/university-report-card/pdf/')
        .replace(queryParameters: {
      'academic_year_id': '$academicYearId',
      'period_id': '$periodId',
    });
    final res = await http.get(uri, headers: _auth(token));
    if (res.statusCode == 200) return res.bodyBytes.toList();
    throw Exception('Impossible de télécharger le relevé PDF');
  }

  // ── Compte ──────────────────────────────────────────────────
  static Future<void> changePassword(
      String token, String oldPwd, String newPwd) async {
    final res = await http.post(
      Uri.parse('$_base/accounts/change-password/'),
      headers: {..._auth(token), 'Content-Type': 'application/json'},
      body: jsonEncode({'old_password': oldPwd, 'new_password': newPwd}),
    );
    if (res.statusCode != 200) {
      final body = jsonDecode(res.body);
      throw Exception(body['detail'] ?? 'Impossible de changer le mot de passe');
    }
  }

  static Future<void> changePhone(String token, String newPhone) async {
    final res = await http.post(
      Uri.parse('$_base/accounts/change-phone/'),
      headers: {..._auth(token), 'Content-Type': 'application/json'},
      body: jsonEncode({'new_phone': newPhone}),
    );
    if (res.statusCode != 200) {
      final b = jsonDecode(res.body) as Map<String, dynamic>;
      throw Exception(b['detail'] ?? 'Impossible de changer le numéro');
    }
  }

  // ── Photo de profil ─────────────────────────────────────────
  static Future<String?> uploadProfilePhoto(
      String token, List<int> bytes, String filename) async {
    final request = http.MultipartRequest(
      'PATCH', Uri.parse('$_base/accounts/users/photo/'),
    )..headers['Authorization'] = 'Bearer $token'
     ..files.add(http.MultipartFile.fromBytes(
        'profile_photo', bytes, filename: filename));
    final streamed  = await request.send();
    final response  = await http.Response.fromStream(streamed);
    if (response.statusCode == 200) {
      return (jsonDecode(response.body) as Map<String, dynamic>)['profile_photo']?.toString();
    }
    final err = jsonDecode(response.body) as Map<String, dynamic>;
    throw Exception(err['detail'] ?? 'Impossible de mettre à jour la photo');
  }

  // ── Changement de numéro (OTP 2 étapes) ─────────────────────
  static Future<void> requestPhoneChange(String token, String newPhone) async {
    final res = await http.post(
      Uri.parse('$_base/accounts/users/request-phone-change/'),
      headers: {..._auth(token), 'Content-Type': 'application/json'},
      body: jsonEncode({'new_phone': newPhone}),
    );
    if (res.statusCode != 200) {
      final b = jsonDecode(res.body) as Map<String, dynamic>;
      throw Exception(b['detail'] ?? 'Erreur lors de l\'envoi du code');
    }
  }

  static Future<void> confirmPhoneChange(
      String token, String newPhone, String code) async {
    final res = await http.post(
      Uri.parse('$_base/accounts/users/confirm-phone-change/'),
      headers: {..._auth(token), 'Content-Type': 'application/json'},
      body: jsonEncode({'new_phone': newPhone, 'code': code}),
    );
    if (res.statusCode != 200) {
      final b = jsonDecode(res.body) as Map<String, dynamic>;
      throw Exception(b['detail'] ?? 'Code OTP incorrect');
    }
  }

  // ── Réinitialisation mot de passe (OTP 3 étapes) ────────────
  static Future<void> requestPasswordReset(String phone) async {
    final res = await http.post(
      Uri.parse('$_base/accounts/password-reset/request/'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'phone': phone}),
    );
    if (res.statusCode != 200) {
      final b = jsonDecode(res.body) as Map<String, dynamic>;
      throw Exception(b['detail'] ?? 'Numéro introuvable');
    }
  }

  static Future<void> checkPasswordResetOtp(String phone, String code) async {
    final res = await http.post(
      Uri.parse('$_base/accounts/password-reset/check-otp/'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'phone': phone, 'code': code}),
    );
    if (res.statusCode != 200) {
      final b = jsonDecode(res.body) as Map<String, dynamic>;
      throw Exception(b['detail'] ?? 'Code OTP invalide');
    }
  }

  static Future<void> confirmPasswordReset(
      String phone, String code, String newPassword) async {
    final res = await http.post(
      Uri.parse('$_base/accounts/password-reset/confirm/'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'phone': phone, 'code': code, 'new_password': newPassword}),
    );
    if (res.statusCode != 200) {
      final b = jsonDecode(res.body) as Map<String, dynamic>;
      throw Exception(b['detail'] ?? 'Impossible de réinitialiser le mot de passe');
    }
  }

  // ── Helper ──────────────────────────────────────────────────
  static Map<String, String> _auth(String token) =>
      {'Authorization': 'Bearer $token'};
}
