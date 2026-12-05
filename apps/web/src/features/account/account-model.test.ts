// Unit tests for the account deletion form's error mapping.

import { describe, expect, it } from "vitest";

import { ApiError, NETWORK_ERROR_STATUS } from "@/lib/api/client";

import { deleteAccountErrorKey, isPasswordError } from "./account-model";

describe("deleteAccountErrorKey", () => {
  it("names a wrong password, too many attempts and an unreachable service", () => {
    expect(deleteAccountErrorKey(new ApiError(403, "wrong_password", ""))).toBe("wrongPassword");
    expect(deleteAccountErrorKey(new ApiError(429, "rate_limited", ""))).toBe("tooManyAttempts");
    expect(deleteAccountErrorKey(new ApiError(NETWORK_ERROR_STATUS, "network_error", ""))).toBe("unavailable");
    expect(deleteAccountErrorKey(new ApiError(503, "unavailable", ""))).toBe("unavailable");
  });

  it("falls back to a general message for anything else", () => {
    expect(deleteAccountErrorKey(new ApiError(422, "validation_error", ""))).toBe("generic");
    expect(deleteAccountErrorKey(new Error("boom"))).toBe("generic");
  });
});

describe("isPasswordError", () => {
  it("puts password problems on the field and the rest on the form", () => {
    expect(isPasswordError("wrongPassword")).toBe(true);
    expect(isPasswordError("passwordMissing")).toBe(true);
    expect(isPasswordError("tooManyAttempts")).toBe(false);
    expect(isPasswordError(null)).toBe(false);
  });
});
