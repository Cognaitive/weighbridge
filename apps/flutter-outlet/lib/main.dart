import 'package:flutter/material.dart';

import 'screens/login_screen.dart';

void main() {
  runApp(const WeighbridgeApp());
}

class WeighbridgeApp extends StatelessWidget {
  const WeighbridgeApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Weighbridge',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF1F4E79)),
        useMaterial3: true,
      ),
      home: const LoginScreen(),
    );
  }
}