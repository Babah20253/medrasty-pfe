import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../../providers/auth_provider.dart';
import '../../providers/language_provider.dart';
import '../../providers/parent_provider.dart';
import '../../services/api_service.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../../utils/responsive.dart';

// ── Palette ─────────────────────────────────────────────────────
const _white   = Colors.white;
const _primary = Color(0xFF00ACC1);
const _text    = Color(0xFF1A2340);
const _sub     = Color(0xFF7A8BA0);
const _border  = Color(0xFFEEF1F5);
const _red     = Color(0xFFE53935);
const _green   = Color(0xFF2E7D32);
const _blue    = Color(0xFF1565C0);

class ParentProfileScreen extends StatefulWidget {
  const ParentProfileScreen({super.key});
  @override
  State<ParentProfileScreen> createState() => _ParentProfileScreenState();
}

class _ParentProfileScreenState extends State<ParentProfileScreen> {
  static const _storage  = FlutterSecureStorage();
  static final _picker   = ImagePicker();
  String _lang           = 'fr';
  bool   _uploadingPhoto = false;

  TextStyle _font(TextStyle base) => _lang == 'ar'
      ? GoogleFonts.cairo(textStyle: base)
      : GoogleFonts.titilliumWeb(textStyle: base);

  String _t(String fr, String ar, String en) =>
      _lang == 'ar' ? ar : _lang == 'en' ? en : fr;

  // ── Photo — choix source puis upload ────────────────────────
  void _showPhotoOptions(BuildContext ctx) {
    showModalBottomSheet(
      context: ctx,
      useRootNavigator: true,
      backgroundColor: _white,
      shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (bCtx) => Column(mainAxisSize: MainAxisSize.min, children: [
        Container(
          margin: const EdgeInsets.symmetric(vertical: 12),
          width: 40, height: 4,
          decoration: BoxDecoration(
              color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2)),
        ),
        ListTile(
          leading: Container(
            width: 40, height: 40,
            decoration: BoxDecoration(color: const Color(0xFFE0F7FA), borderRadius: BorderRadius.circular(10)),
            child: const Icon(Icons.photo_library_outlined, color: _primary, size: 20),
          ),
          title: Text(_t('Galerie photos', 'معرض الصور', 'Photo gallery'),
              style: _font(const TextStyle(color: _text, fontSize: 14, fontWeight: FontWeight.w600))),
          onTap: () { Navigator.pop(bCtx); _pickAndUploadPhoto(ctx, ImageSource.gallery); },
        ),
        ListTile(
          leading: Container(
            width: 40, height: 40,
            decoration: BoxDecoration(color: const Color(0xFFFFF3E0), borderRadius: BorderRadius.circular(10)),
            child: const Icon(Icons.camera_alt_outlined, color: Color(0xFFEF6C00), size: 20),
          ),
          title: Text(_t('Prendre une photo', 'التقاط صورة', 'Take a photo'),
              style: _font(const TextStyle(color: _text, fontSize: 14, fontWeight: FontWeight.w600))),
          onTap: () { Navigator.pop(bCtx); _pickAndUploadPhoto(ctx, ImageSource.camera); },
        ),
        const SizedBox(height: 16),
      ]),
    );
  }

  Future<void> _pickAndUploadPhoto(BuildContext ctx, ImageSource source) async {
    XFile? picked;
    try {
      picked = await _picker.pickImage(
        source: source,
        imageQuality: 85,
        maxWidth: 800,
      );
    } catch (e) {
      if (ctx.mounted) {
        final raw = e.toString();
        final String msg;
        if (raw.contains('MissingPluginException') || raw.contains('channel-error')) {
          msg = _t(
            'Relancez l\'app complètement (flutter run)',
            'أعد تشغيل التطبيق بالكامل',
            'Restart the app completely (flutter run)',
          );
        } else if (raw.contains('photo_access_denied') || raw.contains('camera_access_denied')) {
          msg = _t(
            'Permission refusée — activez-la dans les paramètres',
            'تم رفض الإذن — فعّله من الإعدادات',
            'Permission denied — enable it in settings',
          );
        } else {
          msg = raw.replaceFirst('Exception: ', '');
        }
        ScaffoldMessenger.of(ctx).showSnackBar(SnackBar(
          content: Text(msg),
          backgroundColor: _red,
          duration: const Duration(seconds: 4),
        ));
      }
      return;
    }

    if (picked == null || !ctx.mounted) return;

    setState(() => _uploadingPhoto = true);
    try {
      final token = await _storage.read(key: 'access');
      if (token == null) throw Exception('Non connecté');
      final bytes    = await picked.readAsBytes();
      final filename = picked.name.isNotEmpty ? picked.name : 'photo.jpg';
      final newUrl   = await ApiService.uploadProfilePhoto(token, bytes, filename);
      if (ctx.mounted) {
        ctx.read<AuthProvider>().updateUserPhoto(newUrl);
        ScaffoldMessenger.of(ctx).showSnackBar(SnackBar(
          content: Text(_t('Photo mise à jour', 'تم تحديث الصورة', 'Photo updated')),
          backgroundColor: const Color(0xFF43A047),
        ));
      }
    } catch (e) {
      if (ctx.mounted) {
        ScaffoldMessenger.of(ctx).showSnackBar(SnackBar(
          content: Text(e.toString().replaceFirst('Exception: ', '')),
          backgroundColor: _red,
        ));
      }
    } finally {
      if (mounted) setState(() => _uploadingPhoto = false);
    }
  }

  // ── Changer numéro (2 étapes) ─────────────────────────────────
  void _showChangePhoneDialog(BuildContext ctx, String currentPhone) {
    final phoneCtrl = TextEditingController();
    int    step     = 0;
    bool   loading  = false;
    String? error;
    String newPhone = '';
    String otp      = '';

    showDialog(
      context: ctx,
      builder: (dCtx) => StatefulBuilder(builder: (dCtx, setS) {
        return AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: Text(
            step == 0
                ? _t('Changer le numéro', 'تغيير الرقم', 'Change phone')
                : _t('Code OTP', 'رمز التحقق', 'OTP Code'),
            style: _font(const TextStyle(color: _text, fontSize: 17, fontWeight: FontWeight.w800)),
          ),
          content: Column(mainAxisSize: MainAxisSize.min, children: [
            if (error != null) ...[
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: _red.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(error!, style: _font(const TextStyle(color: _red, fontSize: 12))),
              ),
              const SizedBox(height: 12),
            ],
            if (step == 0) ...[
              Text(
                _t('Entrez votre nouveau numéro', 'أدخل رقمك الجديد', 'Enter new phone number'),
                style: _font(const TextStyle(color: _sub, fontSize: 13)),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: phoneCtrl,
                keyboardType: TextInputType.phone,
                style: _font(const TextStyle(color: _text, fontSize: 14)),
                decoration: InputDecoration(
                  labelText: _t('Nouveau numéro', 'رقم جديد', 'New phone'),
                  labelStyle: _font(const TextStyle(color: _sub, fontSize: 12)),
                  prefixIcon: const Icon(Icons.phone_outlined, color: _primary, size: 18),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(10),
                      borderSide: const BorderSide(color: _border)),
                  focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10),
                      borderSide: const BorderSide(color: _primary)),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                ),
              ),
            ] else ...[
              Text(
                _t('Code envoyé au $newPhone', 'تم إرسال الرمز إلى $newPhone', 'Code sent to $newPhone'),
                style: _font(const TextStyle(color: _sub, fontSize: 12)),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 20),
              _OtpWidget(
                font: _font,
                onChanged: (val) => otp = val,
              ),
            ],
          ]),
          actions: [
            TextButton(
              onPressed: loading ? null : () {
                if (step == 1) {
                  setS(() { step = 0; error = null; otp = ''; });
                } else {
                  Navigator.pop(dCtx);
                }
              },
              child: Text(
                step == 1 ? _t('Retour', 'رجوع', 'Back') : _t('Annuler', 'إلغاء', 'Cancel'),
                style: _font(const TextStyle(color: _sub, fontWeight: FontWeight.w600)),
              ),
            ),
            ElevatedButton(
              onPressed: loading ? null : () async {
                setS(() { loading = true; error = null; });
                try {
                  final token = await _storage.read(key: 'access');
                  if (token == null) throw Exception('Non connecté');

                  if (step == 0) {
                    newPhone = phoneCtrl.text.trim();
                    if (newPhone.isEmpty) throw Exception(_t('Entrez un numéro', 'أدخل رقما', 'Enter a phone number'));
                    await ApiService.requestPhoneChange(token, newPhone);
                    setS(() { step = 1; loading = false; });
                  } else {
                    if (otp.length < 6) throw Exception(_t('Entrez le code complet', 'أدخل الرمز كاملاً', 'Enter full code'));
                    await ApiService.confirmPhoneChange(token, newPhone, otp);
                    if (dCtx.mounted) {
                      Navigator.pop(dCtx);
                      ctx.read<AuthProvider>().updateUserPhone(newPhone);
                      ScaffoldMessenger.of(ctx).showSnackBar(SnackBar(
                        content: Text(_t('Numéro modifié', 'تم تغيير الرقم', 'Phone updated')),
                        backgroundColor: const Color(0xFF43A047),
                      ));
                    }
                  }
                } catch (e) {
                  setS(() { error = e.toString().replaceFirst('Exception: ', ''); loading = false; });
                }
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: _primary, foregroundColor: _white, elevation: 0,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              child: loading
                  ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(color: _white, strokeWidth: 2))
                  : Text(
                      step == 0 ? _t('Envoyer le code', 'إرسال الرمز', 'Send code') : _t('Confirmer', 'تأكيد', 'Confirm'),
                      style: _font(const TextStyle(fontWeight: FontWeight.w700)),
                    ),
            ),
          ],
        );
      }),
    );
  }

  // ── Réinitialiser mot de passe (3 étapes) ────────────────────
  void _showPasswordResetDialog(BuildContext ctx, String currentPhone) {
    final pwdCtrl   = TextEditingController();
    final cfmCtrl   = TextEditingController();
    int    step     = 0;
    bool   loading  = false;
    String? error;
    final String phone = currentPhone; // numéro fixe — non modifiable
    String otp      = '';
    bool pwdVisible = false, cfmVisible = false;

    showDialog(
      context: ctx,
      builder: (dCtx) => StatefulBuilder(builder: (dCtx, setS) {
        final titles = [
          _t('Mot de passe oublié', 'نسيت كلمة المرور', 'Forgot password'),
          _t('Code OTP', 'رمز التحقق', 'OTP Code'),
          _t('Nouveau mot de passe', 'كلمة المرور الجديدة', 'New password'),
        ];

        return AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              ...List.generate(3, (i) => Expanded(child: Container(
                height: 3,
                margin: EdgeInsets.only(right: i < 2 ? 4 : 0),
                decoration: BoxDecoration(
                  color: i <= step ? _primary : _border,
                  borderRadius: BorderRadius.circular(2),
                ),
              ))),
            ]),
            const SizedBox(height: 10),
            Text(titles[step],
                style: _font(const TextStyle(color: _text, fontSize: 17, fontWeight: FontWeight.w800))),
          ]),
          content: Column(mainAxisSize: MainAxisSize.min, children: [
            if (error != null) ...[
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: _red.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(error!, style: _font(const TextStyle(color: _red, fontSize: 12))),
              ),
              const SizedBox(height: 12),
            ],
            if (step == 0) ...[
              Text(
                _t('Un code OTP sera envoyé à votre numéro',
                    'سيتم إرسال رمز التحقق إلى رقمك', 'An OTP will be sent to your phone'),
                style: _font(const TextStyle(color: _sub, fontSize: 12)),
              ),
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
                decoration: BoxDecoration(
                  color: const Color(0xFFF4F8FB),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: _border),
                ),
                child: Row(children: [
                  const Icon(Icons.phone_outlined, color: _primary, size: 18),
                  const SizedBox(width: 10),
                  Text(phone,
                      style: _font(const TextStyle(color: _text, fontSize: 14, fontWeight: FontWeight.w600))),
                  const Spacer(),
                  const Icon(Icons.lock_outline, color: _sub, size: 15),
                ]),
              ),
            ] else if (step == 1) ...[
              Text(
                _t('Code envoyé au $phone', 'تم إرسال الرمز إلى $phone', 'Code sent to $phone'),
                style: _font(const TextStyle(color: _sub, fontSize: 12)),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 20),
              _OtpWidget(font: _font, onChanged: (val) => otp = val),
            ] else ...[
              _PwdField(
                ctrl: pwdCtrl,
                label: _t('Nouveau mot de passe', 'كلمة المرور الجديدة', 'New password'),
                visible: pwdVisible, font: _font,
                onToggle: () => setS(() => pwdVisible = !pwdVisible),
              ),
              const SizedBox(height: 12),
              _PwdField(
                ctrl: cfmCtrl,
                label: _t('Confirmer', 'تأكيد', 'Confirm'),
                visible: cfmVisible, font: _font,
                onToggle: () => setS(() => cfmVisible = !cfmVisible),
              ),
            ],
          ]),
          actions: [
            TextButton(
              onPressed: loading ? null : () {
                if (step > 0) {
                  setS(() { step--; error = null; otp = ''; });
                } else {
                  Navigator.pop(dCtx);
                }
              },
              child: Text(
                step > 0 ? _t('Retour', 'رجوع', 'Back') : _t('Annuler', 'إلغاء', 'Cancel'),
                style: _font(const TextStyle(color: _sub, fontWeight: FontWeight.w600)),
              ),
            ),
            ElevatedButton(
              onPressed: loading ? null : () async {
                setS(() { loading = true; error = null; });
                try {
                  if (step == 0) {
                    await ApiService.requestPasswordReset(phone);
                    setS(() { step = 1; loading = false; });
                  } else if (step == 1) {
                    if (otp.length < 6) throw Exception(_t('Entrez le code complet', 'أدخل الرمز كاملاً', 'Enter full code'));
                    await ApiService.checkPasswordResetOtp(phone, otp);
                    setS(() { step = 2; loading = false; });
                  } else {
                    final pwd = pwdCtrl.text.trim();
                    final cfm = cfmCtrl.text.trim();
                    if (pwd.isEmpty || cfm.isEmpty) throw Exception(_t('Remplissez tous les champs', 'أكمل جميع الحقول', 'Fill all fields'));
                    if (pwd != cfm) throw Exception(_t('Les mots de passe ne correspondent pas', 'كلمتا المرور غير متطابقتين', 'Passwords do not match'));
                    if (pwd.length < 6) throw Exception(_t('Au moins 6 caractères', '6 أحرف على الأقل', 'At least 6 characters'));
                    await ApiService.confirmPasswordReset(phone, otp, pwd);
                    if (dCtx.mounted) {
                      Navigator.pop(dCtx);
                      ScaffoldMessenger.of(ctx).showSnackBar(SnackBar(
                        content: Text(_t('Mot de passe mis à jour', 'تم تحديث كلمة المرور', 'Password updated')),
                        backgroundColor: const Color(0xFF43A047),
                      ));
                    }
                  }
                } catch (e) {
                  setS(() { error = e.toString().replaceFirst('Exception: ', ''); loading = false; });
                }
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: _primary, foregroundColor: _white, elevation: 0,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              child: loading
                  ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(color: _white, strokeWidth: 2))
                  : Text(
                      step < 2 ? _t('Suivant', 'التالي', 'Next') : _t('Enregistrer', 'حفظ', 'Save'),
                      style: _font(const TextStyle(fontWeight: FontWeight.w700)),
                    ),
            ),
          ],
        );
      }),
    );
  }

  // ── Déconnexion ───────────────────────────────────────────────
  void _showLogoutDialog(BuildContext ctx, AuthProvider auth) {
    showDialog(
      context: ctx,
      builder: (_) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: Text(_t('Se déconnecter ?', 'تسجيل الخروج؟', 'Log out?'),
            style: _font(const TextStyle(color: _text, fontSize: 17, fontWeight: FontWeight.w800))),
        content: Text(
          _t('Voulez-vous vraiment quitter ?', 'هل تريد الخروج فعلاً؟', 'Are you sure?'),
          style: _font(const TextStyle(color: _sub, fontSize: 13)),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: Text(_t('Annuler', 'إلغاء', 'Cancel'),
                style: _font(const TextStyle(color: _sub, fontWeight: FontWeight.w600))),
          ),
          ElevatedButton(
            onPressed: () { auth.logout(); ctx.go('/login'); },
            style: ElevatedButton.styleFrom(
              backgroundColor: _red, foregroundColor: _white, elevation: 0,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
            ),
            child: Text(_t('Déconnecter', 'خروج', 'Log out'),
                style: _font(const TextStyle(fontWeight: FontWeight.w700))),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    _lang = context.watch<LanguageProvider>().lang;
    final isRtl      = _lang == 'ar';
    final auth       = context.watch<AuthProvider>();
    final parentProv = context.watch<ParentProvider>();
    final user       = auth.currentUser!;
    final children   = parentProv.children;
    final isUniversity = children.isNotEmpty && children.first.schoolType == 'university';
    final badgeColor = isUniversity ? _blue : _green;
    final badgeLabel = isUniversity
        ? _t('ÉTUDIANT', 'طالب', 'STUDENT')
        : _t('PARENT', 'ولي أمر', 'PARENT');

    return Directionality(
      textDirection: isRtl ? TextDirection.rtl : TextDirection.ltr,
      child: Scaffold(
        backgroundColor: _white,
        body: RefreshIndicator(
          color: const Color(0xFF00ACC1),
          onRefresh: () async {
            await Future.wait([
              context.read<AuthProvider>().refreshProfile(),
              context.read<ParentProvider>().refresh(),
            ]);
          },
          child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          child: Column(children: [

            // ── Dome header + avatar ──────────────────────────
            _buildHeader(context, user),
            const SizedBox(height: 8),

            // ── Name & badge ──────────────────────────────────
            Text(user.fullName,
                style: _font(const TextStyle(color: _text, fontSize: 20, fontWeight: FontWeight.w800))),
            const SizedBox(height: 6),
            if (user.phone.isNotEmpty) ...[
              Text(user.phone,
                  style: _font(const TextStyle(color: _sub, fontSize: 13))),
              const SizedBox(height: 8),
            ],
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 5),
              decoration: BoxDecoration(
                color: badgeColor.withValues(alpha: 0.10),
                borderRadius: BorderRadius.circular(20),
              ),
              child: Text(badgeLabel,
                  style: _font(TextStyle(color: badgeColor, fontSize: 12, fontWeight: FontWeight.w700))),
            ),
            const SizedBox(height: 28),

            // ── Cards ─────────────────────────────────────────
            ResponsiveCenter(
              child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 100),
              child: Column(children: [

                // Groupe 1 — Coordonnées
                _buildCardGroup([
                  _buildItem(
                    icon: Icons.phone_outlined,
                    iconColor: const Color(0xFF00ACC1),
                    iconBg: const Color(0xFFE0F7FA),
                    label: _t('Téléphone', 'الهاتف', 'Phone'),
                    trailing: Text(user.phone,
                        style: _font(const TextStyle(color: _sub, fontSize: 12))),
                    onTap: () => _showChangePhoneDialog(context, user.phone),
                  ),
                  _buildItem(
                    icon: Icons.school_outlined,
                    iconColor: const Color(0xFF5C6BC0),
                    iconBg: const Color(0xFFE8EAF6),
                    label: _t('École', 'المدرسة', 'School'),
                    trailing: Flexible(child: Text(user.schoolName,
                        textAlign: TextAlign.end, maxLines: 1, overflow: TextOverflow.ellipsis,
                        style: _font(const TextStyle(color: _sub, fontSize: 12)))),
                  ),
                  _buildItem(
                    icon: Icons.badge_outlined,
                    iconColor: const Color(0xFF26A69A),
                    iconBg: const Color(0xFFE0F2F1),
                    label: _t('Rôle', 'الدور', 'Role'),
                    trailing: Text(badgeLabel,
                        style: _font(TextStyle(color: badgeColor, fontSize: 12, fontWeight: FontWeight.w700))),
                    isLast: true,
                  ),
                ]),
                const SizedBox(height: 14),

                // Groupe 2 — Compte
                _buildCardGroup([
                  _buildItem(
                    icon: Icons.lock_outline_rounded,
                    iconColor: const Color(0xFFEF6C00),
                    iconBg: const Color(0xFFFFF3E0),
                    label: _t('Mot de passe', 'كلمة المرور', 'Password'),
                    onTap: () => _showPasswordResetDialog(context, user.phone),
                  ),
                  _buildItem(
                    icon: Icons.language_outlined,
                    iconColor: const Color(0xFF8E54E9),
                    iconBg: const Color(0xFFF3E5F5),
                    label: _t('Langue', 'اللغة', 'Language'),
                    trailing: _LangSelector(font: _font, t: _t),
                    isLast: true,
                  ),
                ]),
                const SizedBox(height: 14),

                // Groupe 3 — Enfants (école uniquement)
                if (!isUniversity) ...[
                  _buildCardGroup([
                    _buildItem(
                      icon: Icons.child_friendly_outlined,
                      iconColor: const Color(0xFFF9A825),
                      iconBg: const Color(0xFFFFF8E1),
                      label: _t('Mes enfants', 'أطفالي', 'My children'),
                      trailing: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: _primary.withValues(alpha: 0.10),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Text('${children.length}',
                            style: _font(const TextStyle(color: _primary, fontSize: 12, fontWeight: FontWeight.w700))),
                      ),
                    ),
                    if (parentProv.isLoading)
                      const Padding(
                        padding: EdgeInsets.all(16),
                        child: Center(child: CircularProgressIndicator(color: _primary, strokeWidth: 2)),
                      )
                    else
                      ...children.asMap().entries.map((e) =>
                          _buildChildRow(e.value, e.key == children.length - 1)),
                  ]),
                  const SizedBox(height: 14),
                ],

                // Groupe 4 — Support
                _buildCardGroup([
                  _buildItem(
                    icon: Icons.help_outline_rounded,
                    iconColor: const Color(0xFF29B6F6),
                    iconBg: const Color(0xFFE1F5FE),
                    label: _t('Aide & Support', 'المساعدة', 'Help & Support'),
                    onTap: () {},
                  ),
                  _buildItem(
                    icon: Icons.contact_support_outlined,
                    iconColor: const Color(0xFF26A69A),
                    iconBg: const Color(0xFFE0F2F1),
                    label: _t('Nous contacter', 'تواصل معنا', 'Contact us'),
                    onTap: () {},
                  ),
                  _buildItem(
                    icon: Icons.privacy_tip_outlined,
                    iconColor: const Color(0xFF7986CB),
                    iconBg: const Color(0xFFE8EAF6),
                    label: _t('Confidentialité', 'الخصوصية', 'Privacy policy'),
                    onTap: () {},
                    isLast: true,
                  ),
                ]),
                const SizedBox(height: 14),

                // Déconnexion
                GestureDetector(
                  onTap: () => _showLogoutDialog(context, auth),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                    decoration: BoxDecoration(
                      color: _red.withValues(alpha: 0.06),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: _red.withValues(alpha: 0.20)),
                    ),
                    child: Row(children: [
                      Container(
                        width: 38, height: 38,
                        decoration: BoxDecoration(
                          color: _red.withValues(alpha: 0.10), shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.logout_rounded, color: _red, size: 18),
                      ),
                      const SizedBox(width: 14),
                      Expanded(child: Text(
                        _t('Se déconnecter', 'تسجيل الخروج', 'Log out'),
                        style: _font(const TextStyle(color: _red, fontSize: 14, fontWeight: FontWeight.w700)),
                      )),
                      const Icon(Icons.chevron_right_rounded, color: _red, size: 18),
                    ]),
                  ),
                ),
              ]),
            ),
            ),
          ]),
          ),
        ),
      ),
    );
  }

  // ── Dome Header ──────────────────────────────────────────────
  Widget _buildHeader(BuildContext context, dynamic user) {
    final initials = (user.fullName as String).trim().split(' ')
        .take(2).map((w) => w.isNotEmpty ? w[0].toUpperCase() : '').join();

    // safeTop connu ici → Stack sized explicitement pour que l'avatar
    // soit ENTIÈREMENT dans les limites et reçoive les taps
    final safeTop  = MediaQuery.of(context).padding.top;
    final screenW  = MediaQuery.of(context).size.width;
    final domeH    = (screenW * 0.40).clamp(130.0, 185.0);
    final avatarR  = (screenW * 0.135).clamp(44.0, 68.0);
    final totalH   = safeTop + domeH + avatarR;

    return SizedBox(
      height: totalH,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          // Dome (safeTop + domeH)
          Positioned(
            top: 0, left: 0, right: 0,
            height: safeTop + domeH,
            child: ClipPath(
              clipper: _DomeClipper(),
              child: Container(
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft, end: Alignment.bottomRight,
                    colors: [Color(0xFF26C6DA), Color(0xFFB2EBF2), Color(0xFFE0F7FA)],
                    stops: [0.0, 0.5, 1.0],
                  ),
                ),
                child: Padding(
                  padding: EdgeInsets.fromLTRB(20, safeTop + 16, 20, 70),
                  child: Row(children: [
                    GestureDetector(
                      onTap: () => Navigator.of(context).maybePop(),
                      child: Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.30),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: const Icon(Icons.arrow_back_ios_new_rounded,
                            color: _white, size: 16),
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(child: Text(
                      _t('Mon profil', 'ملفي', 'My profile'),
                      style: _font(TextStyle(
                          color: _white,
                          fontSize: (screenW * 0.046).clamp(14.0, 20.0),
                          fontWeight: FontWeight.w800)),
                    )),
                  ]),
                ),
              ),
            ),
          ),
          // Glow au bord bas de la dôme
          Positioned(
            bottom: avatarR + 4,
            left: 30, right: 30,
            child: Container(
              height: 2,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(80),
                boxShadow: const [
                  BoxShadow(color: Color(0xFF00BCD4), blurRadius: 28, spreadRadius: 12),
                  BoxShadow(color: Color(0xFF80DEEA), blurRadius: 56, spreadRadius: 6),
                ],
              ),
            ),
          ),
          // Avatar — Positioned(bottom: 0) = entièrement dans les limites du Stack
          Positioned(
            bottom: 0, left: 0, right: 0,
            child: Center(
              child: GestureDetector(
                onTap: () => _showPhotoOptions(context),
                behavior: HitTestBehavior.opaque,
                child: Stack(
                  children: [
                    Container(
                      width: avatarR * 2, height: avatarR * 2,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: _primary.withValues(alpha: 0.18),
                        border: Border.all(color: _white, width: 4),
                        boxShadow: [
                          BoxShadow(color: const Color(0xFF26C6DA).withValues(alpha: 0.70),
                              blurRadius: 22, spreadRadius: 3),
                          BoxShadow(color: const Color(0xFF80DEEA).withValues(alpha: 0.45),
                              blurRadius: 44, spreadRadius: 6),
                          BoxShadow(color: Colors.black.withValues(alpha: 0.10),
                              blurRadius: 10, offset: const Offset(0, 3)),
                        ],
                      ),
                      child: ClipOval(
                        child: _uploadingPhoto
                            ? Container(
                                color: _primary.withValues(alpha: 0.20),
                                child: const Center(child: CircularProgressIndicator(
                                    color: _white, strokeWidth: 2)),
                              )
                            : user.photoUrl != null
                                ? Image.network(
                                    user.photoUrl!,
                                    fit: BoxFit.cover,
                                    errorBuilder: (c, e, s) => Center(child: Text(initials,
                                        style: _font(const TextStyle(color: _white,
                                            fontSize: 28, fontWeight: FontWeight.w800)))),
                                  )
                                : Center(child: Text(initials,
                                    style: _font(const TextStyle(color: _white,
                                        fontSize: 28, fontWeight: FontWeight.w800)))),
                      ),
                    ),
                    Positioned(
                      bottom: 3, right: 3,
                      child: Container(
                        width: 28, height: 28,
                        decoration: BoxDecoration(
                          color: _primary,
                          shape: BoxShape.circle,
                          border: Border.all(color: _white, width: 2),
                        ),
                        child: const Icon(Icons.camera_alt_rounded, color: _white, size: 13),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ── Card group ───────────────────────────────────────────────
  Widget _buildCardGroup(List<Widget> items) => Container(
    decoration: BoxDecoration(
      color: _white,
      borderRadius: BorderRadius.circular(16),
      boxShadow: [
        BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 10, offset: const Offset(0, 2)),
        BoxShadow(color: const Color(0xFF26C6DA).withValues(alpha: 0.18), blurRadius: 24, spreadRadius: 2),
      ],
    ),
    child: Column(children: items),
  );

  // ── Item ─────────────────────────────────────────────────────
  Widget _buildItem({
    required IconData icon,
    required Color iconColor,
    required Color iconBg,
    required String label,
    Widget? trailing,
    VoidCallback? onTap,
    bool isLast = false,
  }) {
    return Column(children: [
      InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
          child: Row(children: [
            Container(
              width: 38, height: 38,
              decoration: BoxDecoration(color: iconBg, borderRadius: BorderRadius.circular(10)),
              child: Icon(icon, color: iconColor, size: 19),
            ),
            const SizedBox(width: 14),
            Expanded(child: Text(label,
                style: _font(const TextStyle(color: _text, fontSize: 14, fontWeight: FontWeight.w600)))),
            if (trailing != null) ...[const SizedBox(width: 8), trailing],
            if (onTap != null) ...[const SizedBox(width: 6),
              const Icon(Icons.chevron_right_rounded, color: _sub, size: 18)],
          ]),
        ),
      ),
      if (!isLast) const Divider(height: 1, indent: 68, color: _border),
    ]);
  }

  // ── Enfant row ───────────────────────────────────────────────
  Widget _buildChildRow(ChildModel child, bool isLast) {
    return Column(children: [
      const Divider(height: 1, indent: 68, color: _border),
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 11),
        child: Row(children: [
          Container(
            width: 38, height: 38,
            decoration: BoxDecoration(shape: BoxShape.circle, color: _primary.withValues(alpha: 0.12)),
            child: ClipOval(
              child: child.photoUrl != null
                  ? Image.network(child.photoUrl!, fit: BoxFit.cover,
                      errorBuilder: (c, e, s) => Center(child: Text(child.initials,
                          style: _font(const TextStyle(color: _primary, fontSize: 13, fontWeight: FontWeight.w800)))))
                  : Center(child: Text(child.initials,
                      style: _font(const TextStyle(color: _primary, fontSize: 13, fontWeight: FontWeight.w800)))),
            ),
          ),
          const SizedBox(width: 14),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(child.fullName,
                style: _font(const TextStyle(color: _text, fontSize: 13, fontWeight: FontWeight.w700))),
            Text('${child.schoolCycle} · ${child.levelName}',
                style: _font(const TextStyle(color: _sub, fontSize: 11))),
          ])),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(
              color: (child.isPresent ? _green : _red).withValues(alpha: 0.10),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Text(
              child.isPresent ? _t('Présent', 'حاضر', 'Present') : _t('Absent', 'غائب', 'Absent'),
              style: _font(TextStyle(
                  color: child.isPresent ? _green : _red, fontSize: 10, fontWeight: FontWeight.w700)),
            ),
          ),
        ]),
      ),
    ]);
  }
}

// ── Dome clipper ──────────────────────────────────────────────────
class _DomeClipper extends CustomClipper<Path> {
  @override
  Path getClip(Size size) {
    final path = Path();
    path.lineTo(0, size.height - 40);
    path.quadraticBezierTo(size.width * 0.5, size.height + 40, size.width, size.height - 40);
    path.lineTo(size.width, 0);
    path.close();
    return path;
  }
  @override
  bool shouldReclip(covariant CustomClipper<Path> oldClipper) => false;
}

// ── OTP 6 cases ───────────────────────────────────────────────────
class _OtpWidget extends StatefulWidget {
  final void Function(String) onChanged;
  final TextStyle Function(TextStyle) font;
  const _OtpWidget({required this.onChanged, required this.font});
  @override
  State<_OtpWidget> createState() => _OtpWidgetState();
}

class _OtpWidgetState extends State<_OtpWidget> {
  final _ctrl  = List.generate(6, (_) => TextEditingController());
  final _focus = List.generate(6, (_) => FocusNode());

  @override
  void initState() {
    super.initState();
    for (int i = 0; i < 6; i++) {
      _focus[i].onKeyEvent = (node, event) {
        if (event is KeyDownEvent &&
            event.logicalKey == LogicalKeyboardKey.backspace &&
            _ctrl[i].text.isEmpty && i > 0) {
          _focus[i - 1].requestFocus();
          return KeyEventResult.handled;
        }
        return KeyEventResult.ignored;
      };
    }
  }

  @override
  void dispose() {
    for (final c in _ctrl) { c.dispose(); }
    for (final f in _focus) { f.dispose(); }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
      children: List.generate(6, (i) => SizedBox(
        width: 42, height: 52,
        child: TextField(
          controller: _ctrl[i],
          focusNode: _focus[i],
          keyboardType: TextInputType.number,
          textAlign: TextAlign.center,
          maxLength: 1,
          style: widget.font(const TextStyle(
              fontSize: 18, fontWeight: FontWeight.w800, color: _text)),
          decoration: InputDecoration(
            counterText: '',
            contentPadding: EdgeInsets.zero,
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide: const BorderSide(color: _border),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide: const BorderSide(color: _border),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide: const BorderSide(color: _primary, width: 2),
            ),
            filled: true,
            fillColor: const Color(0xFFF4F8FB),
          ),
          onChanged: (val) {
            if (val.length == 1 && i < 5) _focus[i + 1].requestFocus();
            widget.onChanged(_ctrl.map((c) => c.text).join());
          },
        ),
      )),
    );
  }
}

// ── Champ mot de passe ────────────────────────────────────────────
class _PwdField extends StatelessWidget {
  final TextEditingController ctrl;
  final String label;
  final bool visible;
  final VoidCallback onToggle;
  final TextStyle Function(TextStyle) font;
  const _PwdField({required this.ctrl, required this.label, required this.visible,
      required this.onToggle, required this.font});

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: ctrl,
      obscureText: !visible,
      style: font(const TextStyle(color: _text, fontSize: 13)),
      decoration: InputDecoration(
        labelText: label,
        labelStyle: font(const TextStyle(color: _sub, fontSize: 12)),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10),
            borderSide: const BorderSide(color: _border)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10),
            borderSide: const BorderSide(color: _primary)),
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        suffixIcon: IconButton(
          icon: Icon(visible ? Icons.visibility_off_outlined : Icons.visibility_outlined,
              color: _sub, size: 18),
          onPressed: onToggle,
        ),
      ),
    );
  }
}

// ── Sélecteur de langue ───────────────────────────────────────────
class _LangSelector extends StatelessWidget {
  final TextStyle Function(TextStyle) font;
  final String Function(String, String, String) t;
  const _LangSelector({required this.font, required this.t});

  @override
  Widget build(BuildContext context) {
    final lp   = context.watch<LanguageProvider>();
    final lang = lp.lang;
    return GestureDetector(
      onTap: () => _show(context, lp),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        decoration: BoxDecoration(
          color: _primary.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Text(lang.toUpperCase(), style: font(const TextStyle(
              color: _primary, fontSize: 12, fontWeight: FontWeight.w700))),
          const SizedBox(width: 4),
          const Icon(Icons.expand_more_rounded, color: _primary, size: 14),
        ]),
      ),
    );
  }

  void _show(BuildContext context, LanguageProvider lp) {
    showModalBottomSheet(
      context: context,
      useRootNavigator: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (_) => Column(mainAxisSize: MainAxisSize.min, children: [
        Container(
          margin: const EdgeInsets.symmetric(vertical: 12),
          width: 40, height: 4,
          decoration: BoxDecoration(
              color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2)),
        ),
        for (final entry in [('fr', 'Français'), ('ar', 'العربية'), ('en', 'English')])
          ListTile(
            title: Text(entry.$2, style: font(TextStyle(
              color: lp.lang == entry.$1 ? _primary : _text,
              fontWeight: lp.lang == entry.$1 ? FontWeight.w700 : FontWeight.w500,
            ))),
            trailing: lp.lang == entry.$1
                ? const Icon(Icons.check_rounded, color: _primary)
                : null,
            onTap: () { lp.setLang(entry.$1); Navigator.pop(context); },
          ),
        const SizedBox(height: 12),
      ]),
    );
  }
}
