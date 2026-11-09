# Diagrama Entidade-Relacionamento (DER)

```mermaid
erDiagram
    PERFIS ||--o{ USUARIOS : classifica
    USUARIOS ||--o| PSICOLOGOS : possui
    PSICOLOGOS ||--o{ CLIENTES_PACIENTES : acompanha
    CLIENTES_PACIENTES ||--o{ AGENDAMENTOS : participa
    PSICOLOGOS ||--o{ AGENDAMENTOS : realiza
    USUARIOS ||--o{ LOGS_ACOES : executa

    PERFIS {
        int id PK
        varchar nome UK
    }
    USUARIOS {
        int id PK
        int perfil_id FK
        varchar nome
        varchar email UK
        varchar senha_hash
        enum situacao
        timestamp criado_em
    }
    PSICOLOGOS {
        int id PK
        int usuario_id FK_UK
        varchar crp
        varchar area_atuacao
        varchar telefone
    }
    CLIENTES_PACIENTES {
        int id PK
        int psicologo_id FK
        varchar nome
        varchar email
        varchar telefone
        date data_nascimento
        enum situacao
        timestamp criado_em
    }
    AGENDAMENTOS {
        int id PK
        int paciente_id FK
        int psicologo_id FK
        datetime inicio
        enum status
        varchar observacao
        timestamp criado_em
    }
    LOGS_ACOES {
        bigint id PK
        int usuario_id FK
        varchar acao
        varchar entidade
        varchar entidade_id
        varchar detalhes
        timestamp criado_em
    }
```

As chaves e cardinalidades devem ser conferidas com `database/schema.sql` caso o esquema seja alterado.
