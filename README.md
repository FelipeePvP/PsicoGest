# PsicoGest — AV3 Projeto Integrador

Aplicação web acadêmica para gestão administrativa de psicólogos, clientes/pacientes e agenda de atendimentos. Executada localmente, sem necessidade de contratar hospedagem.

## Tecnologias
- Frontend: HTML, CSS e JavaScript.
- Backend: Node.js, Express e TypeScript.
- Banco: MySQL 8+.
- Autenticação: JWT; senhas armazenadas com bcrypt.

## Pré-requisitos
- Node.js 20 ou superior e npm.
- MySQL 8+ e MySQL Workbench (ou cliente equivalente).

## Instalação local
1. Abra o MySQL Workbench e execute o script `database/schema.sql`.
2. Entre em `backend` e copie `.env.example` para `.env`.
3. Edite `backend/.env` com as credenciais locais do MySQL e um `JWT_SECRET` forte e exclusivo. Não compartilhe o `.env`.
4. No terminal:

   ```bash
   cd backend
   npm install
   npm run dev
   ```

5. Acesse `http://localhost:3000`.

> O esquema cria tabelas e perfis, mas não cria automaticamente um usuário administrador. Siga `docs/INSTALACAO_E_TESTES.md` para criar o primeiro administrador localmente.

## Estrutura
- `frontend/`: interface web.
- `backend/src/`: API, autenticação e acesso ao banco.
- `database/schema.sql`: banco, tabelas, chaves e relações.
- `docs/`: instalação, testes, DER, dicionário de dados e materiais do relatório/pitch.

## Principais rotas existentes
| Método | Rota | Finalidade / acesso principal |
|---|---|---|
| POST | `/api/auth/login` | Autenticação |
| GET | `/api/health` | Verificação básica do servidor |
| GET | `/api/dashboard` | Indicadores após autenticação |
| GET/POST/PATCH | `/api/users` e `/api/users/:id` | Gestão de usuários (admin) |
| GET/POST | `/api/psychologists` | Gestão de psicólogos (admin) |
| GET/POST | `/api/patients` | Listar/criar pacientes conforme perfil |
| PUT/PATCH/DELETE | `/api/patients/:id` | Atualizar/inativar/excluir conforme rota e permissões implementadas |
| GET/POST | `/api/appointments` | Listar/criar atendimentos conforme perfil |
| PUT | `/api/appointments/:id` | Editar atendimento |
| PUT | `/api/appointments/:id/cancel` | Cancelar atendimento |
| GET | `/api/audit-logs` | Auditoria (admin) |

## Documentos para a entrega
- `docs/DER.md`: diagrama ER em Mermaid.
- `docs/DICIONARIO_DADOS.md`: dicionário das tabelas e campos.
- `docs/INSTALACAO_E_TESTES.md`: instalação e roteiro de testes.
- `docs/RELATORIO_DO_PROJETO.md` e `docs/Relatorio_PsicoGest.docx`: relatório para revisar e completar com nomes, turma, participação real e evidências.
- `docs/ROTEIRO_VIDEO_PITCH.md`: roteiro para demonstração.

## Antes da entrega
- Execute todos os testes documentados e registre resultados reais.
- Use apenas dados fictícios; não insira dados reais de pacientes.
- Complete nomes dos integrantes, turma, data, participação individual, capturas de tela e pitch exigidos pela disciplina.
- Não declare que testes passaram sem executá-los.
