begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'account-rls-one@example.test'),
  ('22222222-2222-4222-8222-222222222222', 'account-rls-two@example.test'),
  ('33333333-3333-4333-8333-333333333333', 'account-rls-three@example.test');
insert into public.account_profiles (user_id) values ('22222222-2222-4222-8222-222222222222');

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select is((select count(*)::integer from public.account_profiles), 0, 'Owner one cannot read owner two');
select lives_ok(
  $$insert into public.account_profiles (user_id) values ('11111111-1111-4111-8111-111111111111')$$,
  'Authenticated owner may create their row'
);
select results_eq(
  $$select user_id::text from public.account_profiles$$,
  $$values ('11111111-1111-4111-8111-111111111111'::text)$$,
  'Owner one reads only their persisted row'
);
select lives_ok(
  $$insert into public.account_profiles (user_id) values ('11111111-1111-4111-8111-111111111111') on conflict (user_id) do nothing$$,
  'Retrying account-row creation does not require update access'
);
select throws_ok(
  $$insert into public.account_profiles (user_id) values ('33333333-3333-4333-8333-333333333333')$$,
  '42501', null, 'Owner one cannot create owner three’s row'
);
select throws_ok(
  $$update public.account_profiles set created_at = now() where user_id = '11111111-1111-4111-8111-111111111111'$$,
  '42501', null, 'Client has no account-row update privilege'
);
select throws_ok(
  $$delete from public.account_profiles where user_id = '11111111-1111-4111-8111-111111111111'$$,
  '42501', null, 'Client has no account-row delete privilege'
);

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
select results_eq(
  $$select user_id::text from public.account_profiles$$,
  $$values ('22222222-2222-4222-8222-222222222222'::text)$$,
  'Owner two reads only their persisted row'
);

set local role anon;
set local request.jwt.claim.sub = '';
select throws_ok(
  $$select user_id from public.account_profiles$$,
  '42501', null, 'Unauthenticated client cannot select account rows'
);

reset role;
select lives_ok(
  $$delete from auth.users where id = '11111111-1111-4111-8111-111111111111'$$,
  'Auth-user deletion cascades to its account row'
);
select is((select count(*)::integer from public.account_profiles where user_id = '11111111-1111-4111-8111-111111111111'),
  0, 'Deleted user has no account row');
select is((select count(*)::integer from public.account_profiles where user_id = '22222222-2222-4222-8222-222222222222'),
  1, 'Deleting one user preserves another user account row');

select * from finish();
rollback;
