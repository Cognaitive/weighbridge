import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:web_socket_channel/web_socket_channel.dart';

import '../api/api_client.dart';
import '../config.dart';

class WeighScreen extends StatefulWidget {
  const WeighScreen({
    super.key,
    required this.token,
    required this.products,
    required this.user,
  });

  final String token;
  final List<dynamic> products;
  final Map<String, dynamic> user;

  @override
  State<WeighScreen> createState() => _WeighScreenState();
}

class _WeighScreenState extends State<WeighScreen> {
  final _vehicle = TextEditingController();
  final _ticketId = TextEditingController();
  final _payRs = TextEditingController();
  final _payRef = TextEditingController();
  final _openRs = TextEditingController(text: '0');
  final _safeRs = TextEditingController();
  final _closeRs = TextEditingController();

  final List<int> _readings = [];
  int? _liveKg;
  bool _stable = false;
  WebSocketChannel? _channel;
  int? _productId;
  bool _driverStatedTare = false;
  String _payMethod = 'cash';
  String? _slip;
  String? _error;
  Map<String, dynamic>? _shiftView;
  String _role = 'operator';

  ApiClient get _api => ApiClient(token: widget.token);

  bool get _isManager => _role == 'manager' || _role == 'owner';

  @override
  void initState() {
    super.initState();
    _role = widget.user['role'] as String? ?? 'operator';
    if (widget.products.isNotEmpty) {
      _productId = widget.products.first['id'] as int;
    }
    _refreshShift();
  }

  @override
  void dispose() {
    _channel?.sink.close();
    _vehicle.dispose();
    _ticketId.dispose();
    _payRs.dispose();
    _payRef.dispose();
    _openRs.dispose();
    _safeRs.dispose();
    _closeRs.dispose();
    super.dispose();
  }

  Future<void> _refreshShift() async {
    try {
      final v = await _api.fetchShiftCurrent();
      if (!mounted) return;
      setState(() {
        _shiftView = v;
        _error = null;
      });
      final drawer = v['drawer'] as Map<String, dynamic>?;
      if (drawer != null) {
        _closeRs.text = '${(drawer['expectedCashPaise'] as num) / 100}';
      }
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    }
  }

  void _connectScale() {
    final base = apiBaseUrl.replaceFirst('http', 'ws');
    _channel = WebSocketChannel.connect(Uri.parse('$base/weight/live'));
    _channel!.stream.listen((msg) {
      final d = jsonDecode(msg as String) as Map<String, dynamic>;
      setState(() {
        _liveKg = d['kg'] as int;
        _stable = d['stable'] as bool? ?? false;
      });
    });
  }

  void _capture() {
    if (_liveKg == null || _readings.length >= 8) return;
    setState(() => _readings.add(_liveKg!));
  }

  int _rsToPaise(String rs) => ((double.tryParse(rs) ?? 0) * 100).round();

  Future<void> _first() async {
    setState(() => _error = null);
    try {
      if (_readings.length < 8) throw Exception('Capture 8 stable readings');
      final r = await _api.firstWeight(
        vehicleNo: _vehicle.text.trim(),
        productId: _productId!,
        weightKg: _readings.last,
        readings: _readings,
      );
      final ticket = r['ticket'] as Map<String, dynamic>;
      _ticketId.text = '${ticket['id']}';
      setState(() {
        _readings.clear();
        _slip = null;
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('IN ${ticket['serial']}')));
      }
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _second() async {
    setState(() => _error = null);
    final id = int.tryParse(_ticketId.text.trim());
    if (id == null) {
      setState(() => _error = 'Enter ticket id');
      return;
    }
    try {
      if (_readings.length < 8) throw Exception('Capture 8 readings');
      final r = await _api.secondWeight(
        ticketId: id,
        weightKg: _readings.last,
        readings: _readings,
        driverStatedTare: _driverStatedTare,
      );
      final ticket = r['ticket'] as Map<String, dynamic>;
      setState(() {
        _readings.clear();
        _slip = null;
      });
      final sug = await _api.suggestPayment(id);
      _payRs.text = '${((sug['suggestedAmountPaise'] as num) / 100).toStringAsFixed(2)}';
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('OUT · net ${ticket['netKg']} kg — record payment')),
        );
      }
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _payAndPrint() async {
    final id = int.tryParse(_ticketId.text.trim());
    if (id == null) return;
    try {
      await _api.recordPayment(
        ticketId: id,
        method: _payMethod,
        amountPaise: _rsToPaise(_payRs.text),
        ref: _payRef.text.trim().isEmpty ? null : _payRef.text.trim(),
      );
      final slip = await _api.printSlip(id);
      setState(() => _slip = slip['slip'] as String?);
      await _refreshShift();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Payment + slip saved')));
      }
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _openShift() async {
    try {
      await _api.openShift(_rsToPaise(_openRs.text));
      await _refreshShift();
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Shift opened')));
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Widget _step(String n, String title, List<Widget> children) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Step $n — $title', style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 12),
            ...children,
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final shift = _shiftView?['shift'] as Map<String, dynamic>?;
    final drawer = _shiftView?['drawer'] as Map<String, dynamic>?;
    final safe = _shiftView?['safe'] as Map<String, dynamic>?;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Cabin workflow'),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: Center(
              child: Text(shift == null ? 'No shift' : 'Shift #${shift['id']}'),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (_error != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Text(_error!, style: const TextStyle(color: Colors.red)),
            ),
          _step('1', 'Scale', [
            Text('Live: ${_liveKg ?? '—'} kg${_stable ? ' ✓' : ''}', style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 8),
            const Text('8 readings · within 10 kg'),
            const SizedBox(height: 8),
            GridView.count(
              crossAxisCount: 4,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              mainAxisSpacing: 8,
              crossAxisSpacing: 8,
              childAspectRatio: 1.4,
              children: List.generate(8, (i) {
                final filled = i < _readings.length;
                return DecoratedBox(
                  decoration: BoxDecoration(
                    color: filled ? const Color(0xFFE0F2FE) : const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: filled ? const Color(0xFF7DD3FC) : const Color(0xFFCBD5E1)),
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text('${i + 1}/8', style: const TextStyle(fontSize: 11, color: Color(0xFF64748B))),
                      Text(filled ? '${_readings[i]} kg' : '—', style: const TextStyle(fontWeight: FontWeight.w700)),
                    ],
                  ),
                );
              }),
            ),
            FilledButton(onPressed: _connectScale, child: const Text('Connect live weight')),
            FilledButton(
              onPressed: _readings.length >= 8 ? null : _capture,
              child: Text('Add reading (${_readings.length}/8)'),
            ),
          ]),
          _step('2', 'First weight (IN)', [
            TextField(controller: _vehicle, decoration: const InputDecoration(labelText: 'Vehicle')),
            DropdownButton<int>(
              value: _productId,
              items: widget.products
                  .map((p) => DropdownMenuItem(value: p['id'] as int, child: Text('${p['code']} — ${p['name']}')))
                  .toList(),
              onChanged: (v) => setState(() => _productId = v),
            ),
            FilledButton(onPressed: _first, child: const Text('Save first weight')),
          ]),
          _step('3', 'Second weight (OUT)', [
            TextField(controller: _ticketId, decoration: const InputDecoration(labelText: 'Ticket id')),
            CheckboxListTile(
              value: _driverStatedTare,
              onChanged: (v) => setState(() => _driverStatedTare = v ?? false),
              title: const Text('Driver-stated tare on slip'),
              controlAffinity: ListTileControlAffinity.leading,
            ),
            FilledButton(onPressed: _second, child: const Text('Complete OUT')),
          ]),
          _step('4', 'Payment & shift', [
            if (drawer != null)
              Text(
                'Expected cash: Rs ${((drawer['expectedCashPaise'] as num) / 100).toStringAsFixed(2)}',
              ),
            DropdownButton<String>(
              value: _payMethod,
              items: const [
                DropdownMenuItem(value: 'cash', child: Text('Cash')),
                DropdownMenuItem(value: 'card', child: Text('Card')),
                DropdownMenuItem(value: 'credit', child: Text('Prepaid / credit')),
                DropdownMenuItem(value: 'b2b', child: Text('B2B monthly')),
              ],
              onChanged: (v) => setState(() => _payMethod = v ?? 'cash'),
            ),
            TextField(controller: _payRs, decoration: const InputDecoration(labelText: 'Amount Rs')),
            TextField(controller: _payRef, decoration: const InputDecoration(labelText: 'Reference / note')),
            FilledButton(onPressed: _payAndPrint, child: const Text('Record payment & save slip')),
            const Divider(),
            TextField(controller: _openRs, decoration: const InputDecoration(labelText: 'Opening float Rs')),
            OutlinedButton(onPressed: _openShift, child: const Text('Open shift')),
            OutlinedButton(onPressed: _refreshShift, child: const Text('Refresh drawer')),
            if (_isManager) ...[
              const SizedBox(height: 8),
              TextField(controller: _safeRs, decoration: const InputDecoration(labelText: 'Transfer to safe Rs')),
              OutlinedButton(
                onPressed: () async {
                  try {
                    await _api.transferToSafe(_rsToPaise(_safeRs.text), note: 'Flutter cabin');
                    await _refreshShift();
                  } catch (e) {
                    setState(() => _error = e.toString());
                  }
                },
                child: const Text('Transfer to safe'),
              ),
              TextField(controller: _closeRs, decoration: const InputDecoration(labelText: 'Declare cash Rs (close)')),
              OutlinedButton(
                onPressed: () async {
                  try {
                    final r = await _api.closeShift(_rsToPaise(_closeRs.text));
                    await _refreshShift();
                    if (mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text('Closed · variance ${r['variancePaise']}')),
                      );
                    }
                  } catch (e) {
                    setState(() => _error = e.toString());
                  }
                },
                child: const Text('Close shift'),
              ),
            ],
            if (!_isManager && safe == null)
              const Text('Safe totals hidden for operator.', style: TextStyle(color: Colors.black54)),
            if (safe != null)
              Text('Safe moved: Rs ${((safe['transferredTotalPaise'] as num) / 100).toStringAsFixed(2)}'),
          ]),
          if (_slip != null) SelectableText(_slip!),
        ],
      ),
    );
  }
}