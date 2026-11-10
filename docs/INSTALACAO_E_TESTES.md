# Instalação, configuração e testes

## 1. Preparar o ambiente
Instale Node.js 20+ e MySQL 8+. No MySQL Workbench, abra e execute `database/schema.sql`. O script cria o banco `psicogest`, as tabelas, chaves e os três perfis.

## 2. Configurar o backend
Copie `backend/.env.example` para `backend/.env` e preencha os valores de conexão do MySQL. Defina `JWT_SECRET` como uma string aleatória forte. Não envie nem publique o arquivo `.env`.

## 3. Criar o primeiro administrador (uma vez)
O SQL não cria usuário administrador automaticamente. Para criá-lo com senha armazenada em bcrypt, abra um terminal na pasta `backend` e defina as variáveis de ambiente antes de executar o script. No PowerShell do Windows:

```powershell
$env:ADMIN_NOME="Administrador Demo"
$env:ADMIN_EMAIL="admin@psicogest.local"
$env:ADMIN_SENHA="EscolhaUmaSenhaForte123!"
npx tsx create-admin.ts
Remove-Item Env:ADMIN_NOME, Env:ADMIN_EMAIL, Env:ADMIN_SENHA
```

Substitua a senha de exemplo por uma senha própria para o ambiente local. Não reutilize senha pessoal. O script recusa e-mails já cadastrados. Não existe endpoint público de bootstrap.

## 4. Executar
Na pasta `backend`:

```bash
npm install
npm run dev
```

Abra `http://localhost:3000`. Para compilar TypeScript, execute `npm run build`.

## 5. Roteiro de testes manuais
Marque o resultado apenas após executar cada teste. Registre data, responsável, resultado, evidência e defeito observado.

| # | Teste | Resultado/data/evidência |
|---|---|---|
| 1 | Login com credenciais válidas | Aprovado — 09/11/2026 — teste manual no navegador |
| 2 | Login com senha incorreta retorna erro genérico | Aprovado — 09/11/2026 — teste manual no navegador |
| 3 | Acesso a `/api/dashboard` sem token retorna HTTP 401 | Aprovado — 09/11/2026 — teste via curl.exe |
| 4 | Perfil psicólogo tentando acessar `/api/users` recebe HTTP 403 | Aprovado — 09/11/2026 — teste via Console do navegador |
| 4.1 | Perfil atendente visualiza apenas Clientes/pacientes e Agenda | Aprovado — 09/11/2026 — teste manual no navegador |
| 5 | Administrador cadastra e lista usuário; a resposta não contém hash de senha | Aprovado — 09/11/2026 — teste via Console do navegador |
| 6 | Administrador cadastra psicólogo com usuário válido | Aprovado — 09/11/2026 — teste manual no navegador |
| 7 | Psicólogo cadastra e lista paciente vinculado | Aprovado — 09/11/2026 — teste manual no navegador |
| 8 | Psicólogo não consegue acessar paciente de outro profissional | Aprovado — 09/11/2026 — teste manual no navegador |
| 9 | Atendimento criado aparece na agenda | Aprovado — 09/11/2026 — teste manual no navegador |
| 10 | Conflito de horário do mesmo psicólogo é recusado | Aprovado — 09/11/2026 — teste manual no navegador |
| 11 | Cancelamento do atendimento aparece na agenda | Aprovado — 09/11/2026 — teste manual no navegador |
| 12 | Ações relevantes aparecem na auditoria administrativa | Aprovado — 09/11/2026 — teste manual no navegador |
| 13 | Reiniciar backend não apaga os dados persistidos no MySQL | Aprovado — 09/11/2026 — teste manual no navegador após reinicialização do backend |

## 6. Encerramento
No terminal que executa `npm run dev`, pressione `Ctrl+C`. O MySQL pode continuar ativo como serviço do Windows; parar o backend não apaga os dados do banco.

## 7. Limites da validação
A compilação TypeScript não substitui os testes de integração. Não declarar testes aprovados sem executá-los no ambiente configurado. Use somente dados fictícios.
