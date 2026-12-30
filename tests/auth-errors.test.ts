import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  LOGIN_ERROR_MESSAGES,
  resolveLoginErrorMessage,
} from "../src/lib/auth-errors";

describe("src/lib/auth-errors", () => {
  it("mengembalikan pesan database saat server PostgreSQL tidak aktif", () => {
    assert.equal(
      resolveLoginErrorMessage("DATABASE_UNAVAILABLE"),
      LOGIN_ERROR_MESSAGES.DATABASE_UNAVAILABLE
    );
  });

  it("mengembalikan pesan spesifik untuk akun ditangguhkan dan dinonaktifkan", () => {
    assert.equal(
      resolveLoginErrorMessage("ACCOUNT_SUSPENDED"),
      LOGIN_ERROR_MESSAGES.ACCOUNT_SUSPENDED
    );
    assert.equal(
      resolveLoginErrorMessage("ACCOUNT_DEACTIVATED"),
      LOGIN_ERROR_MESSAGES.ACCOUNT_DEACTIVATED
    );
  });

  it("jatuh kembali ke pesan kredensial salah untuk kode tidak dikenal", () => {
    assert.equal(
      resolveLoginErrorMessage("CredentialsSignin"),
      LOGIN_ERROR_MESSAGES.INVALID_CREDENTIALS
    );
    assert.equal(
      resolveLoginErrorMessage(undefined),
      LOGIN_ERROR_MESSAGES.INVALID_CREDENTIALS
    );
    assert.equal(
      resolveLoginErrorMessage("SOMETHING_ELSE"),
      LOGIN_ERROR_MESSAGES.INVALID_CREDENTIALS
    );
  });
});
