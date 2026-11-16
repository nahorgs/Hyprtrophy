# Development account setup — November 14, 2026

## Current state

The owner supplied development project reference `zzeplfxxiyhqxzomdksb`; the ignored `apps/mobile/.env.local` has the matching URL and publishable-format key. The key value was not printed or committed. Before migration, Auth health/settings returned HTTP 200 and Apple provider advertised `false`; PostgREST returned `PGRST205` for `account_profiles`. The owner confirmed this is disposable development and explicitly authorized migration. Supabase CLI 3.0.0 applied `20261114_account_profiles.sql`; remote migration history now shows local and remote version `20261114`. A repeat zero-row REST request returned HTTP 401 / PostgreSQL `42501`, consistent with the table existing while anonymous access is denied. Sign-in remains disabled. No user was created and no authenticated read/write, Apple setup or signed-device check has been performed. The CLI labels the project's base environment `production`; owner confirmation was used to establish that this specific project is disposable development.

This repo has an owner-scoped account migration and client write/read checks, but no verified hosted account row. Both account enable flags stay `false` in release and shared builds until deletion, authorization, privacy and signed-device checks pass. The Windows browser, iOS export and disposable CI database checks do not substitute for a signed iPhone test. [Supabase's error reference](https://supabase.com/docs/guides/api/rest/postgrest-error-codes) defines `PGRST205` as a table not found in the API schema cache.

The `preview` EAS build profile explicitly selects Expo's `preview` environment, and the `simulator` profile selects `development`; `testflight` and `release` retain their separate preview and production environments. The selected bundle ID is `com.nahorgs.hypertrophyiq` and is now configured in `apps/mobile/app.json`. It is a proposed identifier until Apple registration confirms availability; do not create the App ID or enable provider configuration until the Apple account holder confirms it is the desired permanent identity.

## Email and password development flow

The iPhone account screen now supports password signup and sign-in behind `EXPO_PUBLIC_ENABLE_EMAIL_SIGN_IN=true`. Both account flags remain false in shared and release builds. Signup waits for email confirmation; a user is shown as signed in only after server identity verification and account-row read-back. Only a refresh credential enters device-only SecureStore, and existing Apple refresh records remain readable.

A read-only request to the confirmed development project's public Auth settings on November 15 reported email provider `true` and `mailer_autoconfirm=false`, consistent with confirmation being required. Set a usable Site URL and allowed redirect for the confirmation link, then test it on an iPhone. Configure email delivery and rate limits before external testing. Password recovery code is implemented locally but requires the [six-digit recovery email template and device acceptance](EMAIL-RECOVERY-2026-11-15.md). In-app deletion and signed-device behavior remain open. The development migration has already been applied; an authorized account-row read-back still needs a confirmed real user.

## 1. Create the disposable Supabase development project

1. In the [Supabase dashboard](https://supabase.com/dashboard), confirm that `zzeplfxxiyhqxzomdksb` is the intended **development** project and is separate from eventual production. Keep the database password and any access token in a password manager; do not send them in chat or commit them.
2. The project URL and publishable-format key are already in the ignored `.env.local`. Confirm the key belongs to this project in its Connect dialog or Settings → API Keys. The publishable key is designed for the client; `service_role`, `sb_secret_…`, database passwords and management tokens never enter Expo environment variables or client code. [Supabase key guidance](https://supabase.com/docs/guides/getting-started/api-keys).
3. Leave `EXPO_PUBLIC_ENABLE_APPLE_SIGN_IN=false` and `EXPO_PUBLIC_ENABLE_EMAIL_SIGN_IN=false` while account deletion and native gates remain open. Expo SDK 58 loads `.env.local` for local commands and inlines `EXPO_PUBLIC_` values into the client bundle, so treat every such value as public. [Expo environment guidance](https://docs.expo.dev/guides/environment-variables/).

The migration was applied to this confirmed project. For future migrations, authenticate and link **only the development project**, inspect the dry run, and confirm the linked project reference before applying:

```powershell
npx supabase login
npx supabase link --project-ref zzeplfxxiyhqxzomdksb
npx supabase migration list --remote
npx supabase db push --dry-run --remote
npx supabase db push --remote
```

For this project, the verified migration command was `npx -y supabase@3.0.0 db push --remote --yes` after the dry run and the owner's explicit approval. The version pin matches the hosted policy-test CLI.

Do not use `db reset --remote`, production credentials, or `--include-seed`. The committed migration creates only `public.account_profiles` with owner read/insert policies and Auth-user cascade cleanup. The disposable CI database passed 12/12 pgTAP assertions, and the development migration was applied. An authenticated account-row read-back still needs a confirmed user. [Supabase CLI workflow](https://supabase.com/docs/guides/local-development/cli-workflows).

## 2. Configure native Apple sign-in

For a limited Expo Go experiment, [Supabase's Apple guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple) says to enable the Apple provider in **Authentication → Providers → Apple** and include `host.exp.Exponent` in Client IDs. [Expo's AppleAuthentication guide](https://docs.expo.dev/versions/latest/sdk/apple-authentication/) says the library can be tried in Expo Go on iOS, but its identifiers can differ from a standalone app. This experiment is not acceptance for a registered HypertrophyIQ build, account deletion, or App Store release. Keep shared/release sign-in disabled while the deletion gate is unfinished.

For the signed app, the account holder needs Apple Developer Program access to register the proposed App ID, enable **Sign in with Apple** on it, and create signing credentials through EAS. Then add `com.nahorgs.hypertrophyiq` to the development Supabase Apple provider's Client IDs. The existing `ios.usesAppleSignIn: true` and `expo-apple-authentication` plugin are configured. A native-only `signInWithIdToken` flow does **not** require the web OAuth Services ID/client-secret setup; those are needed if web/Android OAuth is added. Account deletion and Apple revocation still require separate server-side design and credentials. [Supabase native Apple setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple), [Expo signing requirements](https://docs.expo.dev/app-signing/apple-developer-program-roles-and-permissions/).

When the Expo account exists, link this app to an EAS project and place its actual project ID in Expo config. Configure the Expo **preview** environment with the development Supabase URL and publishable key, and keep **production** pointed at the later production project. The preview/testflight build profiles select preview; release selects production. Do not put server secrets in any `EXPO_PUBLIC_` variable. [EAS environments](https://docs.expo.dev/eas/environment-variables/usage/).

## 3. Acceptance before enabling version-one accounts

- Apply the migration to the hosted development project and inspect an authorized row read-back; test two distinct Apple accounts to confirm owner isolation and failed cross-account access.
- Deploy and test the implemented in-app deletion paths, server-side Auth deletion, Apple authorization exchange/token revocation, and the stated local-data keep/delete choice. Apple requires server-only `APPLE_CLIENT_ID`/`APPLE_CLIENT_SECRET` configuration and a fresh signed-device authorization; source and synthetic checks do not satisfy this gate. Sign-out alone is insufficient. See [deletion checkpoint](ACCOUNT-DELETION-2026-11-15.md).
- On a signed iPhone build, create an account, verify the actual `account_profiles` row, force-quit/relaunch and retrieve the same row; repeat expiry, offline/retry, revocation, deletion and second-device cases. Record build/device/project identifiers without tokens or personal data.
- Finish privacy, support, accessibility and release checks in the [App Store deployment todo](APP-STORE-DEPLOYMENT-TODO.md). Only then enable account creation in the appropriate build environment.

**Owner handoff:** confirm the supplied project is disposable development, then sign in to the Supabase CLI locally so migration history and the dry run can be inspected. The project URL/key are already configured locally. An Expo account and the later registered Apple bundle ID are still needed. Do not provide passwords, Apple `.p8` keys, service-role keys or access tokens in chat.

## Validation evidence

November 15 account-entry checkpoint: the Node 24 Windows pipeline passed 26/26 checks with a locked isolated install and hash-checked web/iOS/Android exports; a separate live npm audit reported zero advisories. Synthetic account tests cover email confirmation gating, email sign-in and restore, and legacy Apple records. No real email was delivered and no signed iPhone flow was tested. The account flags remain off.

At 2026-11-15 00:44:45 UTC, the full Windows pipeline passed **28/28 checks** using Node 24.22.1, including TypeScript, account SDK checks, release configuration, the live dependency audit, isolated locked install and isolated web/iOS/Android exports. `docs/local-validation.json` records `release_approved: false`. A first attempt using the shell's Node 20 failed tests that require `node:sqlite`; the supported Node 24 rerun passed them. These checks do not exercise a hosted project or signed iPhone. No visual UI changed; native accessibility and provider behavior remain untested.
