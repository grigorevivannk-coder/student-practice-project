import 'package:flutter/material.dart';

const _paper = Color(0xfff7f6f0);
const _surface = Color(0xfffffefa);
const _ink = Color(0xff232b25);
const _muted = Color(0xff535e55);
const _line = Color(0xffd7dcd3);
const _accent = Color(0xff244e3d);
const _tint = Color(0xffeaf0e8);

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
    theme: ThemeData(
      colorScheme: ColorScheme.fromSeed(
        seedColor: _accent,
        primary: _accent,
        onPrimary: Colors.white,
        surface: _surface,
        onSurface: _ink,
      ),
      scaffoldBackgroundColor: _paper,
      appBarTheme: const AppBarTheme(
        backgroundColor: _surface,
        foregroundColor: _ink,
        surfaceTintColor: Colors.transparent,
        shape: Border(bottom: BorderSide(color: _line)),
      ),
      useMaterial3: true,
    ),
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
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Scaffold(
      appBar: AppBar(title: const Text('Flutter Web — Push')),
      body: Align(
        alignment: Alignment.topCenter,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 624),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 36, 20, 36),
            children: [
              Text(
                'Push-уведомления',
                style: text.headlineLarge?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 10),
              Text(
                'Разрешите уведомления в браузере, чтобы получить токен для тестовой отправки.',
                style: text.bodyLarge?.copyWith(color: _muted),
              ),
              const SizedBox(height: 24),
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: _surface,
                  border: Border.all(color: _line),
                  borderRadius: BorderRadius.circular(9),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Align(
                      alignment: Alignment.centerLeft,
                      child: FilledButton(
                        onPressed: _busy ? null : _enable,
                        style: FilledButton.styleFrom(
                          minimumSize: const Size(0, 44),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(6),
                          ),
                        ),
                        child: const Text('Включить Push'),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Semantics(
                      container: true,
                      liveRegion: true,
                      child: Text(
                        _status,
                        style: text.bodyMedium?.copyWith(color: _muted),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text('FCM-токен', style: text.titleSmall),
                    const SizedBox(height: 6),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: _tint,
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: SelectableText(
                        _token.isEmpty
                            ? 'Токен появится после разрешения'
                            : _token,
                        style: text.bodyMedium?.copyWith(color: _accent),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              Semantics(
                container: true,
                liveRegion: true,
                child: Text(
                  'Последнее сообщение: $_lastMessage',
                  style: text.bodyLarge,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
