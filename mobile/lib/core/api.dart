import 'dart:convert';
import 'dart:typed_data';
import 'package:http/http.dart' as http;

class ApiException implements Exception {
  ApiException(this.message, [this.statusCode]);
  final String message;
  final int? statusCode;
  @override
  String toString() => message;
}

/// Talks to the same Next.js backend as the website.
/// Auth: Bearer token from login/register (PR #16), stored securely.
class ApiClient {
  ApiClient({http.Client? client, this.baseUrl = 'https://deufra.vercel.app'})
      : _client = client ?? http.Client();

  final http.Client _client;
  final String baseUrl;
  String? token;
  void Function()? onUnauthorized;

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        if (token != null) 'Authorization': 'Bearer $token',
      };

  Future<Map<String, dynamic>> get(String path) async {
    final res = await _client.get(Uri.parse('$baseUrl$path'), headers: _headers);
    return _decode(res);
  }

  /// Raw bytes (backend TTS mp3 from GET /api/tts).
  Future<Uint8List> getBytes(String path,
      {Map<String, String> query = const {}}) async {
    final uri = Uri.parse('$baseUrl$path').replace(queryParameters: query);
    final res = await _client.get(uri, headers: _headers);
    if (res.statusCode == 401) {
      onUnauthorized?.call();
      throw ApiException('Login required.', 401);
    }
    if (res.statusCode >= 400) {
      throw ApiException('Voice unavailable (${res.statusCode}).', res.statusCode);
    }
    return res.bodyBytes;
  }

  Future<Map<String, dynamic>> post(String path, Map<String, dynamic> body) async {
    final res = await _client.post(Uri.parse('$baseUrl$path'),
        headers: _headers, body: jsonEncode(body));
    return _decode(res);
  }

  Map<String, dynamic> _decode(http.Response res) {
    Map<String, dynamic> data = {};
    try {
      final decoded = jsonDecode(res.body);
      if (decoded is Map<String, dynamic>) data = decoded;
    } catch (_) {/* non-JSON body */}
    if (res.statusCode == 401) {
      onUnauthorized?.call();
      throw ApiException(data['error']?.toString() ?? 'Login required.', 401);
    }
    if (res.statusCode >= 400) {
      throw ApiException(
          data['error']?.toString() ?? 'Something went wrong (${res.statusCode}).',
          res.statusCode);
    }
    return data;
  }
}
