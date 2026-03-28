# Simplificação de Login e Autorização

Estado do documento: implementado (baseline validado em 2026-03-28)
Objetivo do documento: registo de decisão técnica, com contexto histórico e estado atual

## Contexto Histórico

Antes desta alteração, o login procurava utilizadores em 3 fontes, por ordem:

1. `donors`
2. `admins`
3. `institutions`

A validação estava centralizada em `AuthService`, mas a origem de credenciais estava distribuída. Isso aumentava a complexidade e podia gerar ambiguidade quando o mesmo email existia em mais de uma tabela.

## Objetivo da Mudança

Simplificar autenticação e autorização para um modelo consistente e previsível, mantendo o comportamento de roles (`admin`, `donor`, `institution`) e reduzindo lógica condicional no backend.

## Premissa Operacional Aplicada

Não vamos migrar dados históricos.

A equipa assume reset de base de dados em cada novo deployment, então a alteração pode ser feita com quebra de compatibilidade de schema sem esforço de data migration.

## Estado Atual Implementado (resumo técnico)

- Endpoint de login: `POST /auth/login`
- Credenciais consultadas apenas em `auth_accounts`
- Password hash com `bcrypt`
- JWT com `sub`, `email`, `role`, `accountId`
- `sub` permanece como id de perfil por compatibilidade com endpoints existentes
- Proteção de rotas via `JwtAuthGuard` + `RolesGuard`
- Tabelas de perfil (`donors`, `admins`, `institutions`) não persistem `password` nem `role`

## Modelo Implementado

Foi estabelecida uma fonte única de autenticação: tabela `auth_accounts`.

Campos definidos em `auth_accounts`:

1. `id` (uuid, PK)
2. `email` (unique, not null)
3. `password_hash` (not null)
4. `role` (enum: admin, donor, institution)
5. `profile_id` (uuid, not null)
6. `is_active` (boolean, default true)
7. `created_at`
8. `updated_at`

Observação: o modelo implementado usa `profile_id` e `role`; `profile_type` não foi necessário nesta iteração.

## Regras de Domínio Ativas

1. Email passa a ser globalmente único em `auth_accounts`.
2. Apenas `auth_accounts` participa no login.
3. Tabelas de perfil deixam de ser fonte de password para autenticação.
4. `role` usada no JWT passa a vir sempre de `auth_accounts`.
5. Guardas de autorização (`RolesGuard`) permanecem sem mudança de comportamento.
6. Tabelas de perfil não duplicam `role`, evitando drift com autorização.

## Plano de Implementação Executado (sem migração de dados)

### Fase 1: Modelo e módulo

1. Criar entidade `AuthAccount`.
2. Criar módulo `auth-accounts` com repository/service.
3. Adicionar seed inicial para contas default (admin e contas de teste, se aplicável).

### Fase 2: Refactor do login

1. Alterar `AuthService.validateUser` para consultar apenas `auth_accounts` por email.
2. Comparar password com `password_hash`.
3. Gerar JWT com `sub` (profile id), `role` e `accountId`.
4. Manter compatibilidade de `sub` para endpoints que já usam `req.user.userId`.

### Fase 3: Criação de utilizadores

1. Ao criar donor/admin/institution, criar também `auth_accounts` na mesma transação lógica.
2. Se criação de perfil falhar, rollback da conta (consistência).
3. Remover dependência de password em tabelas de perfil no fluxo de autenticação.

### Fase 4: Limpeza de código

1. Remover lookup em cascata donor/admin/institution no `AuthService`.
2. Eliminar métodos legados de lookup por perfil para autenticação (`findByEmail` em serviços de perfil), se sem uso.
3. Uniformizar DTOs de criação para deixar claro quem define credenciais.

### Fase 5: Verificação

1. Executar testes unitários de auth.
2. Executar testes e2e de endpoints com roles.
3. Validar cenários de login inválido, conta inativa e role mismatch.

## Impacto Esperado

- Menor complexidade cognitiva no login.
- Menor risco de colisão de email entre tabelas.
- Maior previsibilidade para autorização por role.
- Base pronta para evolução futura (refresh tokens, lockout, MFA, etc.).

## Riscos e Mitigações

1. Risco: inconsistência entre perfil e conta.
   Mitigação: criação/remoção em fluxo único com tratamento de erro e rollback.
2. Risco: regressão em endpoints que esperam `sub` como id do perfil.
   Mitigação: mapear usos atuais de `req.user.userId` e ajustar payload/lookup.
3. Risco: testes e seeds antigos quebrarem.
   Mitigação: atualizar factories e dados de teste na mesma PR.

## Critérios de Aceite

1. Login não consulta mais `donors`, `admins` e `institutions` diretamente.
2. Email único validado por `auth_accounts`.
3. Todos os endpoints protegidos mantêm acesso correto por role.
4. Build do backend passa; lint global permanece pendente fora do escopo desta alteração.
5. Testes de auth e e2e críticos passam.

## Estado da Implementação

1. Concluído: autenticação centralizada em `auth_accounts`.
2. Concluído: criação de donor/admin/institution passa a criar conta de autenticação associada.
3. Concluído: remoção de password das entidades de perfil.
4. Concluído: remoção de `role` redundante das entidades de perfil (`Admin`, `Donor`), mantendo `role` canónica em `auth_accounts`.
5. Concluído: e2e de registo + login por role e cenários de falha de autenticação.
6. Validado: modelo atual corresponde ao código em `backend/src/auth/auth.service.ts` e `backend/src/auth-accounts/entities/auth-account.entity.ts`.

## Fora de Escopo desta mudança

1. Migração de dados legados.
2. Refresh token.
3. MFA.
4. Alterações de frontend além do necessário para compatibilidade de payload.
