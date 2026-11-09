# Revisão do pacote — PsicoGest AV3

## Verificações feitas nesta revisão
- O backend TypeScript foi compilado com `npm run build` no ambiente de revisão sem erros.
- Foram adicionados DER em Mermaid e dicionário de dados com base em `database/schema.sql`.
- README e instruções de instalação foram alinhados ao comportamento encontrado no código; o banco cria perfis/tabelas, mas não cria administrador automaticamente.
- Foi incluído `backend/create-admin.ts` para criar o primeiro administrador localmente com senha bcrypt e variáveis de ambiente, sem rota pública de bootstrap.
- O pacote de distribuição exclui `node_modules`, `dist` e `backend/.env` para evitar enviar dependências desnecessárias ou configurações locais/segredos.

## Ainda precisa ser feito pelo grupo
- Executar a aplicação conectada ao MySQL e preencher a tabela de testes em `INSTALACAO_E_TESTES.md` com resultados reais.
- Testar os três perfis e todos os fluxos de cadastro/edição/inativação/agendamento.
- Preencher integrantes, turma, data e contribuição individual no relatório.
- Adicionar capturas reais do sistema e do MySQL.
- Gravar o pitch com a participação mínima exigida pela disciplina.

## Nota de escopo
Esta revisão não afirma que todos os fluxos passaram em testes de integração. O código foi inspecionado e a compilação foi verificada; permissões e regras de negócio precisam ser validadas na instância local com dados fictícios.
