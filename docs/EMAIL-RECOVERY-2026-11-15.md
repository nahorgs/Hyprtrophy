# Email password recovery — development handoff

The iPhone account screen has a reset-code path behind `EXPO_PUBLIC_ENABLE_EMAIL_SIGN_IN=true`. It requests a reset message with `resetPasswordForEmail`, verifies the six-digit code as a Supabase `recovery` OTP, checks the returned user against the entered email, updates the password, and discards the temporary session. It does not store the code, password, or recovery session in device storage.

## Development project configuration

In the confirmed disposable Supabase project, open **Authentication → Email Templates → Reset Password**. Replace the link-only body with a code message such as:

```html
<h2>Reset your HypertrophyIQ password</h2>
<p>Enter this code in the app to choose a new password:</p>
<p><strong>{{ .Token }}</strong></p>
<p>If you did not request a reset, you can ignore this email.</p>
```

Keep the email OTP length at six digits so it matches the current screen. Set a short expiry and review Supabase's email rate limits and delivery configuration before external testing. The same OTP expiry setting affects confirmation and recovery links. Do not put a service-role key or email-provider secret in Expo public variables. The code path is unusable with Supabase's default link-only recovery template; do not enable it for users until the template and delivery have been checked.

## Acceptance on a signed iPhone

1. Request recovery for a confirmed development email account and inspect the actual delivered code. The UI response must not disclose whether a different address exists.
2. Leave for Mail and return; the code entry screen must remain available. Enter a wrong or expired code and verify the old password still works.
3. Enter the valid code and a new password. Confirm the app returns to sign-in, the old password fails, the new password signs in, and the same `account_profiles` row is retrieved after relaunch.
4. Test offline request/retry, resend throttling, large text, VoiceOver, password manager/autofill and keyboard clearance. Check that no reset code, password, access token or refresh token appears in logs or URLs.

Synthetic service and Supabase SDK tests cover state retention, invalid inputs, server identity mismatch, password update and temporary-session cleanup. They do not establish email delivery, native UI behavior or hosted security. Both account flags remain off by default.

References: [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates), [password reset](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail), [OTP verification](https://supabase.com/docs/reference/javascript/auth-verifyotp).
