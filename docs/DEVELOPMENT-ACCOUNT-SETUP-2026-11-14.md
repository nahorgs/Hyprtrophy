# Development account setup — November 14, 2026

## Current state

The owner confirmed that neither a hosted development Supabase project nor Apple sign-in configuration exists yet. This repo has an owner-scoped account migration and client write/read checks, but no real hosted user or account row. An ignored `apps/mobile/.env.local` has been prepared with blank public project fields and `EXPO_PUBLIC_ENABLE_APPLE_SIGN_IN=false`; no Supabase project is linked. The flag stays `false` in release and shared builds until account deletion, authorization, privacy and signed-device checks pass. The Windows browser, iOS export and disposable CI database checks do not substitute for a signed iPhone test.

The `preview` EAS build profile now explicitly selects Expo's `preview` environment, and the `simulator` profile selects `development`; `testflight` and `release` retain their separate preview and production environments. This makes the intended project boundary visible in source. No EAS project ID, Apple bundle ID, Supabase URL or key has been invented.

## 1. Create the disposable Supabase development project

1. The account holder signs in to [Supabase](https://supabase.com/dashboard) and creates a project named **HypertrophyIQ Development** in an appropriate region. Keep the database password and any access token in a password manager; do not send them in chat or commit them. Keep this project separate from the eventual production project.
2. Record the project reference from the dashboard URL and obtain its project URL and **publishable** key from the project's Connect dialog or Settings → API Keys. The publishable key is designed for the client; `service_role`, `sb_secret_…`, database passwords and management tokens never enter Expo environment variables or client code. [Supabase key guidance](https://supabase.com/docs/guides/getting-started/api-keys).
3. Fill the already prepared ignored `apps/mobile/.env.local` with only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; leave `EXPO_PUBLIC_ENABLE_APPLE_SIGN_IN=false`. Expo SDK 58 loads `.env.local` for local commands and inlines `EXPO_PUBLIC_` values into the client bundle, so treat every such value as public. [Expo environment guidance](https://docs.expo.dev/guides/environment-variables/).

The migration can then be applied from the repository root. First authenticate and link **only the development project**, inspect the dry run, and confirm the linked project reference before applying:

```powershell
npx supabase login
npx supabase link --project-ref <development-project-ref>
npx supabase migration list --remote
npx supabase db push --dry-run --remote
npx supabase db push --remote
```

Do not use `db reset --remote`, production credentials, or `--include-seed`. The committed migration creates only `public.account_profiles` with owner read/insert policies and Auth-user cascade cleanup. The disposable CI database has passed 12/12 pgTAP assertions, but the new hosted development project still needs its own migration and authorized read-back check. [Supabase CLI workflow](https://supabase.com/docs/guides/local-development/cli-workflows).

## 2. Configure native Apple sign-in

For a limited Expo Go experiment, [Supabase's Apple guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple) says to enable the Apple provider in **Authentication → Providers → Apple** and include `host.exp.Exponent` in Client IDs. [Expo's AppleAuthentication guide](https://docs.expo.dev/versions/latest/sdk/apple-authentication/) says the library can be tried in Expo Go on iOS, but its identifiers can differ from a standalone app. This experiment is not acceptance for a registered HypertrophyIQ build, account deletion, or App Store release. Keep shared/release sign-in disabled while the deletion gate is unfinished.

For the signed app, the account holder needs Apple Developer Program access to register an App ID, choose the final `ios.bundleIdentifier`, enable **Sign in with Apple** on that App ID, and create signing credentials through EAS. Add that exact bundle ID to the development Supabase Apple provider's Client IDs. The existing `ios.usesAppleSignIn: true` and `expo-apple-authentication` plugin are already configured. A native-only `signInWithIdToken` flow does **not** require the web OAuth Services ID/client-secret setup; those are needed if web/Android OAuth is added. Account deletion and Apple revocation still require separate server-side design and credentials. [Supabase native Apple setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple), [Expo signing requirements](https://docs.expo.dev/app-signing/apple-developer-program-roles-and-permissions/).

When the Expo account exists, link this app to an EAS project and place its actual project ID in Expo config. Configure the Expo **preview** environment with the development Supabase URL and publishable key, and keep **production** pointed at the later production project. The preview/testflight build profiles select preview; release selects production. Do not put server secrets in any `EXPO_PUBLIC_` variable. [EAS environments](https://docs.expo.dev/eas/environment-variables/usage/).

## 3. Acceptance before enabling version-one accounts

- Apply the migration to the hosted development project and inspect an authorized row read-back; test two distinct Apple accounts to confirm owner isolation and failed cross-account access.
- Implement and test a confirmed in-app deletion path, server-side Auth deletion, applicable Apple token revocation, and the stated local-data keep/delete choice. Sign-out alone is insufficient. See [deletion design gate](ACCOUNT-ROW-PIPELINE-2026-11-14.md#deletion-design-gate).
- On a signed iPhone build, create an account, verify the actual `account_profiles` row, force-quit/relaunch and retrieve the same row; repeat expiry, offline/retry, revocation, deletion and second-device cases. Record build/device/project identifiers without tokens or personal data.
- Finish privacy, support, accessibility and release checks in the [App Store deployment todo](APP-STORE-DEPLOYMENT-TODO.md). Only then enable account creation in the appropriate build environment.

**Owner handoff:** create the development Supabase project and an Expo account first. To continue the repository work, provide the non-secret Supabase project reference, project URL and publishable key through a secure local configuration path, plus the chosen Apple bundle ID once registered. Do not provide passwords, Apple `.p8` keys, service-role keys or access tokens in chat.

## Validation evidence

At 2026-11-15 00:44:45 UTC, the full Windows pipeline passed **28/28 checks** using Node 24.22.1, including TypeScript, account SDK checks, release configuration, the live dependency audit, isolated locked install and isolated web/iOS/Android exports. `docs/local-validation.json` records `release_approved: false`. A first attempt using the shell's Node 20 failed tests that require `node:sqlite`; the supported Node 24 rerun passed them. These checks do not exercise a hosted project or signed iPhone. No visual UI changed; native accessibility and provider behavior remain untested.
