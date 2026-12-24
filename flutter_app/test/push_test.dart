import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:student_practice_flutter/app.dart';

void main() {
  testWidgets('показывает токен и полученное сообщение', (tester) async {
    final token = Completer<String>();
    late PushMessageHandler deliver;
    var stopped = 0;
    await tester.pumpWidget(
      PracticeApp(
        enablePush: () => token.future,
        listenForPush: (handler) {
          deliver = handler;
          return () => stopped++;
        },
      ),
    );

    await tester.tap(find.text('Включить Push'));
    await tester.pump();
    expect(
      tester.widget<FilledButton>(find.byType(FilledButton)).onPressed,
      isNull,
    );

    token.complete('test-fcm-token');
    await tester.pumpAndSettle();
    expect(find.text('test-fcm-token'), findsOneWidget);
    expect(stopped, 1);

    deliver('Тест', 'Текст уведомления');
    await tester.pump();
    expect(
      find.text('Последнее сообщение: Тест · Текст уведомления'),
      findsOneWidget,
    );
    await tester.pumpWidget(const SizedBox.shrink());
    expect(stopped, 2);
  });

  testWidgets('показывает ошибку разрешения и снова включает кнопку', (
    tester,
  ) async {
    await tester.pumpWidget(
      PracticeApp(
        enablePush: () async => throw StateError('Разрешение не выдано.'),
        listenForPush: (_) => () {},
      ),
    );
    await tester.tap(find.text('Включить Push'));
    await tester.pumpAndSettle();
    expect(find.text('Ошибка: Разрешение не выдано.'), findsOneWidget);
    expect(find.text('Токен появится после разрешения'), findsOneWidget);
    expect(
      tester.widget<FilledButton>(find.byType(FilledButton)).onPressed,
      isNotNull,
    );
  });
}
