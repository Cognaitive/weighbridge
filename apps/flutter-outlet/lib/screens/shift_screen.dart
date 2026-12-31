import 'package:flutter/material.dart';

import '../api/api_client.dart';

class ShiftScreen extends StatefulWidget {
  const ShiftScreen({super.key, required this.api});

  final ApiClient api;

  @override
  State<ShiftScreen> createState() => _ShiftScreenState();
}

class _ShiftScreenState extends State<ShiftScreen> {
  Map<String, dynamic>? _view;
  String? _error;
  final _openRs = TextEditingController(text: '0');
  final _declareRs = TextEditingController();

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final v = await widget.api.fetchShiftCurrent();
      setState(() {
        _view = v;
        _error = null;
      });
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  @override
  Widget build(BuildContext context) {
    final shift = _view?['shift'];
    final drawer = _view?['drawer'];
    return Scaffold(
      appBar: AppBar(title: const Text('Shift & drawer')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (_error != null) Text(_error!, style: const TextStyle(color: Colors.red)),
          Text(shift == null ? 'No open shift' : 'Shift #${shift['id']} open'),
          if (drawer != null)
            Text(
              'Expected cash: Rs ${((drawer['expectedCashPaise'] as num) / 100).toStringAsFixed(2)}',
            ),
          if (_view?['safe'] != null)
            Text(
              'Safe transfers: Rs ${((_view!['safe']['transferredTotalPaise'] as num) / 100).toStringAsFixed(2)}',
            ),
          const SizedBox(height: 16),
          TextField(controller: _openRs, decoration: const InputDecoration(labelText: 'Opening float Rs')),
          ElevatedButton(
            onPressed: () async {
              final rs = double.tryParse(_openRs.text) ?? 0;
              await widget.api.openShift((rs * 100).round());
              await _load();
            },
            child: const Text('Open shift'),
          ),
          const SizedBox(height: 24),
          TextField(controller: _declareRs, decoration: const InputDecoration(labelText: 'Declare cash Rs (close)')),
          ElevatedButton(
            onPressed: () async {
              final rs = double.tryParse(_declareRs.text) ?? 0;
              await widget.api.closeShift((rs * 100).round());
              await _load();
            },
            child: const Text('Close shift (manager)'),
          ),
          TextButton(onPressed: _load, child: const Text('Refresh')),
        ],
      ),
    );
  }
}