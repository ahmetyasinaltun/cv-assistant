// Account screen, opened from the account menu: the account's details and deleting it with all its data after
// typing the password again. On success the session ends and the app's gate shows sign-in with a short note.

import 'package:flutter/material.dart';

import '../../app_scope.dart';
import '../../core/api/api_client.dart';
import '../../core/theme/app_text.dart';
import '../../core/theme/tokens.dart';
import '../../l10n/app_localizations.dart';
import '../../widgets/form_parts.dart';
import '../../widgets/paper.dart';
import 'account_errors.dart';

class AccountScreen extends StatefulWidget {
  const AccountScreen({super.key});

  @override
  State<AccountScreen> createState() => _AccountScreenState();
}

class _AccountScreenState extends State<AccountScreen> {
  final _password = TextEditingController();
  final _passwordFocus = FocusNode();
  DeleteAccountProblem? _problem;
  bool _deleting = false;

  @override
  void dispose() {
    _password.dispose();
    _passwordFocus.dispose();
    super.dispose();
  }

  Future<void> _delete() async {
    final session = AppScope.of(context).session;
    // The root messenger outlives this screen, so the note shows on the sign-in screen the gate opens next.
    final messenger = ScaffoldMessenger.of(context);
    final deletedText = AppLocalizations.of(context).accountDeleted;
    if (_password.text.isEmpty) {
      setState(() => _problem = DeleteAccountProblem.passwordMissing);
      _passwordFocus.requestFocus();
      return;
    }
    setState(() {
      _deleting = true;
      _problem = null;
    });
    try {
      await session.deleteAccount(_password.text);
      messenger.showSnackBar(SnackBar(content: Text(deletedText)));
    } on ApiException catch (error) {
      if (error.isUnauthorized) {
        await session.expire();
        return;
      }
      if (!mounted) return;
      final problem = deleteAccountProblemFor(error);
      setState(() {
        _deleting = false;
        _problem = problem;
      });
      _password.clear();
      if (isPasswordProblem(problem)) _passwordFocus.requestFocus();
    }
  }

  String _problemText(AppLocalizations text, DeleteAccountProblem problem) => switch (problem) {
    DeleteAccountProblem.passwordMissing => text.accountDeletePasswordMissing,
    DeleteAccountProblem.wrongPassword => text.accountDeleteWrongPassword,
    DeleteAccountProblem.tooManyAttempts => text.accountDeleteTooManyAttempts,
    DeleteAccountProblem.unavailable => text.authErrorUnavailable,
    DeleteAccountProblem.generic => text.accountDeleteFailed,
  };

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final user = AppScope.of(context).session.user;
    return Scaffold(
      appBar: AppBar(title: Text(text.account)),
      body: SafeArea(
        top: false,
        child: SingleChildScrollView(
          padding: const EdgeInsets.only(bottom: 32),
          child: ReadableWidth(
            child: BandOverlap(
              overlap: 40,
              child: Padding(
                padding: screenPadding,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (user != null)
                      PaperSheet(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Semantics(header: true, child: Text(text.accountDetailsTitle, style: AppText.title)),
                            const SizedBox(height: 12),
                            _DetailRow(label: text.accountName, value: user.fullName),
                            const Rule(),
                            _DetailRow(
                              label: text.accountEmail,
                              value: user.email,
                              // Plain words: green and amber marks are kept for how a CV meets a requirement.
                              note: user.emailVerified ? text.accountVerified : text.accountNotVerified,
                            ),
                          ],
                        ),
                      ),
                    const SizedBox(height: 16),
                    PaperSheet(child: AutofillGroup(child: _deleteSection(text))),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _deleteSection(AppLocalizations text) {
    final problem = _problem;
    final onField = isPasswordProblem(problem);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Semantics(header: true, child: Text(text.accountDeleteTitle, style: AppText.title)),
        const SizedBox(height: 8),
        Text(text.accountDeleteBody, style: AppText.bodySmall),
        const SizedBox(height: 20),
        LabeledField(
          label: text.accountDeletePassword,
          controller: _password,
          focusNode: _passwordFocus,
          obscure: true,
          error: problem != null && onField ? _problemText(text, problem) : null,
          textInputAction: TextInputAction.done,
          autofillHints: const [AutofillHints.password],
          onSubmitted: (_) => _deleting ? null : _delete(),
        ),
        if (problem != null && !onField) ...[const SizedBox(height: 16), FormAlert(_problemText(text, problem))],
        const SizedBox(height: 20),
        Align(
          alignment: AlignmentDirectional.centerStart,
          child: FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Tokens.marker),
            onPressed: _deleting ? null : _delete,
            child: Text(_deleting ? text.accountDeleting : text.accountDeleteButton),
          ),
        ),
      ],
    );
  }
}

class _DetailRow extends StatelessWidget {
  const _DetailRow({required this.label, required this.value, this.note});

  final String label;
  final String value;
  final String? note;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 12),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: AppText.meta),
        const SizedBox(height: 2),
        Text(value, style: AppText.body.copyWith(fontWeight: FontWeight.w500, color: Tokens.ink)),
        if (note != null) ...[const SizedBox(height: 2), Text(note!, style: AppText.meta.copyWith(color: Tokens.inkSoft))],
      ],
    ),
  );
}
