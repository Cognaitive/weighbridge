import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config.dart';

class ApiClient {
  ApiClient({this.token});

  String? token;

  Map<String, String> _headers({bool json = false}) => {
        if (json) 'Content-Type': 'application/json',
        if (token != null) 'Authorization': 'Bearer $token',
      };

  Uri _uri(String path) => Uri.parse('$apiBaseUrl$path');

  Future<Map<String, dynamic>> login(String username, String password) async {
    final res = await http.post(
      _uri('/auth/login'),
      headers: _headers(json: true),
      body: jsonEncode({'username': username, 'password': password}),
    );
    if (res.statusCode != 200) {
      final body = jsonDecode(res.body);
      throw Exception(body['error'] ?? 'Login failed');
    }
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<List<dynamic>> fetchProducts() async {
    final res = await http.get(_uri('/masters/products'), headers: _headers());
    if (res.statusCode != 200) throw Exception('Failed to load products');
    return (jsonDecode(res.body) as Map)['products'] as List<dynamic>;
  }

  Future<Map<String, dynamic>> vehicleContext(String vehicleNo) async {
    final res = await http.get(
      _uri('/vehicles/${Uri.encodeComponent(vehicleNo)}/context'),
      headers: _headers(),
    );
    if (res.statusCode != 200) throw Exception('Context failed');
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> firstWeight({
    required String vehicleNo,
    required int productId,
    required int weightKg,
    required List<int> readings,
    bool driverStatedTare = false,
  }) async {
    final res = await http.post(
      _uri('/tickets/first'),
      headers: _headers(json: true),
      body: jsonEncode({
        'vehicleNo': vehicleNo,
        'productId': productId,
        'weightKg': weightKg,
        'readings': readings,
        'driverStatedTare': driverStatedTare,
      }),
    );
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode != 201) throw Exception(body['error'] ?? 'First weight failed');
    return body;
  }

  Future<Map<String, dynamic>> secondWeight({
    required int ticketId,
    required int weightKg,
    required List<int> readings,
    bool driverStatedTare = false,
  }) async {
    final res = await http.post(
      _uri('/tickets/$ticketId/second'),
      headers: _headers(json: true),
      body: jsonEncode({
        'weightKg': weightKg,
        'readings': readings,
        'driverStatedTare': driverStatedTare,
      }),
    );
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode != 200) throw Exception(body['error'] ?? 'Second weight failed');
    return body;
  }

  Future<String> fetchSlip(int ticketId) async {
    final res = await http.get(_uri('/tickets/$ticketId/slip'), headers: _headers());
    if (res.statusCode != 200) throw Exception('Slip failed');
    return res.body;
  }

  Future<Map<String, dynamic>> printSlip(int ticketId) async {
    final res = await http.post(_uri('/tickets/$ticketId/print'), headers: _headers());
    if (res.statusCode != 200) throw Exception('Print failed');
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> fetchShiftCurrent() async {
    final res = await http.get(_uri('/shifts/current'), headers: _headers());
    if (res.statusCode != 200) throw Exception('Shift load failed');
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<void> openShift(int openingFloatPaise) async {
    final res = await http.post(
      _uri('/shifts/open'),
      headers: _headers(json: true),
      body: jsonEncode({'openingFloatPaise': openingFloatPaise}),
    );
    if (res.statusCode != 200) {
      final body = jsonDecode(res.body);
      throw Exception(body['error'] ?? 'Open shift failed');
    }
  }

  Future<Map<String, dynamic>> closeShift(int declaredCashPaise, {String? notes}) async {
    final res = await http.post(
      _uri('/shifts/close'),
      headers: _headers(json: true),
      body: jsonEncode({'declaredCashPaise': declaredCashPaise, if (notes != null) 'notes': notes}),
    );
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode != 200) throw Exception(body['error'] ?? 'Close failed');
    return body;
  }

  Future<Map<String, dynamic>> suggestPayment(int ticketId) async {
    final res = await http.get(_uri('/shifts/suggest/$ticketId'), headers: _headers());
    if (res.statusCode != 200) throw Exception('Suggest amount failed');
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> transferToSafe(int amountPaise, {String? note}) async {
    final res = await http.post(
      _uri('/shifts/transfer-safe'),
      headers: _headers(json: true),
      body: jsonEncode({'amountPaise': amountPaise, if (note != null) 'note': note}),
    );
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode != 200) throw Exception(body['error'] ?? 'Transfer failed');
    return body;
  }

  Future<Map<String, dynamic>> recordPayment({
    required int ticketId,
    required String method,
    required int amountPaise,
    String? ref,
  }) async {
    final res = await http.post(
      _uri('/tickets/$ticketId/payment'),
      headers: _headers(json: true),
      body: jsonEncode({
        'method': method,
        'amountPaise': amountPaise,
        if (ref != null) 'ref': ref,
      }),
    );
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode != 200) throw Exception(body['error'] ?? 'Payment failed');
    return body;
  }
}