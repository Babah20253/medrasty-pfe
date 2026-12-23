import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../providers/language_provider.dart';

class ResetPasswordScreen extends StatefulWidget {
  const ResetPasswordScreen({super.key});
  @override
  State<ResetPasswordScreen> createState() => _ResetPasswordScreenState();
}

class _ResetPasswordScreenState extends State<ResetPasswordScreen> {
  final _newPassCtrl    = TextEditingController();
  final _confirmCtrl    = TextEditingController();
  final _formKey        = GlobalKey<FormState>();
  bool _obscureNew      = true;
  bool _obscureConfirm  = true;
  bool _loading         = false;
  String _lang          = 'fr'; // overwritten in build() from LanguageProvider

  String _t(String fr, String ar, String en) =>
      _lang == 'ar' ? ar : _lang == 'en' ? en : fr;

  TextStyle _font(TextStyle base) => _lang == 'ar'
      ? GoogleFonts.cairo(textStyle: base)
      : GoogleFonts.titilliumWeb(textStyle: base);

  @override
  void dispose() {
    _newPassCtrl.dispose();
    _confirmCtrl.dispose();
    super.dispose();
  }

  void _submit() async {
    if (!_formKey.currentState!.validate()) return;
    HapticFeedback.mediumImpact();
    setState(() => _loading = true);
    await Future.delayed(const Duration(seconds: 1));
    if (mounted) {
      setState(() => _loading = false);
      // Retour au login après réinitialisation
      context.go('/login');
    }
  }

  @override
  Widget build(BuildContext context) {
    _lang = context.watch<LanguageProvider>().lang;
    final isRtl = _lang == 'ar';
    return Directionality(
      textDirection: isRtl ? TextDirection.rtl : TextDirection.ltr,
      child: GestureDetector(
        onTap: () => FocusScope.of(context).unfocus(),
        behavior: HitTestBehavior.opaque,
        child: Stack(
          children: [
            Positioned.fill(
              child: Image.asset('assets/images/kkkkkk.png', fit: BoxFit.cover),
            ),
            Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      Colors.black.withValues(alpha: 0.10),
                      Colors.black.withValues(alpha: 0.35),
                      Colors.black.withValues(alpha: 0.55),
                    ],
                    stops: const [0.0, 0.50, 1.0],
                  ),
                ),
              ),
            ),
            Scaffold(
              backgroundColor: Colors.transparent,
              body: SafeArea(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.symmetric(horizontal: 24),
                  child: Center(child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 500),
                  child: Form(
                    key: _formKey,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const SizedBox(height: 16),
                        GestureDetector(
                          onTap: () => context.pop(),
                          child: Container(
                            width: 40, height: 40,
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.15),
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(
                                  color: Colors.white.withValues(alpha: 0.25)),
                            ),
                            child: const Icon(Icons.arrow_back_ios_new_rounded,
                                color: Colors.white, size: 18),
                          ),
                        ),
                        const SizedBox(height: 48),

                        Text(
                          _t('Nouveau mot de passe', 'كلمة مرور جديدة', 'Reset Password'),
                          style: _font(const TextStyle(
                            color: Colors.white,
                            fontSize: 28,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.0,
                          )),
                        ),
                        const SizedBox(height: 12),
                        Text(
                          _t(
                            'Au moins 6 caractères, avec majuscules et minuscules.',
                            'على الأقل 6 أحرف، بأحرف كبيرة وصغيرة.',
                            'At least 6 characters, with uppercase and lowercase letters.',
                          ),
                          style: _font(TextStyle(
                            color: Colors.white.withValues(alpha: 0.65),
                            fontSize: 14,
                            height: 1.6,
                          )),
                        ),
                        const SizedBox(height: 48),

                        // Nouveau mot de passe
                        _buildField(
                          ctrl: _newPassCtrl,
                          label: _t('Nouveau mot de passe', 'كلمة المرور الجديدة', 'New Password'),
                          hint: _t('Entrez votre nouveau mot de passe', 'أدخل كلمة مرور جديدة', 'Enter new password'),
                          obscure: _obscureNew,
                          onToggle: () => setState(() => _obscureNew = !_obscureNew),
                          validator: (v) {
                            if (v == null || v.trim().isEmpty) {
                              return _t('Champ requis', 'حقل مطلوب', 'Required');
                            }
                            if (v.length < 6) {
                              return _t('6 caractères minimum', 'على الأقل 6 أحرف', 'Min 6 characters');
                            }
                            return null;
                          },
                        ),
                        const SizedBox(height: 24),

                        // Confirmer
                        _buildField(
                          ctrl: _confirmCtrl,
                          label: _t('Confirmer le mot de passe', 'تأكيد كلمة المرور', 'Confirm Password'),
                          hint: _t('Confirmez votre mot de passe', 'أعد إدخال كلمة المرور', 'Confirm password'),
                          obscure: _obscureConfirm,
                          onToggle: () => setState(() => _obscureConfirm = !_obscureConfirm),
                          validator: (v) {
                            if (v == null || v.trim().isEmpty) {
                              return _t('Champ requis', 'حقل مطلوب', 'Required');
                            }
                            if (v != _newPassCtrl.text) {
                              return _t('Les mots de passe ne correspondent pas',
                                  'كلمتا المرور غير متطابقتين', 'Passwords do not match');
                            }
                            return null;
                          },
                        ),
                        const SizedBox(height: 40),

                        SizedBox(
                          width: double.infinity,
                          height: 54,
                          child: GestureDetector(
                            onTap: _loading ? null : _submit,
                            child: Container(
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: 0.4),
                                borderRadius: BorderRadius.circular(5),
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.white.withValues(alpha: 0.10),
                                    blurRadius: 14,
                                    offset: const Offset(0, 6),
                                  ),
                                ],
                              ),
                              child: Center(
                                child: _loading
                                    ? const SizedBox(
                                        width: 24, height: 24,
                                        child: CircularProgressIndicator(
                                            color: Colors.white,
                                            strokeWidth: 2.5))
                                    : Text(
                                        _t('Confirmer', 'تأكيد', 'Confirm'),
                                        style: _font(const TextStyle(
                                          color: Color(0xFF1E293B),
                                          fontSize: 18,
                                          fontWeight: FontWeight.w700,
                                          letterSpacing: 0.5,
                                        )),
                                      ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  )),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildField({
    required TextEditingController ctrl,
    required String label,
    required String hint,
    required bool obscure,
    required VoidCallback onToggle,
    required String? Function(String?) validator,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label,
            style: _font(TextStyle(
              color: Colors.white.withValues(alpha: 0.95),
              fontSize: 12,
              fontWeight: FontWeight.w600,
              letterSpacing: 0.4,
            ))),
        TextFormField(
          controller: ctrl,
          obscureText: obscure,
          textInputAction: TextInputAction.next,
          validator: validator,
          style: _font(const TextStyle(
              color: Colors.white,
              fontSize: 15,
              fontWeight: FontWeight.w500)),
          cursorColor: Colors.white,
          decoration: InputDecoration(
            hintText: hint,
            hintStyle: _font(TextStyle(
                color: Colors.white.withValues(alpha: 0.38), fontSize: 14)),
            errorStyle: _font(const TextStyle(
                color: Colors.redAccent, fontSize: 11)),
            prefixIcon: const Icon(Icons.lock_outline_rounded,
                color: Colors.white60, size: 20),
            suffixIcon: GestureDetector(
              onTap: onToggle,
              child: Padding(
                padding: const EdgeInsetsDirectional.only(end: 12),
                child: Icon(
                  obscure ? Icons.visibility_off_outlined : Icons.visibility_outlined,
                  color: Colors.white60, size: 20,
                ),
              ),
            ),
            suffixIconConstraints: const BoxConstraints(minWidth: 0, minHeight: 0),
            filled: true,
            fillColor: Colors.white.withValues(alpha: 0.3),
            contentPadding: const EdgeInsets.symmetric(horizontal: 4, vertical: 14),
            enabledBorder: UnderlineInputBorder(
              borderRadius: BorderRadius.zero,
              borderSide: BorderSide(
                  color: Colors.white.withValues(alpha: 0.55), width: 3.2),
            ),
            focusedBorder: const UnderlineInputBorder(
              borderRadius: BorderRadius.zero,
              borderSide: BorderSide(color: Colors.white, width: 3.8),
            ),
            errorBorder: UnderlineInputBorder(
              borderRadius: BorderRadius.zero,
              borderSide: BorderSide(
                  color: Colors.red.withValues(alpha: 0.7), width: 3.2),
            ),
            focusedErrorBorder: const UnderlineInputBorder(
              borderRadius: BorderRadius.zero,
              borderSide: BorderSide(color: Colors.redAccent, width: 3.8),
            ),
          ),
        ),
      ],
    );
  }
}
