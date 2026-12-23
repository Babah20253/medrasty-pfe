import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../providers/auth_provider.dart';
import '../../providers/language_provider.dart';
import '../../theme/app_colors.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> with TickerProviderStateMixin {
  final _formKey = GlobalKey<FormState>();
  final _phoneCtrl    = TextEditingController();
  final _passwordCtrl = TextEditingController();
  bool _obscure = true;
  String _lang  = 'fr'; // overwritten in build() from LanguageProvider

  late AnimationController _entranceCtrl;
  late Animation<double>   _logoFade, _cardFade;
  late Animation<Offset>   _logoSlide, _cardSlide;

  late AnimationController _btnCtrl;
  late Animation<double>   _btnScale;

  static const _langs = {
    'fr': ('Français', '🇫🇷'),
    'ar': ('العربية',  '🇸🇦'),
    'en': ('English',  '🇬🇧'),
  };

  String _t(String fr, String ar, String en) =>
      _lang == 'ar' ? ar : _lang == 'en' ? en : fr;

  // Poppins pour fr/en, Cairo pour ar
  TextStyle _font(TextStyle base) => _lang == 'ar'
      ? GoogleFonts.cairo(textStyle: base)
      : GoogleFonts.titilliumWeb(textStyle: base);

  @override
  void initState() {
    super.initState();

    _entranceCtrl = AnimationController(
        vsync: this, duration: const Duration(milliseconds: 1100));

    _logoFade  = Tween<double>(begin: 0, end: 1).animate(CurvedAnimation(
        parent: _entranceCtrl,
        curve: const Interval(0.0, 0.55, curve: Curves.easeOut)));
    _logoSlide = Tween<Offset>(begin: const Offset(0, -0.35), end: Offset.zero)
        .animate(CurvedAnimation(
            parent: _entranceCtrl,
            curve: const Interval(0.0, 0.55, curve: Curves.easeOutCubic)));
    _cardFade  = Tween<double>(begin: 0, end: 1).animate(CurvedAnimation(
        parent: _entranceCtrl,
        curve: const Interval(0.35, 1.0, curve: Curves.easeOut)));
    _cardSlide = Tween<Offset>(begin: const Offset(0, 0.3), end: Offset.zero)
        .animate(CurvedAnimation(
            parent: _entranceCtrl,
            curve: const Interval(0.35, 1.0, curve: Curves.easeOutCubic)));

    _btnCtrl  = AnimationController(
        vsync: this,
        duration: const Duration(milliseconds: 120),
        reverseDuration: const Duration(milliseconds: 180));
    _btnScale = Tween<double>(begin: 1.0, end: 0.96)
        .animate(CurvedAnimation(parent: _btnCtrl, curve: Curves.easeInOut));

    _entranceCtrl.forward();
  }

  @override
  void dispose() {
    _entranceCtrl.dispose();
    _btnCtrl.dispose();
    _phoneCtrl.dispose();
    _passwordCtrl.dispose();
    super.dispose();
  }

  Future<void> _login() async {
    if (!_formKey.currentState!.validate()) return;
    HapticFeedback.mediumImpact();
    final auth = context.read<AuthProvider>();
    final ok = await auth.login(_phoneCtrl.text.trim(), _passwordCtrl.text);
    if (ok && mounted) context.go(auth.homeRoute);
  }

  @override
  Widget build(BuildContext context) {
    _lang = context.watch<LanguageProvider>().lang;
    final isRtl = _lang == 'ar';

    return Directionality(
      textDirection: isRtl ? TextDirection.rtl : TextDirection.ltr,
      child: Stack(
        children: [

          // ── Fond complètement hors du Scaffold — ne sera jamais touché par le clavier
          Positioned.fill(
            child: Image.asset(
              'assets/images/kkkkkk.png',
              fit: BoxFit.cover,
            ),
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

          // ── Scaffold transparent — gère uniquement le contenu et le clavier
          GestureDetector(
            onTap: () => FocusScope.of(context).unfocus(),
            behavior: HitTestBehavior.opaque,
            child: Scaffold(
              backgroundColor: Colors.transparent,
              extendBodyBehindAppBar: true,
              body: SafeArea(
                child: Column(
                  children: [
                    _buildLangSwitcher(isRtl),
                    Expanded(
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.symmetric(horizontal: 24),
                        child: Center(
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 500),
                        child: Column(
                          children: [
                            const SizedBox(height: 40),

                            SlideTransition(
                              position: _logoSlide,
                              child: FadeTransition(
                                opacity: _logoFade,
                                child: _buildHeader(),
                              ),
                            ),

                            const SizedBox(height: 100),

                            SlideTransition(
                              position: _cardSlide,
                              child: FadeTransition(
                                opacity: _cardFade,
                                child: _buildGlassCard(),
                              ),
                            ),

                            const SizedBox(height: 20),
                          ],
                        ),
                        ),
                        ),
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

  // ── Language switcher ──────────────────────────────────────
  Widget _buildLangSwitcher(bool isRtl) {
    return Align(
      alignment: isRtl ? Alignment.centerLeft : Alignment.centerRight,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(24),
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10),
            child: PopupMenuButton<String>(
              onSelected: (v) => context.read<LanguageProvider>().setLang(v),
              color: const Color(0xFF1A1A2E),
              elevation: 8,
              shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16)),
              offset: const Offset(0, 44),
              itemBuilder: (_) => _langs.entries.map((e) {
                final isSelected = _lang == e.key;
                final itemFont = e.key == 'ar'
                    ? GoogleFonts.cairo(
                        textStyle: const TextStyle(
                            color: Colors.white, fontSize: 14))
                    : GoogleFonts.poppins(
                        textStyle: const TextStyle(
                            color: Colors.white, fontSize: 14));
                return PopupMenuItem(
                  value: e.key,
                  child: Row(
                    children: [
                      Text(e.value.$2,
                          style: const TextStyle(fontSize: 18)),
                      const SizedBox(width: 10),
                      Text(e.value.$1, style: itemFont),
                      if (isSelected) ...[
                        const Spacer(),
                        const Icon(Icons.check_rounded,
                            color: AppColors.primary, size: 16),
                      ],
                    ],
                  ),
                );
              }).toList(),
              child: Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(
                      color: Colors.white.withValues(alpha: 0.18), width: 1),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(_langs[_lang]!.$2,
                        style: const TextStyle(fontSize: 16)),
                    const SizedBox(width: 6),
                    Text(
                      _langs[_lang]!.$1,
                      style: _font(const TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.w600)),
                    ),
                    const SizedBox(width: 4),
                    const Icon(Icons.keyboard_arrow_down_rounded,
                        color: Colors.white70, size: 16),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  // ── Header ─────────────────────────────────────────────────
  Widget _buildHeader() {
    return Column(
      children: [
        Image.asset(
          'assets/images/logo.png',
          height: 110,
          fit: BoxFit.contain,
        ),
      ],
    );
  }

  // ── Formulaire sans carte ──────────────────────────────────
  Widget _buildGlassCard() {
    return Consumer<AuthProvider>(
      builder: (context, auth, _) => Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [

            Text(
              _t('SE CONNECTER', 'تسجيل الدخول', 'SIGN IN'),
              style: _font(const TextStyle(
                color: Colors.white,
                fontSize: 26,
                fontWeight: FontWeight.w900,
                letterSpacing: 2.5,
              )),
            ),
            const SizedBox(height: 24),

            _glassField(
              ctrl: _phoneCtrl,
              label: _t('Numéro de téléphone', 'رقم الهاتف', 'Phone number'),
              hint: _t('Entrez votre Numéro', 'أدخل رقمك', 'Enter your Number'),
              icon: Icons.phone_outlined,
              keyboardType: TextInputType.phone,
              action: TextInputAction.next,
            ),
            const SizedBox(height: 16),

            _glassField(
              ctrl: _passwordCtrl,
              label: _t('Mot de passe', 'كلمة المرور', 'Password'),
              hint: _t('Entrez votre mot de passe',
                  'أدخل كلمة المرور', 'Enter your password'),
              icon: Icons.lock_outline_rounded,
              obscure: _obscure,
              action: TextInputAction.done,
              onSubmit: (_) => _login(),
              suffix: GestureDetector(
                onTap: () => setState(() => _obscure = !_obscure),
                child: Icon(
                  _obscure
                      ? Icons.visibility_off_outlined
                      : Icons.visibility_outlined,
                  color: Colors.white60,
                  size: 20,
                ),
              ),
            ),
            const SizedBox(height: 10),

            Align(
              alignment: _lang == 'ar'
                  ? Alignment.centerLeft
                  : Alignment.centerRight,
              child: GestureDetector(
                onTap: () => context.push('/forgot-password'),
                child: Text(
                  _t('Mot de passe oublié ?',
                      'نسيت كلمة المرور؟', 'Forgot password?'),
                  style: _font(TextStyle(
                    color: Colors.white.withValues(alpha: 0.60),
                    fontSize: 13,
                    fontWeight: FontWeight.w500,
                  )),
                ),
              ),
            ),

            if (auth.errorMessage != null) ...[
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.symmetric(
                    horizontal: 14, vertical: 10),
                decoration: BoxDecoration(
                  color: Colors.red.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                      color: Colors.red.withValues(alpha: 0.35)),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.error_outline_rounded,
                        color: Colors.redAccent, size: 16),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        auth.errorMessage!,
                        style: _font(const TextStyle(
                            color: Colors.redAccent, fontSize: 12)),
                      ),
                    ),
                  ],
                ),
              ),
            ],

            const SizedBox(height: 24),

            ScaleTransition(
              scale: _btnScale,
              child: GestureDetector(
                onTap: auth.isLoading ? null : _login,
                onTapDown: (_) => _btnCtrl.forward(),
                onTapUp: (_) => _btnCtrl.reverse(),
                onTapCancel: () => _btnCtrl.reverse(),
                child: Container(
                  height: 54,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.4),
                    borderRadius: BorderRadius.circular(5),
                    boxShadow: [
                      BoxShadow(
                        color: const Color(0xFFFFFFFF).withValues(alpha: 0.35),
                        blurRadius: 14,
                        offset: const Offset(0, 6),
                      ),
                    ],
                  ),
                  child: Center(
                    child: auth.isLoading
                        ? const SizedBox(
                            width: 24, height: 24,
                            child: CircularProgressIndicator(
                                color: Colors.white, strokeWidth: 2.5))
                        : Text(
                            _t('Se connecter', 'تسجيل الدخول', 'Sign in'),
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
    );
  }

  // ── Input field ────────────────────────────────────────────
  Widget _glassField({
    required TextEditingController ctrl,
    required String label,
    required String hint,
    required IconData icon,
    bool obscure = false,
    TextInputType keyboardType = TextInputType.text,
    TextInputAction action = TextInputAction.next,
    ValueChanged<String>? onSubmit,
    Widget? suffix,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: _font(TextStyle(
            color: Colors.white.withValues(alpha: 0.95),
            fontSize: 12,
            fontWeight: FontWeight.w600,
            letterSpacing: 0.4,
          )),
        ),
        TextFormField(
          controller: ctrl,
          obscureText: obscure,
          keyboardType: keyboardType,
          textInputAction: action,
          onFieldSubmitted: onSubmit,
          validator: (v) => (v == null || v.trim().isEmpty)
              ? _t('Champ requis', 'حقل مطلوب', 'Required')
              : null,
          style: _font(const TextStyle(
              color: Colors.white,
              fontSize: 15,
              fontWeight: FontWeight.w500)),
          cursorColor: Colors.white,
          decoration: InputDecoration(
            hintText: hint,
            hintStyle: _font(TextStyle(
                color: Colors.white.withValues(alpha: 0.38),
                fontSize: 14)),
            errorStyle: _font(const TextStyle(
                color: Colors.redAccent, fontSize: 11)),
            prefixIcon: Icon(icon, color: Colors.white60, size: 20),
            suffixIcon: suffix != null
                ? Padding(
                    padding: const EdgeInsetsDirectional.only(end: 12),
                    child: suffix)
                : null,
            suffixIconConstraints:
                const BoxConstraints(minWidth: 0, minHeight: 0),
            filled: true,
            fillColor: Colors.white.withValues(alpha: 0.1),
            contentPadding:
                const EdgeInsets.symmetric(horizontal: 4, vertical: 14),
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
              borderSide:
                  BorderSide(color: Colors.red.withValues(alpha: 0.7), width: 3.2),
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
