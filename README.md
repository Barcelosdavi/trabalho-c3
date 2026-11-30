# TaskSecure C3 — Aplicação Full-Stack no Ar

Aplicação completa com front-end integrado, API REST em Node.js + Express, Prisma ORM, autenticação JWT com rotação de tokens, controle de acesso por perfil (RBAC), testes automatizados com Jest + Supertest e deploy em nuvem.

## Link da Aplicação no Ar (Deploy)
- **URL Pública:** https://trabalho-c3.onrender.com

## Fluxo de Autenticação e Segurança
1. **Cadastro (`POST /api/auth/registrar`):** Validação com Zod, senha criptografada com `bcrypt` (salt 12), retorno `409` para e-mail duplicado e nenhuma senha exposta.
2. **Login (`POST /api/auth/login`):** Protegido com `express-rate-limit` (10 tentativas/15 min). Retorna `401` para senha incorreta e emite `accessToken` (15 min, com `sub`, `role` e `jti`) e `refreshToken` (7 dias, com `jti`).
3. **Rotação de Refresh Token (`POST /api/auth/refresh`):** Valida o token atual no banco, emite um novo par de tokens e invalida o anterior.
4. **Autorização (RBAC):** Middleware exige `Authorization: Bearer <token>`. Rotas `/api/admin/*` exigem perfil `ADMIN` (`403` para `USER`). Usuários `USER` alteram ou excluem apenas suas próprias tarefas.

## Tabela de Endpoints

| Método | Rota | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/registrar` | Público | Cadastra usuário (`USER` ou `ADMIN`) |
| `POST` | `/api/auth/login` | Público | Autentica e retorna tokens JWT |
| `POST` | `/api/auth/refresh` | Público | Rotaciona Access e Refresh Token |
| `GET` | `/api/auth/perfil` | Autenticado | Dados do usuário logado |
| `GET` | `/api/tarefas` | Autenticado | Lista tarefas |
| `POST` | `/api/tarefas` | Autenticado | Cria nova tarefa |
| `PUT` | `/api/tarefas/:id` | Dono / Admin | Atualiza tarefa |
| `DELETE` | `/api/tarefas/:id` | Dono / Admin | Exclui tarefa |
| `GET` | `/api/admin/usuarios` | Apenas `ADMIN` | Lista todos os usuários |
| `GET` | `/api/admin/auditoria` | Apenas `ADMIN` | Logs de auditoria |

## Execução Local
1. `npm install`
2. `cp .env.example .env`
3. `npx prisma generate && npx prisma db push`
4. `npm test`
5. `npm start`
