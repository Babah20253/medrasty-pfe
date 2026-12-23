import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../providers/language_provider.dart';

class OtpVerificationScreen extends StatefulWidget {
  final String phone;
  const OtpVerificationScreen({super.key, required this.phone});
  @override
  State<OtpVerificationScreen> createState() => _OtpVerificationScreenState();
}

class _OtpVerificationScreenState extends State<OtpVerificationScreen> {
  final List<TextEditingController> _ctrlList =
      List.generate(6, (_) => TextEditingController());
  final List<FocusNode> _focusList = List.generate(6, (_) => FocusNode());
  bool _loading = false;
  String _lang = 'fr'; // overwritten in build() from LanguageProvider
  int _secondsLeft = 300;
  Timer? _timer;

  String _t(String fr, String ar, String en) =>
      _lang == 'ar' ? ar : _lang == 'en' ? en : fr;

  TextStyle _font(TextStyle base) => _lang == 'ar'
      ? GoogleFonts.cairo(textStyle: base)
      : GoogleFonts.titilliumWeb(textStyle: base);

  @override
  void initState() {
    super.initState();
    _startTimer();
  }

  void _startTimer() {
    _timer?.cancel();
    _secondsLeft = 300;
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (_secondsLeft > 0) {
        setState(() => _secondsLeft--);
      } else {
        _timer?.cancel();
      }
    });
  }

  String _formatTime(int seconds) {
    final m = (seconds ~/ 60).toString().padLeft(2, '0');
    final s = (seconds % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  @override
  void dispose() {
    _timer?.cancel();
    for (final c in _ctrlList) { c.dispose(); }
    for (final f in _focusList) { f.dispose(); }
    super.dispose();
  }

  void _onChanged(String val, int index) {
    if (val.length == 1 && index < 5) {
      _focusList[index + 1].requestFocus();
    } else if (val.isEmpty && index > 0) {
      _focusList[index - 1].requestFocus();
    }
    setState(() {});
  }

  bool get _isFull => _ctrlList.every((c) => c.text.isNotEmpty);

  void _verify() async {
    if (!_isFull) return;
    HapticFeedback.mediumImpact();
    setState(() => _loading = true);
    await Future.delayed(const Duration(seconds: 1));
    if (mounted) {
      setState(() => _loading = false);
      context.push('/verified');
    }
  }

  void _resend() {
    for (final c in _ctrlList) { c.clear(); }
    _focusList[0].requestFocus();
    _startTimer();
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
                        _t('Code de vérification', 'رمز التحقق', 'Verification Code'),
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
                          'Veuillez entrer le code envoyé au\n${widget.phone}',
                          'أدخل الرمز المرسل إلى\n${widget.phone}',
                          'Please enter the code sent to\n${widget.phone}',
                        ),
                        style: _font(TextStyle(
                          color: Colors.white.withValues(alpha: 0.65),
                          fontSize: 14,
                          height: 1.6,
                        )),
                      ),
                      const SizedBox(height: 48),

                      // OTP boxes
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: List.generate(6, (i) => _buildOtpBox(i)),
                      ),
                      const SizedBox(height: 32),

                      // Resend
                      Center(
                        child: _secondsLeft > 0
                            ? RichText(
                                text: TextSpan(children: [
                                  TextSpan(
                                    text: _t(
                                      'Renvoyer dans ',
                                      'إعادة الإرسال خلال ',
                                      'Resend in ',
                                    ),
                                    style: _font(TextStyle(
                                      color: Colors.white.withValues(alpha: 0.60),
                                      fontSize: 13,
                                    )),
                                  ),
                                  TextSpan(
                                    text: _formatTime(_secondsLeft),
                                    style: _font(const TextStyle(
                                      color: Colors.white,
                                      fontSize: 13,
                                      fontWeight: FontWeight.w700,
                                    )),
                                  ),
                                ]),
                              )
                            : Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    _t("Vous n'avez pas reçu ? ", 'لم تستلم الرمز؟ ', "Didn't receive? "),
                                    style: _font(TextStyle(
                                      color: Colors.white.withValues(alpha: 0.60),
                                      fontSize: 13,
                                    )),
                                  ),
                                  GestureDetector(
                                    onTap: _resend,
                                    child: Text(
                                      _t('Renvoyer', 'إعادة إرسال', 'Resend OTP'),
                                      style: _font(const TextStyle(
                                        color: Colors.white,
                                        fontSize: 13,
                                        fontWeight: FontWeight.w700,
                                        decoration: TextDecoration.underline,
                                        decorationColor: Colors.white,
                                      )),
                                    ),
                                  ),
                                ],
                              ),
                      ),
                      const SizedBox(height: 40),

                      // Bouton Valider
                      SizedBox(
                        width: double.infinity,
                        height: 54,
                        child: GestureDetector(
                          onTap: (_loading || !_isFull) ? null : _verify,
                          child: Container(
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(
                                  alpha: _isFull ? 0.4 : 0.20),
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
                                      _t('Valider', 'تحقق', 'Verify'),
                                      style: _font(TextStyle(
                                        color: _isFull
                                            ? const Color(0xFF1E293B)
                                            : Colors.white.withValues(alpha: 0.5),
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
                  )),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildOtpBox(int index) {
    final hasValue = _ctrlList[index].text.isNotEmpty;
    return SizedBox(
      width: 48, height: 58,
      child: TextFormField(
        controller: _ctrlList[index],
        focusNode: _focusList[index],
        keyboardType: TextInputType.number,
        textAlign: TextAlign.center,
        maxLength: 1,
        inputFormatters: [FilteringTextInputFormatter.digitsOnly],
        onChanged: (v) => _onChanged(v, index),
        style: GoogleFonts.titilliumWeb(
          textStyle: TextStyle(
            color: hasValue ? const Color(0xFF1E293B) : Colors.white,
            fontSize: 22,
            fontWeight: FontWeight.w700,
          ),
        ),
        cursorColor: Colors.white,
        decoration: InputDecoration(
          counterText: '',
          filled: true,
          fillColor: Colors.white.withValues(alpha: hasValue ? 0.70 : 0.55),
          contentPadding: const EdgeInsets.symmetric(vertical: 14),
          enabledBorder: UnderlineInputBorder(
            borderRadius: BorderRadius.zero,
            borderSide: BorderSide(
                color: Colors.white.withValues(alpha: 0.55), width: 3.2),
          ),
          focusedBorder: const UnderlineInputBorder(
            borderRadius: BorderRadius.zero,
            borderSide: BorderSide(color: Colors.white, width: 3.8),
          ),
        ),
      ),
    );
  }
}
