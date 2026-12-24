import 'package:flutter/material.dart';

typedef PushMessageHandler = void Function(String title, String body);
typedef ListenForPush = VoidCallback Function(PushMessageHandler onMessage);

class PracticeApp extends StatelessWidget {
  const PracticeApp({
    super.key,
    required this.enablePush,
    required this.listenForPush,
  });

  final Future<String> Function() enablePush;
  final ListenForPush listenForPush;

  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'Flutter Web Push',
    theme: ThemeData(colorSchemeSeed: Colors.indigo, useMaterial3: true),
    home: PushHome(enablePush: enablePush, listenForPush: listenForPush),
  );
}

class PushHome extends StatefulWidget {
  const PushHome({
    super.key,
    required this.enablePush,
    required this.listenForPush,
  });

  final Future<String> Function() enablePush;
  final ListenForPush listenForPush;

  @override
  State<PushHome> createState() => _PushHomeState();
}

class _PushHomeState extends State<PushHome> {
  String _status = 'Готово к запросу разрешения';
  String _token = '';
  String _lastMessage = 'Пока сообщений нет';
  bool _busy = false;
  late VoidCallback _stopListening;

  @override
  void initState() {
    super.initState();
    _stopListening = widget.listenForPush(_showMessage);
  }

  void _showMessage(String title, String body) {
    if (!mounted) return;
    setState(() => _lastMessage = body.isEmpty ? title : '$title · $body');
  }

  @override
  void dispose() {
    _stopListening();
    super.dispose();
  }

  Future<void> _enable() async {
    setState(() {
      _busy = true;
      _token = '';
      _status = 'Подключаем уведомления…';
    });
    try {
      final token = await widget.enablePush();
      if (!mounted) return;
      _stopListening();
      _stopListening = widget.listenForPush(_showMessage);
      setState(() {
        _token = token;
        _status = 'Service worker активен. FCM-токен получен.';
      });
    } catch (error) {
      if (!mounted) return;
      final message = error is StateError ? error.message : error.toString();
      setState(() => _status = 'Ошибка: $message');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Flutter Web — Push')),
    body: Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 760),
        child: ListView(
          shrinkWrap: true,
          padding: const EdgeInsets.all(24),
          children: [
            Text(_status, style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: _busy ? null : _enable,
              child: const Text('Включить Push'),
            ),
            const SizedBox(height: 16),
            const Text('FCM-токен'),
            SelectableText(
              _token.isEmpty ? 'Токен появится после разрешения' : _token,
            ),
            const SizedBox(height: 24),
            Text('Последнее сообщение: $_lastMessage'),
          ],
        ),
      ),
    ),
  );
}
