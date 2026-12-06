// Maps API failures while deleting the account to the problem the account screen shows (twin of account-model.ts).

import '../../core/api/api_client.dart';

enum DeleteAccountProblem { passwordMissing, wrongPassword, tooManyAttempts, unavailable, generic }

DeleteAccountProblem deleteAccountProblemFor(ApiException error) {
  if (error.code == 'wrong_password') return DeleteAccountProblem.wrongPassword;
  // Wrong passwords here count towards the same limit as failed sign-ins.
  if (error.statusCode == 429) return DeleteAccountProblem.tooManyAttempts;
  if (error.isNetworkError || error.statusCode >= 500) return DeleteAccountProblem.unavailable;
  return DeleteAccountProblem.generic;
}

/// A missing or wrong password belongs to the field; the other problems are about the request as a whole.
bool isPasswordProblem(DeleteAccountProblem? problem) =>
    problem == DeleteAccountProblem.passwordMissing || problem == DeleteAccountProblem.wrongPassword;
