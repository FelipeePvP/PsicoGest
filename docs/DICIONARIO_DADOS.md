# Dicionário de dados — PsicoGest

O banco utiliza MySQL com `utf8mb4`. Campos `id` são chaves primárias auto incrementais, salvo indicação contrária.

| Tabela | Campo | Tipo/limite | Regra / finalidade |
|---|---|---|---|
| `perfis` | `id` | INT | Chave primária. |
| `perfis` | `nome` | VARCHAR(40) | Único; valores previstos: administrador, psicologo, atendente. |
| `usuarios` | `id` | INT | Chave primária. |
| `usuarios` | `perfil_id` | INT | FK para `perfis.id`. |
| `usuarios` | `nome` | VARCHAR(120) | Nome de exibição, obrigatório. |
| `usuarios` | `email` | VARCHAR(160) | Obrigatório e único; usado no login. |
| `usuarios` | `senha_hash` | VARCHAR(255) | Hash bcrypt; nunca armazenar senha em texto puro. |
| `usuarios` | `situacao` | ENUM | `ativo`, `inativo` ou `bloqueado`; padrão `ativo`. |
| `usuarios` | `criado_em` | TIMESTAMP | Data/hora de criação. |
| `psicologos` | `id` | INT | Chave primária. |
| `psicologos` | `usuario_id` | INT | FK única para `usuarios.id`; um usuário pode ter no máximo um cadastro profissional. |
| `psicologos` | `crp` | VARCHAR(30) | Registro profissional, obrigatório. |
| `psicologos` | `area_atuacao` | VARCHAR(120) | Área de atuação, obrigatória. |
| `psicologos` | `telefone` | VARCHAR(30) | Telefone opcional. |
| `clientes_pacientes` | `id` | INT | Chave primária. |
| `clientes_pacientes` | `psicologo_id` | INT NULL | FK para `psicologos.id`; pode ser nulo. Exclusão do psicólogo define o vínculo como nulo. |
| `clientes_pacientes` | `nome` | VARCHAR(120) | Nome obrigatório. |
| `clientes_pacientes` | `email` | VARCHAR(160) | E-mail opcional. |
| `clientes_pacientes` | `telefone` | VARCHAR(30) | Telefone opcional. |
| `clientes_pacientes` | `data_nascimento` | DATE NULL | Data de nascimento opcional. |
| `clientes_pacientes` | `situacao` | ENUM | `ativo` ou `inativo`; padrão `ativo`. Preferir inativação para preservar histórico. |
| `clientes_pacientes` | `criado_em` | TIMESTAMP | Data/hora de criação. |
| `agendamentos` | `id` | INT | Chave primária. |
| `agendamentos` | `paciente_id` | INT | FK para `clientes_pacientes.id`. |
| `agendamentos` | `psicologo_id` | INT | FK para `psicologos.id`. |
| `agendamentos` | `inicio` | DATETIME | Data e hora do atendimento. |
| `agendamentos` | `status` | ENUM | `agendado`, `confirmado`, `realizado` ou `cancelado`; padrão `agendado`. |
| `agendamentos` | `observacao` | VARCHAR(255) | Observação administrativa opcional; usar apenas dados fictícios na demonstração. |
| `agendamentos` | `criado_em` | TIMESTAMP | Data/hora de criação. |
| `logs_acoes` | `id` | BIGINT | Chave primária. |
| `logs_acoes` | `usuario_id` | INT NULL | FK para `usuarios.id`; fica nulo se o usuário for excluído. |
| `logs_acoes` | `acao` | VARCHAR(100) | Operação registrada. |
| `logs_acoes` | `entidade` | VARCHAR(80) | Entidade afetada. |
| `logs_acoes` | `entidade_id` | VARCHAR(40) | Identificador do registro afetado, quando aplicável. |
| `logs_acoes` | `detalhes` | VARCHAR(255) | Detalhes não sensíveis da ação. |
| `logs_acoes` | `criado_em` | TIMESTAMP | Data/hora do evento. |

## Observações
- A API deve validar permissões e vínculos no servidor; ocultar botões na interface não substitui autorização.
- Não incluir senhas, tokens ou dados reais de pacientes nos logs ou em evidências.
- A tabela `agendamentos` é a funcionalidade adicional do projeto.
