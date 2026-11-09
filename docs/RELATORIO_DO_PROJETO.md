# PsicoGest — Plataforma de Gestão para Profissionais de Psicologia

**Disciplina:** Desenvolvimento Dinâmico  
**Instituição:** Centro Universitário Jorge Amado  
**Professor:** Celso Barreto  
**Integrantes:** preencher com os nomes do grupo  
**Turma:** preencher  
**Data:** preencher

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
- **Atendente:** perfil previsto no modelo, com permissões restritas; validar/implementar os limites antes da entrega.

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

## 8. Arquitetura e tecnologias
A interface HTML/CSS/JavaScript consome uma API REST desenvolvida com Node.js, Express e TypeScript. O back-end aplica autenticação JWT, hash de senhas com bcrypt e consultas parametrizadas via mysql2. O MySQL mantém usuários, perfis, psicólogos, pacientes, agendamentos e logs.

## 9. Modelo de dados
- **perfis** (1:N) **usuarios**
- **usuarios** (1:0..1) **psicologos**
- **psicologos** (1:N) **clientes_pacientes**
- **clientes_pacientes** (1:N) **agendamentos**
- **psicologos** (1:N) **agendamentos**
- **usuarios** (1:N) **logs_acoes**

O script `database/schema.sql` cria as tabelas, chaves e relacionamentos. Acrescentar diagrama DER visual e dicionário de dados revisado antes da entrega.

## 10. API
| Método | Rota | Finalidade |
|---|---|---|
| POST | `/api/auth/login` | Autenticar usuário |
| GET | `/api/dashboard` | Indicadores resumidos |
| GET/POST/PATCH | `/api/users` | Gerenciar usuários (admin) |
| GET/POST | `/api/psychologists` | Gerenciar psicólogos (admin) |
| GET/POST/PATCH | `/api/patients` | Gerenciar pacientes autorizados |
| GET/POST | `/api/appointments` | Consultar/criar atendimentos |
| GET | `/api/audit-logs` | Consultar logs (admin) |

## 11. Funcionalidade inovadora
A funcionalidade adicional escolhida é uma agenda de atendimentos, com paciente, psicólogo, data/hora e situação do atendimento. Ela concentra informações administrativas que poderiam ficar espalhadas em agendas pessoais. A demonstração deve mostrar um agendamento fictício criado e consultado no sistema.

## 12. Instalação e testes
Seguir `docs/INSTALACAO_E_TESTES.md`. Incluir aqui apenas resultados de testes efetivamente realizados, com capturas de tela e eventuais correções. Não declarar testes aprovados sem execução real.

## 13. Evidências
Adicionar capturas de login, painel, cadastro de usuário, cadastro de paciente, agenda, banco MySQL e testes de permissões.

## 14. Limitações e melhorias futuras
Esta é uma base inicial. Antes da entrega, o grupo deve testar e completar fluxos de edição, gestão de vínculos, validações e experiência de uso. Melhorias futuras podem incluir confirmação de atendimento, filtros de agenda, exportação de relatórios e acessibilidade ampliada.

## 15. Participação dos integrantes
| Integrante | Responsabilidade | Evidências de atuação |
|---|---|---|
| Nome 1 | preencher | commits, telas ou documentação |
| Nome 2 | preencher | commits, telas ou documentação |
| Nome 3 | preencher | commits, telas ou documentação |
| Nome 4 | preencher | commits, telas ou documentação |
| Nome 5 | preencher | commits, telas ou documentação |

## 16. Conclusão
A proposta aplica conhecimentos de interface web, API, TypeScript e MySQL a um problema administrativo concreto. A qualidade final dependerá da validação dos fluxos, segurança, integração real, testes, documentação e demonstração em vídeo.
