import 'package:flutter/material.dart';

class DeuFraColors {
  static const red = Color(0xFFDC2626);
  static const redDark = Color(0xFF991B1B);
  static const blue = Color(0xFF2563EB);
  static const ink = Color(0xFF18181B);
  static const muted = Color(0xFF71717A);
  static const border = Color(0xFFE4E4E7);
  static const surface = Color(0xFFFAFAFA);
  static const amberBg = Color(0xFFFFFBEB);
  static const amber = Color(0xFFD97706);
  static const green = Color(0xFF16A34A);
}

ThemeData deuFraTheme(Brightness brightness) {
  final dark = brightness == Brightness.dark;
  final scheme = ColorScheme.fromSeed(
    seedColor: DeuFraColors.red,
    brightness: brightness,
    primary: DeuFraColors.red,
    secondary: DeuFraColors.blue,
  );
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: dark ? const Color(0xFF09090B) : Colors.white,
    fontFamilyFallback: const ['Nunito', 'Roboto'],
    textTheme: const TextTheme(
      headlineMedium: TextStyle(fontWeight: FontWeight.w800, letterSpacing: -0.5),
      titleLarge: TextStyle(fontWeight: FontWeight.w800),
      titleMedium: TextStyle(fontWeight: FontWeight.w700),
    ),
    cardTheme: CardThemeData(
      elevation: 0,
      color: dark ? const Color(0xFF18181B) : Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
        side: BorderSide(color: dark ? const Color(0xFF27272A) : DeuFraColors.border),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: dark ? const Color(0xFF18181B) : DeuFraColors.surface,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: DeuFraColors.border),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: DeuFraColors.border),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: DeuFraColors.red, width: 2),
      ),
    ),
    chipTheme: ChipThemeData(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
      side: const BorderSide(color: DeuFraColors.border),
    ),
  );
}
