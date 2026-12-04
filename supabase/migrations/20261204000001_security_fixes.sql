-- Correções de segurança encontradas na base de dados de produção (2026-12-04).
-- Estas políticas aplicavam-se ao papel "public" (qualquer visitante ou utilizador),
-- não só ao service role. O service role ignora RLS, por isso não precisa delas.

-- Qualquer pessoa podia ler, alterar ou apagar TODOS os perfis (emails, IDs Stripe, plano).
drop policy if exists "Service role full access" on profiles;
-- Qualquer pessoa podia gerir a tabela plans.
drop policy if exists "Service role can manage plans" on plans;

-- Cada utilizador podia alterar o próprio "plan" para 'pro' sem pagar.
-- A app só escreve em profiles pelo servidor (webhook Stripe, service role).
drop policy if exists "Users can update own profile" on profiles;
drop policy if exists "profiles: update own" on profiles;
