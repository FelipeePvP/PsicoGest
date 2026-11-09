# PsicoGest — Plataforma de Gestão para Profissionais de Psicologia

**Disciplina:** Desenvolvimento Dinâmico
**Instituição:** Centro Universitário Jorge Amado
**Professor:** Celso Barreto
**Integrantes:** Felipe Ferreira do Sacramento // Gabriel Coelho de Jesus Lopes
**Turma:** Análise e Desenvolvimento de Sistemas - ADS
**Data:** 30/11/2026

## 1. Resumo do produto
O PsicoGest é uma proposta de aplicação web para centralizar tarefas administrativas de profissionais de Psicologia, permitindo organizar cadastros de usuários, profissionais, clientes/pacientes e atendimentos. A solução busca reduzir a fragmentação de informações em planilhas e agendas isoladas e oferecer controle de acesso por perfil.

## 2. Contexto e situação-problema
O cenário descrito na AV3 apresenta organizações que mantêm informações distribuídas em arquivos e ferramentas diferentes. Isso dificulta consultas, gera retrabalho e aumenta o risco de acesso indevido. O produto propõe centralizar as informações administrativas em uma aplicação com interface web, API e banco relacional.

## 3. Objetivos
### Objetivo geral
Desenvolver uma aplicação web integrada para apoiar a gestão administrativa de profissionais de Psicologia, com persistência em MySQL e controle de acesso.

### Objetivos específicos
- Implementar autenticação e perfis de acesso.
- Permitir gerenciamento de usuários e cadastros de clientes/pacientes.
- Registrar ações administrativas relevantes.
- Disponibilizar uma agenda de atendimentos como funcionalidade adicional.
- Documentar instalação, estrutura do banco, API e testes.

## 4. Público-alvo e perfis
- **Administrador:** gerencia usuários, perfis e cadastros e consulta logs.
- **Psicólogo:** consulta clientes vinculados, cadastra pacientes e visualiza atendimentos permitidos.
- **Atendente:** acessa os módulos de clientes/pacientes e agenda, sem permissão para gerenciar usuários ou consultar a auditoria administrativa.

## 5. Requisitos funcionais
- RF01: O sistema deve autenticar usuários por e-mail e senha.
- RF02: O sistema deve bloquear rotas internas para usuários não autenticados.
- RF03: O administrador deve cadastrar e listar usuários.
- RF04: O administrador deve alterar situação e perfil de usuários.
- RF05: O administrador deve cadastrar profissionais de Psicologia.
- RF06: Usuários autorizados devem cadastrar e listar clientes/pacientes.
- RF07: Psicólogos devem visualizar apenas pacientes vinculados ao próprio perfil.
- RF08: O sistema deve registrar operações relevantes.
- RF09: Usuários autorizados devem consultar a agenda de atendimentos.
- RF10: O sistema deve exibir indicadores resumidos no painel.

## 6. Requisitos não funcionais
- RNF01: O back-end deve ser desenvolvido em Node.js com TypeScript.
- RNF02: O banco deve ser MySQL.
- RNF03: Senhas devem ser armazenadas usando hash.
- RNF04: A interface deve ser responsiva.
- RNF05: O sistema deve validar entradas e tratar erros sem revelar segredos.
- RNF06: Dados de demonstração devem ser inteiramente fictícios.
- RNF07: Configurações secretas devem ser mantidas em variáveis de ambiente.

## 7. Regras de negócio
- Apenas usuários autenticados acessam módulos internos.
- Apenas administradores gerenciam perfis e situação dos usuários.
- Um usuário não pode elevar a própria permissão.
- Senhas nunca devem ser retornadas pela API.
- Psicólogos acessam somente registros vinculados e permitidos.
- Registros relevantes devem ser preservados; quando adequado, inativar em vez de excluir.
- Toda entrada deve ser validada no servidor.
- A exclusão de pacientes com agendamentos vinculados é bloqueada para preservar o histórico dos atendimentos.

## 8. Arquitetura e tecnologias
A interface HTML/CSS/JavaScript consome uma API REST desenvolvida com Node.js, Express e TypeScript. O back-end aplica autenticação JWT, hash de senhas com bcrypt e consultas parametrizadas via mysql2. O MySQL mantém usuários, perfis, psicólogos, pacientes, agendamentos e logs.

## 9. Modelo de dados

O banco de dados relacional MySQL é composto por seis tabelas principais:

- **perfis:** armazena os perfis de acesso do sistema.
- **usuarios:** armazena os dados de acesso, identificação e situação dos usuários.
- **psicologos:** relaciona os usuários que possuem cadastro profissional.
- **clientes_pacientes:** armazena os dados cadastrais dos pacientes e seus vínculos com psicólogos.
- **agendamentos:** registra os atendimentos, com paciente, psicólogo, data, horário, situação e observação.
- **logs_acoes:** registra operações relevantes realizadas pelos usuários.

Os relacionamentos entre as entidades são:

- `perfis` (1:N) `usuarios`.
- `usuarios` (1:0..1) `psicologos`.
- `psicologos` (1:N) `clientes_pacientes`.
- `clientes_pacientes` (1:N) `agendamentos`.
- `psicologos` (1:N) `agendamentos`.
- `usuarios` (1:N) `logs_acoes`.

O modelo está documentado no arquivo `docs/DER.md`, com representação visual em `docs/DER_PsicoGest.png` e arquivo editável `docs/DER_PsicoGest.mwb`. O detalhamento dos campos, tipos e regras está disponível em `docs/DICIONARIO_DADOS.md`. A estrutura do banco é definida em `database/schema.sql`.

## 10. API

A aplicação disponibiliza uma API REST desenvolvida com Express e TypeScript. As rotas utilizam autenticação JWT e verificações de permissão conforme o perfil do usuário.

| Método | Rota | Finalidade |
|---|---|---|
| GET | `/api/health` | Verificar se a API está funcionando |
| POST | `/api/auth/login` | Autenticar usuário e gerar token JWT |
| GET | `/api/dashboard` | Consultar indicadores resumidos |
| GET | `/api/users` | Listar usuários (administrador) |
| POST | `/api/users` | Cadastrar usuários (administrador) |
| PATCH | `/api/users/:id` | Atualizar dados e situação de usuários (administrador) |
| GET | `/api/psychologists` | Listar psicólogos (administrador e atendente) |
| POST | `/api/psychologists` | Cadastrar psicólogos (administrador) |
| GET | `/api/patients` | Listar pacientes conforme as permissões do usuário |
| POST | `/api/patients` | Cadastrar pacientes |
| PUT | `/api/patients/:id` | Atualizar dados de pacientes |
| PATCH | `/api/patients/:id` | Atualizar parcialmente dados de pacientes |
| DELETE | `/api/patients/:id` | Excluir pacientes sem agendamentos vinculados; bloquear exclusão quando houver histórico |
| GET | `/api/appointments` | Consultar atendimentos da agenda |
| POST | `/api/appointments` | Criar agendamentos |
| PUT | `/api/appointments/:id` | Atualizar agendamentos |
| PUT | `/api/appointments/:id/cancel` | Cancelar atendimentos |
| GET | `/api/audit-logs` | Consultar registros de auditoria (administrador) |

As permissões são verificadas no back-end. O acesso aos dados de pacientes e atendimentos respeita as regras de autorização de cada perfil.

## 11. Funcionalidade inovadora
A funcionalidade adicional escolhida é uma agenda de atendimentos, com paciente, psicólogo, data/hora e situação do atendimento. Ela concentra informações administrativas que poderiam ficar espalhadas em agendas pessoais. A demonstração deve mostrar um agendamento fictício criado e consultado no sistema.

## 12. Instalação e testes
Seguir `docs/INSTALACAO_E_TESTES.md`. Incluir aqui apenas resultados de testes efetivamente realizados, com capturas de tela e eventuais correções. Não declarar testes aprovados sem execução real.

## 13. Evidências

As evidências da execução e validação do sistema devem incluir capturas de tela que demonstrem:

- Tela de login e painel principal.
- Gestão de usuários e perfis de acesso.
- Cadastro e edição de psicólogos e pacientes.
- Agenda com atendimentos cadastrados.
- Restrições de acesso conforme o perfil do usuário.
- Registros de auditoria.
- Estrutura do banco de dados no MySQL Workbench e diagrama DER.

As capturas devem representar testes realizados no ambiente local, utilizando exclusivamente dados fictícios.

## 14. Limitações e melhorias futuras

O PsicoGest implementa os principais módulos administrativos propostos, incluindo autenticação, controle de acesso por perfil, gestão de usuários, psicólogos e pacientes, agenda de atendimentos e auditoria.

Como melhorias futuras, podem ser desenvolvidos recursos de confirmação de atendimento, filtros avançados na agenda, exportação de relatórios e ampliação dos recursos de acessibilidade.

A validação final depende da execução dos testes previstos na documentação, da conferência dos fluxos de cada perfil e da demonstração prática do sistema.

## 15. Participação dos integrantes

| Integrante | Responsabilidade | Evidências de atuação |
|---|---|---|
| Felipe | Desenvolvimento e evolução do sistema, implementação de melhorias na autenticação JWT, validações de pacientes e agendamentos, controle de acesso, testes manuais e documentação técnica. | Histórico de commits registrado no GitHub, alterações no código-fonte, melhorias na autenticação e nas validações, testes realizados e documentação técnica do projeto. |
| Gabriel Coelho | Participação no desenvolvimento e validação do projeto, com atividades a serem registradas conforme sua execução. | Contribuições a serem documentadas após a realização das atividades e respectivos registros no GitHub. |

## 16. Conclusão
A proposta aplica conhecimentos de interface web, API, TypeScript e MySQL a um problema administrativo concreto. A qualidade final dependerá da validação dos fluxos, segurança, integração real, testes, documentação e demonstração em vídeo.
