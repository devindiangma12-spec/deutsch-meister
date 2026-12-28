import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'api.dart';

class SessionUser {
  const SessionUser({required this.id, required this.name, required this.email, this.languageChoice});
  final String id;
  final String name;
  final String email;
  final String? languageChoice; // 'de' | 'fr' | null (ask once)

  factory SessionUser.fromJson(Map<String, dynamic> j) => SessionUser(
        id: j['id']?.toString() ?? '',
        name: j['name']?.toString() ?? '',
        email: j['email']?.toString() ?? '',
        languageChoice: j['languageChoice']?.toString(),
      );

  SessionUser copyWith({String? languageChoice}) => SessionUser(
      id: id, name: name, email: email, languageChoice: languageChoice ?? this.languageChoice);
}

abstract class TokenStore {
  Future<String?> read();
  Future<void> write(String token);
  Future<void> clear();
}

/// Token lives in Keychain/Keystore, never plain preferences.
class SecureTokenStore implements TokenStore {
  SecureTokenStore([FlutterSecureStorage? storage])
      : _storage = storage ?? const FlutterSecureStorage();
  final FlutterSecureStorage _storage;
  static const _key = 'deufra_session_token';
  @override
  Future<String?> read() => _storage.read(key: _key);
  @override
  Future<void> write(String token) => _storage.write(key: _key, value: token);
  @override
  Future<void> clear() => _storage.delete(key: _key);
}

class MemoryTokenStore implements TokenStore {
  String? value;
  @override
  Future<String?> read() async => value;
  @override
  Future<void> write(String token) async => value = token;
  @override
  Future<void> clear() async => value = null;
}

enum AuthStatus { loading, loggedOut, needsLanguage, loggedIn }

/// Single source of truth for the auth guard: the app root rebuilds on
/// every change, so logout / 401 / expired token redirect to Login.
class AuthController extends ChangeNotifier {
  AuthController({required this.api, required this.store}) {
    api.onUnauthorized = () {
      if (_user != null) logout();
    };
  }

  final ApiClient api;
  final TokenStore store;
  SessionUser? _user;
  bool _loading = true;

  SessionUser? get user => _user;
  String get lang => _user?.languageChoice ?? 'de';

  AuthStatus get status {
    if (_loading) return AuthStatus.loading;
    if (_user == null) return AuthStatus.loggedOut;
    if (_user!.languageChoice == null) return AuthStatus.needsLanguage;
    return AuthStatus.loggedIn;
  }

  Future<void> restore() async {
    final token = await store.read();
    if (token == null || token.isEmpty) {
      _loading = false;
      notifyListeners();
      return;
    }
    api.token = token;
    try {
      // Sliding session: exchange still-valid token for a fresh 30-day one.
      final data = await api.post('/api/auth/refresh', {});
      await _accept(data);
    } catch (_) {
      try {
        final data = await api.get('/api/auth/me');
        final u = data['user'];
        if (u is Map<String, dynamic>) {
          _user = SessionUser.fromJson(u);
        } else {
          await _clear();
        }
      } catch (_) {
        await _clear();
      }
    }
    _loading = false;
    notifyListeners();
  }

  Future<String> forgotPassword(String email) async {
    final data = await api.post('/api/auth/forgot-password', {'email': email.trim()});
    return (data['message'] as String?) ??
        'If that email has a DeuFra account, a reset link is on its way.';
  }

  Future<void> login(String email, String password) async {
    final data = await api.post('/api/auth/login', {'email': email.trim(), 'password': password});
    await _accept(data);
    notifyListeners();
  }

  /// Returns a verify-your-email message when the account is pending
  /// verification (no session yet); null when logged in directly.
  Future<String?> register(String name, String email, String password, {String languageChoice = 'de'}) async {
    final data = await api.post('/api/auth/register', {
      'name': name.trim(),
      'email': email.trim(),
      'password': password,
      'languageChoice': languageChoice,
    });
    if (data['needsVerification'] == true) {
      return (data['message'] as String?) ??
          'Verify your email: open the link we sent, then log in.';
    }
    await _accept(data);
    notifyListeners();
    return null;
  }

  Future<String> resendVerification(String email) async {
    final data = await api.post('/api/auth/resend-verification', {'email': email.trim()});
    return (data['message'] as String?) ??
        'If that email is waiting for verification, a new link is on its way.';
  }

  Future<void> chooseLanguage(String choice) async {
    await api.post('/api/profile/language-choice', {'choice': choice});
    // Re-issue token so its claims carry the language.
    try {
      await _accept(await api.post('/api/auth/refresh', {}));
    } catch (_) {
      _user = _user?.copyWith(languageChoice: choice);
    }
    notifyListeners();
  }

  Future<void> logout() async {
    try {
      await api.post('/api/auth/logout', {});
    } catch (_) {/* stateless token: deleting it locally is the logout */}
    await _clear();
    notifyListeners();
  }

  Future<void> _accept(Map<String, dynamic> data) async {
    final token = data['token']?.toString();
    if (token != null && token.isNotEmpty) {
      api.token = token;
      await store.write(token);
    }
    final u = data['user'];
    if (u is Map<String, dynamic>) _user = SessionUser.fromJson(u);
  }

  Future<void> _clear() async {
    _user = null;
    api.token = null;
    await store.clear();
  }

  /// Test/preview helper: set a user without network.
  @visibleForTesting
  void debugSetUser(SessionUser? user) {
    _user = user;
    _loading = false;
    notifyListeners();
  }
}
