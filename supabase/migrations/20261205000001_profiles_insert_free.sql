-- Um utilizador só pode criar o próprio perfil com plano gratuito.
-- (Os perfis são criados pelo trigger on_auth_user_created e pelo webhook Stripe.)
drop policy if exists "profiles: insert own" on profiles;
create policy "profiles: insert own" on profiles for insert
  with check (auth.uid() = id and coalesce(plan, 'free') = 'free'
              and stripe_customer_id is null and stripe_subscription_id is null);
