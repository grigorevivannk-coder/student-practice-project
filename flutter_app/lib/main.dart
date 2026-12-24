import 'dart:js_interop';

import 'package:flutter/widgets.dart';

import 'app.dart';

@JS('practicePush.enable')
external JSPromise<PushResult> _enableWebPush();

@JS('practicePush.listen')
external JSFunction _listenForWebPush(JSFunction onMessage);

extension type PushResult(JSObject _) implements JSObject {
  external String? get token;
  external String? get error;
}

Future<String> _enablePush() async {
  final result = await _enableWebPush().toDart;
  final token = result.token;
  if (token == null || token.isEmpty) {
    throw StateError(result.error ?? 'FCM-токен не получен.');
  }
  return token;
}

VoidCallback _listenForPush(PushMessageHandler onMessage) {
  final unsubscribe = _listenForWebPush(onMessage.toJS);
  return () => unsubscribe.callAsFunction();
}

void main() {
  runApp(
    const PracticeApp(enablePush: _enablePush, listenForPush: _listenForPush),
  );
}
