CREATE DATABASE IF NOT EXISTS psicogest CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE psicogest;

CREATE TABLE IF NOT EXISTS perfis (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(40) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  perfil_id INT NOT NULL,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  senha_hash VARCHAR(255) NOT NULL,
  situacao ENUM('ativo','inativo','bloqueado') NOT NULL DEFAULT 'ativo',
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (perfil_id) REFERENCES perfis(id),
  INDEX idx_usuarios_situacao (situacao)
);

CREATE TABLE IF NOT EXISTS psicologos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL UNIQUE,
  crp VARCHAR(30) NOT NULL UNIQUE,
  area_atuacao VARCHAR(120) NOT NULL,
  telefone VARCHAR(30),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS clientes_pacientes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  psicologo_id INT NULL,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(160),
  telefone VARCHAR(30),
  data_nascimento DATE NULL,
  situacao ENUM('ativo','inativo') NOT NULL DEFAULT 'ativo',
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (psicologo_id) REFERENCES psicologos(id) ON DELETE SET NULL,
  INDEX idx_pacientes_nome (nome),
  INDEX idx_pacientes_situacao (situacao)
);

CREATE TABLE IF NOT EXISTS agendamentos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  paciente_id INT NOT NULL,
  psicologo_id INT NOT NULL,
  inicio DATETIME NOT NULL,
  status ENUM('agendado','confirmado','realizado','cancelado') NOT NULL DEFAULT 'agendado',
  observacao VARCHAR(255),
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (paciente_id) REFERENCES clientes_pacientes(id),
  FOREIGN KEY (psicologo_id) REFERENCES psicologos(id),
  INDEX idx_agendamentos_psicologo_inicio (psicologo_id, inicio),
  INDEX idx_agendamentos_status (status)
);

CREATE TABLE IF NOT EXISTS logs_acoes (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NULL,
  acao VARCHAR(100) NOT NULL,
  entidade VARCHAR(80) NOT NULL,
  entidade_id VARCHAR(40),
  detalhes VARCHAR(255),
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL,
  INDEX idx_logs_entidade (entidade, entidade_id),
  INDEX idx_logs_criado_em (criado_em)
);

INSERT IGNORE INTO perfis (id,nome) VALUES (1,'administrador'),(2,'psicologo'),(3,'atendente');

-- Dados fictícios. Gere hashes reais com bcrypt antes de criar usuários de teste.
-- Para inserir um usuário, use a API de cadastro administrativa depois do primeiro admin.
