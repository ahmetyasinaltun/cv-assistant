// Widget tests for the main flows against a scripted fake API: start-up retry, the account language, sign-in errors,
// the analyses list states, the sample result (fixes first, CV sheet with highlighted words), form validation, and
// deleting an analysis or the account.

import 'package:cv_assistant/app.dart';
import 'package:cv_assistant/core/session/session_controller.dart';
import 'package:cv_assistant/core/share/shared_links.dart';
import 'package:cv_assistant/core/theme/tokens.dart';
import 'package:cv_assistant/features/analysis/sample_analysis_screen.dart';
import 'package:cv_assistant/widgets/paper.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

import 'core/fake_api.dart';

Map<String, Object?> summaryJson(String id, String status, {int? score, String? fit}) => {
  'id': id,
  'status': status,
  'output_language': 'en',
  'resume_id': 'r1',
  'job_description_id': 'j$id',
  'resume_title': 'CV, October 2026',
  'job_title': 'Job $id',
  'company': 'Acme',
  'score': score,
  'fit_level': fit,
  'created_at': '2026-10-27T10:00:00Z',
  'completed_at': null,
};

Future<FakeApi> pumpApp(
  WidgetTester tester,
  FakeApi fake, {
  String? token,
  String device = 'en',
  SharedLinks? links,
}) async {
  final api = fake.build();
  final session = SessionController(api: api, tokens: MemoryTokenStore(token), deviceLanguage: device);
  await tester.pumpWidget(CvAssistantApp(api: api, session: session, links: links));
  await tester.pumpAndSettle();
  return fake;
}

/// Unmounts the app so screens that poll cancel their timers before the test ends.
Future<void> unmount(WidgetTester tester) => tester.pumpWidget(const SizedBox());

void main() {
  testWidgets('offers a retry when the server is unreachable, then opens the analyses list', (tester) async {
    final fake = FakeApi()
      ..offline = true
      ..on('GET /me', 200, userJson())
      ..on('GET /analyses', 200, []);
    await pumpApp(tester, fake, token: 'token-1');
    expect(find.text('Try again'), findsOneWidget);

    fake.offline = false;
    await tester.tap(find.text('Try again'));
    await tester.pumpAndSettle();
    expect(find.text('No analyses yet'), findsOneWidget);
    expect(find.text('New analysis'), findsOneWidget);
    await unmount(tester);
  });

  testWidgets('opens in the account language even on an English device', (tester) async {
    final fake = FakeApi()
      ..on('GET /me', 200, userJson(language: 'tr'))
      ..on('GET /analyses', 200, []);
    await pumpApp(tester, fake, token: 'token-1');

    expect(find.text('Analizler'), findsOneWidget);
    expect(find.text('Henüz analiz yok'), findsOneWidget);
    await unmount(tester);
  });

  testWidgets('a wrong password keeps the email and explains the problem', (tester) async {
    final fake = FakeApi()..on('POST /auth/login', 401, FakeApi.error('invalid_credentials'));
    await pumpApp(tester, fake);

    await tester.enterText(find.byType(TextField).at(0), 'ayse@example.com');
    await tester.enterText(find.byType(TextField).at(1), 'wrong-password');
    await tester.tap(find.widgetWithText(FilledButton, 'Sign in'));
    await tester.pumpAndSettle();

    expect(find.textContaining('do not match an account'), findsOneWidget);
    expect(find.text('ayse@example.com'), findsOneWidget);
  });

  testWidgets('empty sign-in fields are named before any request', (tester) async {
    final fake = await pumpApp(tester, FakeApi());

    await tester.tap(find.widgetWithText(FilledButton, 'Sign in'));
    await tester.pumpAndSettle();

    expect(find.text('Enter your email address.'), findsOneWidget);
    expect(find.text('Enter your password.'), findsOneWidget);
    expect(fake.requests, isEmpty);
  });

  testWidgets('the list shows a score, a running label and a failure', (tester) async {
    final fake = FakeApi()
      ..on('GET /me', 200, userJson())
      ..on('GET /analyses', 200, [
        summaryJson('1', 'completed', score: 77, fit: 'strong'),
        summaryJson('2', 'running'),
        summaryJson('3', 'failed'),
      ]);
    await pumpApp(tester, fake, token: 'token-1');

    expect(find.text('Strong fit'), findsOneWidget);
    expect(find.text('77'), findsOneWidget);
    expect(find.text('Analyzing'), findsOneWidget);
    expect(find.text('Could not complete'), findsOneWidget);
    await unmount(tester);
  });

  testWidgets('the sample puts fixes first and a fix opens the CV with its words highlighted', (tester) async {
    await pumpApp(tester, FakeApi());
    await tester.tap(find.text('Open the sample analysis'));
    await tester.pumpAndSettle();

    // The brand band continues the app bar without a gap of page ground between them.
    expect(tester.getTopLeft(find.byType(BandOverlap).first).dy, tester.getBottomLeft(find.byType(AppBar)).dy);

    final fixes = tester.getTopLeft(find.text('What to fix')).dy;
    final requirements = tester.getTopLeft(find.text('Requirements')).dy;
    expect(fixes, lessThan(requirements));

    // The weighted bar draws one visible segment per requirement (an empty box would collapse to zero height).
    final matchedSegments = find.byWidgetPredicate(
      (widget) =>
          widget is DecoratedBox &&
          widget.decoration is BoxDecoration &&
          (widget.decoration as BoxDecoration).color == Tokens.okMark,
    );
    expect(matchedSegments, findsWidgets);
    expect(tester.getSize(matchedSegments.first).height, 14);

    final showInCv = find.text('Show in the CV').first;
    await tester.ensureVisible(showInCv);
    await tester.pumpAndSettle();
    await tester.tap(showInCv);
    await tester.pumpAndSettle();
    // A highlighted CV word is a text span painted with a marker background.
    final highlighted = find.byWidgetPredicate((widget) {
      if (widget is! RichText) return false;
      var found = false;
      widget.text.visitChildren((span) {
        if (span is TextSpan && span.style?.background != null) found = true;
        return !found;
      });
      return found;
    });
    expect(highlighted, findsWidgets);
    expect(find.byType(SampleAnalysisScreen), findsOneWidget);
  });

  testWidgets('a link fills the posting fields, and a refusing site points to pasting', (tester) async {
    final fake = FakeApi()
      ..on('GET /me', 200, userJson())
      ..on('GET /analyses', 200, [])
      ..on('GET /resumes', 200, [])
      ..on('POST /job-descriptions/import', 200, {
        'title': 'Backend Intern',
        'company': 'Acme',
        'text': 'We are looking for a backend intern who writes Python services and their tests.',
        'source_url': 'https://www.linkedin.com/jobs/view/4475250238/',
      });
    await pumpApp(tester, fake, token: 'token-1');
    await tester.tap(find.text('New analysis'));
    await tester.pumpAndSettle();

    final link = find.widgetWithText(TextField, 'https://www.linkedin.com/jobs/view/…');
    final fill = find.widgetWithText(OutlinedButton, 'Fill in');
    await tester.ensureVisible(fill);
    await tester.pumpAndSettle();
    await tester.enterText(link, 'https://lnkd.in/x');
    await tester.tap(fill);
    await tester.pumpAndSettle();

    expect(find.text('Backend Intern'), findsOneWidget);
    expect(find.text('Acme'), findsOneWidget);
    // The note names the page the text came from, not the short link that was pasted.
    expect(find.text('Filled from linkedin.com. Check the job title and the text before you start.'), findsOneWidget);
    expect(fake.requests.where((request) => request.url.path == '/job-descriptions/import'), hasLength(1));

    fake.on('POST /job-descriptions/import', 502, {
      'error': {'code': 'link_blocked', 'message': ''},
    });
    // The hint gives way to the note, so the field is found by what it now holds.
    final filledLink = find.widgetWithText(TextField, 'https://lnkd.in/x');
    await tester.ensureVisible(fill);
    await tester.pumpAndSettle();
    await tester.enterText(filledLink, 'https://www.kariyer.net/is-ilani/x-1');
    await tester.tap(fill);
    await tester.pumpAndSettle();
    expect(
      find.text(
        'This page could not be read: kariyer.net does not allow it. Copy the posting text and paste it below.',
      ),
      findsOneWidget,
    );
    // A refused link leaves the fields as they were.
    expect(find.text('Backend Intern'), findsOneWidget);
    await unmount(tester);
  });

  testWidgets('a link shared from another app opens New analysis and reads the posting', (tester) async {
    const channel = MethodChannel('cv_assistant/share');
    final messenger = TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
    messenger.setMockMethodCallHandler(
      channel,
      (call) async => 'Bu ilana göz at: https://www.kariyer.net/is-ilani/x-1',
    );
    addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
    final links = SharedLinks();
    await links.start();

    final fake = FakeApi()
      ..on('GET /me', 200, userJson())
      ..on('GET /analyses', 200, [])
      ..on('GET /resumes', 200, [])
      ..on('POST /job-descriptions/import', 200, {
        'title': 'Kimya Mühendisi',
        'company': 'Beyköyü Gıda',
        'text': 'Gıda sektöründe faaliyet gösteren firmamızda bir Kimya Mühendisi arıyoruz; kalite süreçleri.',
        'source_url': 'https://www.kariyer.net/is-ilani/x-1',
      });
    await pumpApp(tester, fake, token: 'token-1', links: links);
    await tester.pumpAndSettle();

    expect(find.text('Kimya Mühendisi'), findsOneWidget);
    expect(find.text('Filled from kariyer.net. Check the job title and the text before you start.'), findsOneWidget);
    expect(links.pending, isNull);
    await unmount(tester);
  });

  testWidgets('starting an empty new analysis names each missing field', (tester) async {
    final fake = FakeApi()
      ..on('GET /me', 200, userJson())
      ..on('GET /analyses', 200, [])
      ..on('GET /resumes', 200, []);
    await pumpApp(tester, fake, token: 'token-1');
    await tester.tap(find.text('New analysis'));
    await tester.pumpAndSettle();

    final start = find.widgetWithText(FilledButton, 'Start analysis');
    // The screen's own list; the multiline fields are scrollables too.
    await tester.scrollUntilVisible(start, 200, scrollable: find.byType(Scrollable).first);
    await tester.tap(start);
    await tester.pumpAndSettle();

    expect(find.text('Give this CV a name.'), findsOneWidget);
    expect(find.text('Paste the text of your CV.'), findsOneWidget);
    expect(find.text('Add the job title.'), findsOneWidget);
    expect(find.text('Paste the text of the job posting.'), findsOneWidget);
    expect(fake.requests.where((request) => request.method == 'POST'), isEmpty);
    await unmount(tester);
  });

  testWidgets('an unverified account starts at the code screen, and the right code opens the list', (tester) async {
    final fake = FakeApi()
      ..on('GET /me', 200, userJson(verified: false))
      ..on('POST /me/email-verification/confirm', 422, FakeApi.error('code_invalid'))
      ..on('GET /analyses', 200, []);
    await pumpApp(tester, fake, token: 'token-1');
    expect(find.text('Verify your email'), findsOneWidget);
    expect(find.textContaining('ayse@example.com'), findsOneWidget);

    // Fewer than six digits are named before any request.
    await tester.enterText(find.byType(TextField), '123');
    await tester.tap(find.widgetWithText(FilledButton, 'Verify'));
    await tester.pumpAndSettle();
    expect(find.text('Enter the 6 digits from the email.'), findsOneWidget);
    expect(fake.requests.where((request) => request.method == 'POST'), isEmpty);

    await tester.enterText(find.byType(TextField), '111 111');
    await tester.tap(find.widgetWithText(FilledButton, 'Verify'));
    await tester.pumpAndSettle();
    expect(find.textContaining('This code is not correct'), findsOneWidget);

    fake.on('POST /me/email-verification/confirm', 200, userJson());
    await tester.enterText(find.byType(TextField), '123456');
    await tester.tap(find.widgetWithText(FilledButton, 'Verify'));
    await tester.pumpAndSettle();
    expect(find.text('No analyses yet'), findsOneWidget);
    final confirm = fake.requests.lastWhere((request) => request.url.path == '/me/email-verification/confirm');
    expect(confirm.body, contains('"code":"123456"'));
    await unmount(tester);
  });

  testWidgets('asking for a new code too early says to wait', (tester) async {
    final fake = FakeApi()
      ..on('GET /me', 200, userJson(verified: false))
      ..on('POST /me/email-verification', 429, FakeApi.error('rate_limited'));
    await pumpApp(tester, fake, token: 'token-1');

    await tester.tap(find.widgetWithText(OutlinedButton, 'Send a new code'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Wait a minute'), findsOneWidget);

    fake.on('POST /me/email-verification', 202, {'sent_to': 'ayse@example.com'});
    await tester.tap(find.widgetWithText(OutlinedButton, 'Send a new code'));
    await tester.pumpAndSettle();
    expect(find.textContaining('A new code is on its way'), findsOneWidget);
    await unmount(tester);
  });

  testWidgets('an analysis is deleted from its menu only after confirming, then the list shows without it', (
    tester,
  ) async {
    final fake = FakeApi()
      ..on('GET /me', 200, userJson())
      ..on('GET /analyses', 200, [summaryJson('1', 'failed')])
      ..on('GET /analyses/1', 200, {
        ...summaryJson('1', 'failed'),
        'result': null,
        'interview_questions': null,
        'error_code': 'ai_provider_error',
        'error_message': 'Provider down',
      })
      ..on('DELETE /analyses/1', 204);
    await pumpApp(tester, fake, token: 'token-1');
    await tester.tap(find.textContaining('Job 1'));
    await tester.pumpAndSettle();

    // Cancelling the dialog deletes nothing.
    await tester.tap(find.byTooltip('More options'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Delete analysis'));
    await tester.pumpAndSettle();
    expect(find.text('Delete this analysis?'), findsOneWidget);
    expect(find.textContaining('“Job 1”'), findsOneWidget);
    // The title is dark on the white dialog, not the brand band's white headline style.
    final title = tester.widget<RichText>(
      find.descendant(of: find.text('Delete this analysis?'), matching: find.byType(RichText)),
    );
    expect(title.text.style?.color, Tokens.ink);
    await tester.tap(find.text('Cancel'));
    await tester.pumpAndSettle();
    expect(fake.requests.where((request) => request.method == 'DELETE'), isEmpty);

    fake.on('GET /analyses', 200, <Object>[]);
    await tester.tap(find.byTooltip('More options'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Delete analysis'));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(FilledButton, 'Delete'));
    await tester.pumpAndSettle();

    expect(fake.requests.where((request) => request.method == 'DELETE').single.url.path, '/analyses/1');
    expect(find.text('Analysis deleted.'), findsOneWidget);
    expect(find.text('No analyses yet'), findsOneWidget);
    await unmount(tester);
  });

  testWidgets('the account is deleted from the account screen once the password is right', (tester) async {
    final fake = FakeApi()
      ..on('GET /me', 200, userJson())
      ..on('GET /analyses', 200, <Object>[])
      ..on('DELETE /me', 403, FakeApi.error('wrong_password'));
    await pumpApp(tester, fake, token: 'token-1');
    await tester.tap(find.byTooltip('Account'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Account').last);
    await tester.pumpAndSettle();
    expect(find.text('ayse@example.com'), findsOneWidget);
    expect(find.text('Verified'), findsOneWidget);

    // An empty password is named before any request.
    await tester.ensureVisible(find.widgetWithText(FilledButton, 'Delete my account'));
    await tester.tap(find.widgetWithText(FilledButton, 'Delete my account'));
    await tester.pumpAndSettle();
    expect(find.text('Enter your password to confirm.'), findsOneWidget);
    expect(fake.requests.where((request) => request.method == 'DELETE'), isEmpty);

    await tester.enterText(find.byType(TextField), 'not-my-password');
    await tester.ensureVisible(find.widgetWithText(FilledButton, 'Delete my account'));
    await tester.tap(find.widgetWithText(FilledButton, 'Delete my account'));
    await tester.pumpAndSettle();
    expect(find.text('That password is not correct.'), findsOneWidget);

    fake.on('DELETE /me', 204);
    await tester.enterText(find.byType(TextField), 'correct-password');
    await tester.ensureVisible(find.widgetWithText(FilledButton, 'Delete my account'));
    await tester.tap(find.widgetWithText(FilledButton, 'Delete my account'));
    await tester.pumpAndSettle();

    expect(find.text('Your account and all the data linked to it are deleted.'), findsOneWidget);
    expect(find.widgetWithText(FilledButton, 'Sign in'), findsOneWidget);
    await unmount(tester);
  });
}
