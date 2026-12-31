import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../api/api_client.dart';
import 'login_screen.dart';
import 'weigh_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key, required this.token, required this.user});

  final String token;
  final Map<String, dynamic> user;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<dynamic> _products = [];
  String? _error;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final client = ApiClient(token: widget.token);
      final list = await client.fetchProducts();
      setState(() => _products = list);
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      setState(() => _loading = false);
    }
  }

  Future<void> _logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('wb_token');
    await prefs.remove('wb_user');
    if (!mounted) return;
    Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const LoginScreen()));
  }

  @override
  Widget build(BuildContext context) {
    final name = widget.user['displayName'] ?? widget.user['username'];
    final role = widget.user['role'];

    return Scaffold(
      appBar: AppBar(
        title: const Text('Cabin home'),
        actions: [
          IconButton(onPressed: _logout, icon: const Icon(Icons.logout)),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Hello, $name', style: Theme.of(context).textTheme.headlineSmall),
            Text('Role: $role'),
            const SizedBox(height: 16),
            const Text('Products (masters API)'),
            if (_loading) const LinearProgressIndicator(),
            if (_error != null) Text(_error!, style: const TextStyle(color: Colors.red)),
            Expanded(
              child: ListView.builder(
                itemCount: _products.length,
                itemBuilder: (context, i) {
                  final p = _products[i] as Map<String, dynamic>;
                  return ListTile(title: Text('${p['code']} — ${p['name']}'));
                },
              ),
            ),
            FilledButton(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => WeighScreen(
                    token: widget.token,
                    products: _products,
                    user: widget.user,
                  ),
                ),
              ),
              child: const Text('Open cabin workflow'),
            ),
          ],
        ),
      ),
    );
  }
}