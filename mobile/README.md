# DeuFra Mobile

## Status (28 Dec 2026, PR #18 merged + mock answering)
Implemented: splash, login/register, choose-language, auth guard
(logout/401 -> Login), floating pill nav + centre mic, Home, Lessons
path + lesson player (24-question game, feedback on top, complete/XP),
Speaking (hybrid voice: phone speech-to-text, backend Pip TTS with
phone-voice fallback), Progress, Profile (theme, language switch,
logout), Flashcards, Quiz, Reading, Review, Mock exam (timed
answering matching the website test pattern: Listening / Reading /
Writing / Speaking, 4 × 25 = 100 points, auto-submit at zero,
website pass rules, result review with feedback on top, new paper),
Translator. All wired to live APIs with Bearer token in secure storage.
Verified: flutter analyze (no errors; pre-existing material.dart deprecation infos on new Flutter), flutter test 24/24.
Design: all screens matched to 28 Dec mockup sheets (auth, splash, choose-language, home, lessons path, speaking, progress, profile, flashcards, quiz, reading, review, mock, translator, lesson player/complete, floating nav).
Placeholders: drawn Pip until the real animated asset arrives.
APK/device test still pending: debug APK build was blocked in the VM
(Gradle proxy), so build locally or in CI before release testing.
