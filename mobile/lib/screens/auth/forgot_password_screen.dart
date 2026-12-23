import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../providers/language_provider.dart';

class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({super.key});
  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final _phoneCtrl = TextEditingController();
  final _formKey = GlobalKey<FormState>();
  bool _loading = false;
  String _lang = 'fr'; // overwritten in build() from LanguageProvider

  String _t(String fr, String ar, String en) =>
      _lang == 'ar' ? ar : _lang == 'en' ? en : fr;

  TextStyle _font(TextStyle base) => _lang == 'ar'
      ? GoogleFonts.cairo(textStyle: base)
      : GoogleFonts.titilliumWeb(textStyle: base);

  @override
  void dispose() {
    _phoneCtrl.dispose();
    super.dispose();
  }

  void _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _loading = true);
    await Future.delayed(const Duration(seconds: 1));
    if (mounted) {
      setState(() => _loading = false);
      context.push('/otp-verification', extra: _phoneCtrl.text.trim());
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
                        // Back button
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
                          _t('Mot de passe oublié', 'نسيت كلمة المرور', 'Forgot Password'),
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
                            'Entrez votre numéro de téléphone pour recevoir un code de vérification.',
                            'أدخل رقم هاتفك لتلقي رمز التحقق.',
                            'Enter your phone number to receive a verification code.',
                          ),
                          style: _font(TextStyle(
                            color: Colors.white.withValues(alpha: 0.65),
                            fontSize: 14,
                            height: 1.6,
                          )),
                        ),
                        const SizedBox(height: 48),

                        // Label
                        Text(
                          _t('Numéro de téléphone', 'رقم الهاتف', 'Phone number'),
                          style: _font(TextStyle(
                            color: Colors.white.withValues(alpha: 0.95),
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            letterSpacing: 0.4,
                          )),
                        ),
                        TextFormField(
                          controller: _phoneCtrl,
                          keyboardType: TextInputType.phone,
                          textInputAction: TextInputAction.done,
                          onFieldSubmitted: (_) => _submit(),
                          validator: (v) => (v == null || v.trim().isEmpty)
                              ? _t('Champ requis', 'حقل مطلوب', 'Required')
                              : null,
                          style: _font(const TextStyle(
                              color: Colors.white,
                              fontSize: 15,
                              fontWeight: FontWeight.w500)),
                          cursorColor: Colors.white,
                          decoration: InputDecoration(
                            hintText: _t('Entrez votre Numéro', 'أدخل رقمك', 'Enter your Number'),
                            hintStyle: _font(TextStyle(
                                color: Colors.white.withValues(alpha: 0.38),
                                fontSize: 14)),
                            errorStyle: _font(const TextStyle(
                                color: Colors.redAccent, fontSize: 11)),
                            prefixIcon: const Icon(Icons.phone_outlined,
                                color: Colors.white60, size: 20),
                            filled: true,
                            fillColor: Colors.white.withValues(alpha: 0.3),
                            contentPadding: const EdgeInsets.symmetric(
                                horizontal: 4, vertical: 14),
                            enabledBorder: UnderlineInputBorder(
                              borderRadius: BorderRadius.zero,
                              borderSide: BorderSide(
                                  color: Colors.white.withValues(alpha: 0.55),
                                  width: 3.2),
                            ),
                            focusedBorder: const UnderlineInputBorder(
                              borderRadius: BorderRadius.zero,
                              borderSide:
                                  BorderSide(color: Colors.white, width: 3.8),
                            ),
                            errorBorder: UnderlineInputBorder(
                              borderRadius: BorderRadius.zero,
                              borderSide: BorderSide(
                                  color: Colors.red.withValues(alpha: 0.7),
                                  width: 3.2),
                            ),
                            focusedErrorBorder: const UnderlineInputBorder(
                              borderRadius: BorderRadius.zero,
                              borderSide: BorderSide(
                                  color: Colors.redAccent, width: 3.8),
                            ),
                          ),
                        ),
                        const SizedBox(height: 40),

                        // Bouton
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
                                        _t('Continuer', 'متابعة', 'Continue'),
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
}
