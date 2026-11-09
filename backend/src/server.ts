import express from "express";
import cors from "cors";
import path from "path";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "./db";
import { auth, only, getJwtSecret } from "./auth";

dotenv.config();

const jwtSecret = getJwtSecret();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../../frontend")));

async function logAction(userId: number | null, acao: string, entidade: string, id?: number, detalhes?: string) {
  await pool.execute("INSERT INTO logs_acoes (usuario_id,acao,entidade,entidade_id,detalhes) VALUES (?,?,?,?,?)",
    [userId, acao, entidade, id ?? null, detalhes ?? null]);
}

app.get("/api/health", (_req,res) => res.json({status:"ok"}));

app.post("/api/auth/login", async (req,res) => {
  const { email, senha } = req.body || {};
  if (!email || !senha) return res.status(400).json({erro:"Informe e-mail e senha."});
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT u.id,u.nome,u.email,u.senha_hash,u.situacao,p.nome AS perfil, ps.id AS psicologo_id
     FROM usuarios u JOIN perfis p ON p.id=u.perfil_id LEFT JOIN psicologos ps ON ps.usuario_id=u.id WHERE u.email=?`,
    [String(email).trim().toLowerCase()]);
  const u = rows[0];
  if (!u || u.situacao !== "ativo" || !(await bcrypt.compare(String(senha), u.senha_hash)))
    return res.status(401).json({erro:"Credenciais inválidas ou usuário sem acesso."});
  const token = jwt.sign(
    {
      id: u.id,
      perfil: u.perfil,
      psicologoId: u.psicologo_id || undefined
    },
    jwtSecret,
    { expiresIn: "8h" }
  );
  await logAction(u.id,"login","usuarios",u.id);
  res.json({token, usuario:{id:u.id,nome:u.nome,email:u.email,perfil:u.perfil}});
});

app.use("/api", auth);

app.get("/api/dashboard", async (req,res) => {
  const [users] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) total FROM usuarios");
  const [psych] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) total FROM psicologos");
  const [patients] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) total FROM clientes_pacientes WHERE situacao='ativo'");
  const [appointments] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) total FROM agendamentos WHERE status IN ('agendado','confirmado')");
  res.json({usuarios:users[0].total,psicologos:psych[0].total,pacientesAtivos:patients[0].total,agendamentosPendentes:appointments[0].total});
});

app.get("/api/users", only("administrador"), async (_req,res) => {
  const [rows] = await pool.query("SELECT u.id,u.nome,u.email,u.situacao,p.nome perfil FROM usuarios u JOIN perfis p ON p.id=u.perfil_id ORDER BY u.nome");
  res.json(rows);
});
app.post("/api/users", only("administrador"), async (req,res) => {
  const {nome,email,senha,perfil="psicologo"} = req.body || {};
  if (!nome || !email || !senha || String(senha).length < 8) return res.status(400).json({erro:"Informe nome, e-mail e senha com pelo menos 8 caracteres."});
  if (!["administrador","psicologo","atendente"].includes(perfil)) return res.status(400).json({erro:"Perfil inválido."});
  const [p] = await pool.execute<RowDataPacket[]>("SELECT id FROM perfis WHERE nome=?",[perfil]);
  if (!p.length) return res.status(400).json({erro:"Perfil não cadastrado."});
  try {
    const hash = await bcrypt.hash(String(senha),12);
    const [result] = await pool.execute<ResultSetHeader>("INSERT INTO usuarios(perfil_id,nome,email,senha_hash) VALUES(?,?,?,?)",[p[0].id,String(nome).trim(),String(email).trim().toLowerCase(),hash]);
    await logAction(req.user!.id,"criar","usuarios",result.insertId,`perfil=${perfil}`);
    res.status(201).json({id:result.insertId,nome,email,perfil});
  } catch { res.status(409).json({erro:"Não foi possível cadastrar. Verifique se o e-mail já existe."}); }
});
app.patch("/api/users/:id", only("administrador"), async (req,res) => {
  const id=Number(req.params.id); const {situacao,perfil}=req.body || {};
  if (!Number.isInteger(id) || id<1) return res.status(400).json({erro:"ID inválido."});
  if (situacao && !["ativo","inativo","bloqueado"].includes(situacao)) return res.status(400).json({erro:"Situação inválida."});
  if (perfil && !["administrador","psicologo","atendente"].includes(perfil)) return res.status(400).json({erro:"Perfil inválido."});
  if (id===req.user!.id && (situacao==="bloqueado" || situacao==="inativo" || (perfil && perfil!=="administrador"))) return res.status(400).json({erro:"Não é permitido remover seu próprio acesso administrativo."});
  if (situacao) await pool.execute("UPDATE usuarios SET situacao=? WHERE id=?",[situacao,id]);
  if (perfil) await pool.execute("UPDATE usuarios SET perfil_id=(SELECT id FROM perfis WHERE nome=?) WHERE id=?",[perfil,id]);
  await logAction(req.user!.id,"atualizar","usuarios",id,JSON.stringify(req.body));
  res.json({mensagem:"Usuário atualizado."});
});

app.get("/api/psychologists", only("administrador", "atendente"), async (_req,res) => {
  const [rows] = await pool.query("SELECT ps.id, u.nome,u.email,ps.crp,ps.area_atuacao,ps.telefone FROM psicologos ps JOIN usuarios u ON u.id=ps.usuario_id ORDER BY u.nome");
  res.json(rows);
});
app.post("/api/psychologists", only("administrador"), async (req,res) => {
  const {usuario_id,crp,area_atuacao,telefone} = req.body || {};
  if (!usuario_id || !crp || !area_atuacao) return res.status(400).json({erro:"Informe usuário, CRP e área de atuação."});
  try {
    const [r] = await pool.execute<ResultSetHeader>("INSERT INTO psicologos(usuario_id,crp,area_atuacao,telefone) VALUES(?,?,?,?)",[Number(usuario_id),String(crp),String(area_atuacao),telefone || null]);
    await logAction(req.user!.id,"criar","psicologos",r.insertId);
    res.status(201).json({id:r.insertId});
  } catch { res.status(409).json({erro:"Cadastro inválido ou usuário já vinculado a um psicólogo."}); }
});

function validatePatientData(body: any) {
  const nome = typeof body.nome === "string" ? body.nome.trim() : "";

  const email = typeof body.email === "string"
    ? body.email.trim().toLowerCase()
    : "";

  const telefone = typeof body.telefone === "string"
    ? body.telefone.trim()
    : "";

  const dataNascimento = body.data_nascimento || null;

  if (!nome) {
    return { erro: "Informe o nome do paciente." };
  }

  if (nome.length > 120) {
    return { erro: "O nome deve ter no máximo 120 caracteres." };
  }

  if (email.length > 160) {
    return { erro: "O e-mail deve ter no máximo 160 caracteres." };
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { erro: "Informe um endereço de e-mail válido." };
  }

  if (telefone.length > 30) {
    return { erro: "O telefone deve ter no máximo 30 caracteres." };
  }

  if (dataNascimento) {
    if (typeof dataNascimento !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dataNascimento)) {
      return { erro: "Informe uma data de nascimento válida." };
    }

    const data = new Date(`${dataNascimento}T00:00:00Z`);

    if (
      Number.isNaN(data.getTime()) ||
      data.toISOString().slice(0, 10) !== dataNascimento
    ) {
      return { erro: "A data de nascimento informada não existe." };
    }

    if (data > new Date()) {
      return { erro: "A data de nascimento não pode ser futura." };
    }
  }

  return {
    dados: {
      nome,
      email: email || null,
      telefone: telefone || null,
      data_nascimento: dataNascimento
    }
  };
}

app.get("/api/patients", async (req,res) => {
  let sql = `SELECT c.id,c.nome,c.email,c.telefone,c.data_nascimento,c.situacao,c.psicologo_id,u.nome AS psicologo
    FROM clientes_pacientes c LEFT JOIN psicologos ps ON ps.id=c.psicologo_id LEFT JOIN usuarios u ON u.id=ps.usuario_id`;
  const params: any[]=[];
  if (req.user!.perfil==="psicologo") { sql += " WHERE c.psicologo_id=?"; params.push(req.user!.psicologoId || 0); }
  sql += " ORDER BY c.nome";
  const [rows] = await pool.execute(sql,params); res.json(rows);
});
app.put("/api/patients/:id", only("administrador", "psicologo", "atendente"), async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ erro: "ID do paciente inválido." });
  }

  const validacao = validatePatientData(req.body || {});

  if (validacao.erro) {
    return res.status(400).json({ erro: validacao.erro });
  }

  const { nome, email, telefone, data_nascimento } = validacao.dados!;

  try {
    const [rows]: any = await pool.execute(
      "SELECT id, psicologo_id, situacao FROM clientes_pacientes WHERE id = ?",
      [id]
    );

    if (!rows.length) {
      return res.status(404).json({ erro: "Paciente não encontrado." });
    }

    if (
      req.user!.perfil === "psicologo" &&
      Number(rows[0].psicologo_id || 0) !== Number(req.user!.psicologoId || 0)
    ) {
      return res.status(403).json({
        erro: "Você não tem permissão para alterar este paciente."
      });
    }

    const situacao = req.body.situacao ?? rows[0].situacao;

    if (!["ativo", "inativo"].includes(situacao)) {
      return res.status(400).json({ erro: "Situação do paciente inválida." });
    }

    await pool.execute(
      `UPDATE clientes_pacientes
       SET nome = ?, email = ?, telefone = ?, data_nascimento = ?, situacao = ?
       WHERE id = ?`,
      [nome, email, telefone, data_nascimento, situacao, id]
    );

    await logAction(req.user!.id, "atualizar", "clientes_pacientes", id);

    return res.json({ mensagem: "Paciente atualizado com sucesso." });
  } catch (err) {
    console.error("Erro ao atualizar paciente:", err);

    return res.status(500).json({
      erro: "Não foi possível atualizar o paciente."
    });
  }
});

app.delete("/api/patients/:id", only("administrador", "psicologo"), async (req, res) => {
  const id = Number(req.params.id);

  try {
    const [rows]: any = await pool.execute(
      "SELECT id, psicologo_id FROM clientes_pacientes WHERE id = ?",
      [id]
    );

    if (!rows.length) {
      return res.status(404).json({ erro: "Paciente não encontrado." });
    }

    if (
      req.user!.perfil === "psicologo" &&
      Number(rows[0].psicologo_id || 0) !== Number(req.user!.psicologoId || 0)
    ) {
      return res.status(403).json({ erro: "Você não tem permissão para excluir este paciente." });
    }

    await pool.execute(
      "DELETE FROM clientes_pacientes WHERE id = ?",
      [id]
    );

    await logAction(req.user!.id, "excluir", "clientes_pacientes", id);
    return res.json({ mensagem: "Paciente excluído com sucesso." });
  } catch (err: any) {
    console.error("Erro ao excluir paciente:", err);

    if (err.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        erro: "Este paciente possui agendamentos vinculados e não pode ser excluído. Inative o paciente para preservar o histórico."
      });
    }

    return res.status(500).json({
      erro: "Ocorreu um erro ao excluir o paciente."
    });
  }
});
app.post("/api/patients", only("administrador", "psicologo", "atendente"), async (req, res) => {
  const validacao = validatePatientData(req.body || {});

  if (validacao.erro) {
    return res.status(400).json({ erro: validacao.erro });
  }

  const { nome, email, telefone, data_nascimento } = validacao.dados!;

  let owner: number | null = null;

  if (req.user!.perfil === "psicologo") {
    owner = req.user!.psicologoId || null;

    if (!owner) {
      return res.status(403).json({
        erro: "Perfil sem cadastro profissional vinculado."
      });
    }
  } else if (req.body.psicologo_id !== undefined &&
             req.body.psicologo_id !== null &&
             req.body.psicologo_id !== "") {
    const psychologistId = Number(req.body.psicologo_id);

    if (!Number.isInteger(psychologistId) || psychologistId < 1) {
      return res.status(400).json({ erro: "Psicólogo informado é inválido." });
    }

    owner = psychologistId;
  }

  try {
    if (owner !== null) {
      const [psychologists]: any = await pool.execute(
        `SELECT ps.id
         FROM psicologos ps
         JOIN usuarios u ON u.id = ps.usuario_id
         WHERE ps.id = ? AND u.situacao = 'ativo'`,
        [owner]
      );

      if (!psychologists.length) {
        return res.status(400).json({
          erro: "O psicólogo informado não existe ou está inativo."
        });
      }
    }

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO clientes_pacientes
       (psicologo_id, nome, email, telefone, data_nascimento)
       VALUES (?, ?, ?, ?, ?)`,
      [owner, nome, email, telefone, data_nascimento]
    );

    await logAction(req.user!.id, "criar", "clientes_pacientes", result.insertId);

    return res.status(201).json({
      id: result.insertId,
      mensagem: "Paciente cadastrado com sucesso."
    });
  } catch (err) {
    console.error("Erro ao cadastrar paciente:", err);

    return res.status(500).json({
      erro: "Não foi possível cadastrar o paciente."
    });
  }
});
app.patch("/api/patients/:id", only("administrador","psicologo","atendente"), async (req,res) => {
  const id=Number(req.params.id);
  const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM clientes_pacientes WHERE id=?",[id]);
  if (!rows.length) return res.status(404).json({erro:"Registro não encontrado."});
  if (req.user!.perfil==="psicologo" && rows[0].psicologo_id !== req.user!.psicologoId) return res.status(403).json({erro:"Acesso negado."});
  const {nome,email,telefone,situacao} = req.body || {};
  if (situacao && !["ativo","inativo"].includes(situacao)) return res.status(400).json({erro:"Situação inválida."});
  await pool.execute("UPDATE clientes_pacientes SET nome=COALESCE(?,nome),email=COALESCE(?,email),telefone=COALESCE(?,telefone),situacao=COALESCE(?,situacao) WHERE id=?",
    [nome??null,email??null,telefone??null,situacao??null,id]);
  await logAction(req.user!.id,"atualizar","clientes_pacientes",id);
  res.json({mensagem:"Cadastro atualizado."});
});

app.get("/api/appointments", async (req,res) => {
  let sql=`SELECT a.id,a.paciente_id,a.psicologo_id,a.inicio,a.status,a.observacao,c.nome paciente,u.nome psicologo
    FROM agendamentos a JOIN clientes_pacientes c ON c.id=a.paciente_id JOIN psicologos ps ON ps.id=a.psicologo_id JOIN usuarios u ON u.id=ps.usuario_id`;
  const params:any[]=[];
  if (req.user!.perfil==="psicologo") { sql += " WHERE a.psicologo_id=?"; params.push(req.user!.psicologoId || 0); }
  sql += " ORDER BY a.inicio";
  const [rows] = await pool.execute(sql,params); res.json(rows);
});

function formatAppointmentDateTime(value: unknown): string | null {
  const match = String(value || "").trim().match(
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/
  );

  if (!match) return null;

  const [, year, month, day, hour, minute, second = "00"] = match;

  const y = Number(year);
  const mo = Number(month);
  const d = Number(day);
  const h = Number(hour);
  const mi = Number(minute);
  const s = Number(second);

  if (y < 1000 || mo < 1 || mo > 12 || h > 23 || mi > 59 || s > 59) {
    return null;
  }

  const date = new Date(Date.UTC(y, mo - 1, d, h, mi, s));

  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== mo - 1 ||
    date.getUTCDate() !== d
  ) {
    return null;
  }

  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}

app.post("/api/appointments", only("administrador", "psicologo", "atendente"), async (req, res) => {
  try {
    const { paciente_id, psicologo_id, inicio, observacao } = req.body || {};

    const pacienteId = Number(paciente_id);
    const psy = req.user!.perfil === "psicologo"
      ? Number(req.user!.psicologoId || 0)
      : Number(psicologo_id);

    const inicioFormatado = formatAppointmentDateTime(inicio);

    if (
      !Number.isInteger(pacienteId) || pacienteId <= 0 ||
      !Number.isInteger(psy) || psy <= 0 ||
      !inicioFormatado
    ) {
      return res.status(400).json({
        erro: "Informe paciente, psicólogo e uma data/hora válida."
      });
    }

    const observacaoFormatada = observacao == null
      ? null
      : String(observacao).trim() || null;

    if (observacaoFormatada && observacaoFormatada.length > 255) {
      return res.status(400).json({
        erro: "A observação deve ter no máximo 255 caracteres."
      });
    }

    const [pacientes] = await pool.execute<RowDataPacket[]>(
      "SELECT id, psicologo_id, situacao FROM clientes_pacientes WHERE id = ?",
      [pacienteId]
    );

    if (!pacientes.length) {
      return res.status(404).json({ erro: "Paciente não encontrado." });
    }

    const paciente = pacientes[0];

    if (paciente.situacao !== "ativo") {
      return res.status(400).json({
        erro: "Não é possível agendar um paciente inativo."
      });
    }

    if (
      req.user!.perfil === "psicologo" &&
      Number(paciente.psicologo_id) !== psy
    ) {
      return res.status(403).json({
        erro: "Paciente não vinculado ao seu perfil."
      });
    }

    if (
      paciente.psicologo_id != null &&
      Number(paciente.psicologo_id) !== psy
    ) {
      return res.status(409).json({
        erro: "Este paciente está vinculado a outro psicólogo."
      });
    }

    const [psicologos] = await pool.execute<RowDataPacket[]>(
      `SELECT ps.id
       FROM psicologos ps
       JOIN usuarios u ON u.id = ps.usuario_id
       WHERE ps.id = ? AND u.situacao = 'ativo'`,
      [psy]
    );

    if (!psicologos.length) {
      return res.status(404).json({
        erro: "Psicólogo não encontrado ou inativo."
      });
    }

    const [conflitos] = await pool.execute<RowDataPacket[]>(
      `SELECT id FROM agendamentos
       WHERE psicologo_id = ?
         AND inicio = ?
         AND status <> 'cancelado'`,
      [psy, inicioFormatado]
    );

    if (conflitos.length > 0) {
      return res.status(409).json({
        erro: "Este psicólogo já possui um atendimento nessa data e horário."
      });
    }

    const [resultado] = await pool.execute<ResultSetHeader>(
      `INSERT INTO agendamentos
       (paciente_id, psicologo_id, inicio, observacao)
       VALUES (?, ?, ?, ?)`,
      [pacienteId, psy, inicioFormatado, observacaoFormatada]
    );

    await logAction(req.user!.id, "criar", "agendamentos", resultado.insertId);

    return res.status(201).json({
      id: resultado.insertId,
      mensagem: "Atendimento agendado."
    });
  } catch (err) {
    console.error("Erro ao criar atendimento:", err);

    return res.status(500).json({
      erro: "Não foi possível criar o atendimento."
    });
  }
});
app.put("/api/appointments/:id/cancel", only("administrador", "psicologo", "atendente"), async (req, res) => {
  const id = Number(req.params.id);

  if (!id) {
    return res.status(400).json({ erro: "Atendimento inválido." });
  }

  const [rows] = await pool.execute<RowDataPacket[]>(
    "SELECT id, psicologo_id, status FROM agendamentos WHERE id = ?",
    [id]
  );

  if (!rows.length) {
    return res.status(404).json({ erro: "Atendimento não encontrado." });
  }

  const atendimento = rows[0];

  if (
    req.user!.perfil === "psicologo" &&
    atendimento.psicologo_id !== req.user!.psicologoId
  ) {
    return res.status(403).json({ erro: "Você não pode cancelar este atendimento." });
  }

  if (atendimento.status === "cancelado") {
    return res.status(400).json({ erro: "Este atendimento já está cancelado." });
  }

  await pool.execute(
    "UPDATE agendamentos SET status = 'cancelado' WHERE id = ?",
    [id]
  );

  await logAction(req.user!.id, "cancelar", "agendamentos", id);

  res.json({ mensagem: "Atendimento cancelado com sucesso." });
});
app.put("/api/appointments/:id", only("administrador", "psicologo", "atendente"), async (req, res) => {
  const id = Number(req.params.id);

  try {
    const { paciente_id, psicologo_id, inicio, observacao } = req.body || {};

    const pacienteId = Number(paciente_id);
    const psy = req.user!.perfil === "psicologo"
      ? Number(req.user!.psicologoId || 0)
      : Number(psicologo_id);

    const inicioFormatado = formatAppointmentDateTime(inicio);

    if (
      !Number.isInteger(id) || id <= 0 ||
      !Number.isInteger(pacienteId) || pacienteId <= 0 ||
      !Number.isInteger(psy) || psy <= 0 ||
      !inicioFormatado
    ) {
      return res.status(400).json({
        erro: "Informe um atendimento, paciente, psicólogo e data/hora válidos."
      });
    }

    const observacaoFormatada = observacao == null
      ? null
      : String(observacao).trim() || null;

    if (observacaoFormatada && observacaoFormatada.length > 255) {
      return res.status(400).json({
        erro: "A observação deve ter no máximo 255 caracteres."
      });
    }

    const [agendamentos] = await pool.execute<RowDataPacket[]>(
      "SELECT id, psicologo_id FROM agendamentos WHERE id = ?",
      [id]
    );

    if (!agendamentos.length) {
      return res.status(404).json({
        erro: "Atendimento não encontrado."
      });
    }

    if (
      req.user!.perfil === "psicologo" &&
      Number(agendamentos[0].psicologo_id) !== psy
    ) {
      return res.status(403).json({
        erro: "Você não tem permissão para alterar este atendimento."
      });
    }

    const [pacientes] = await pool.execute<RowDataPacket[]>(
      "SELECT id, psicologo_id, situacao FROM clientes_pacientes WHERE id = ?",
      [pacienteId]
    );

    if (!pacientes.length) {
      return res.status(404).json({
        erro: "Paciente não encontrado."
      });
    }

    const paciente = pacientes[0];

    if (paciente.situacao !== "ativo") {
      return res.status(400).json({
        erro: "Não é possível agendar um paciente inativo."
      });
    }

    if (
      paciente.psicologo_id != null &&
      Number(paciente.psicologo_id) !== psy
    ) {
      return res.status(409).json({
        erro: "Este paciente está vinculado a outro psicólogo."
      });
    }

    if (
      req.user!.perfil === "psicologo" &&
      Number(paciente.psicologo_id) !== psy
    ) {
      return res.status(403).json({
        erro: "Paciente não vinculado ao seu perfil."
      });
    }

    const [psicologos] = await pool.execute<RowDataPacket[]>(
      `SELECT ps.id
       FROM psicologos ps
       JOIN usuarios u ON u.id = ps.usuario_id
       WHERE ps.id = ? AND u.situacao = 'ativo'`,
      [psy]
    );

    if (!psicologos.length) {
      return res.status(404).json({
        erro: "Psicólogo não encontrado ou inativo."
      });
    }

    const [conflitos] = await pool.execute<RowDataPacket[]>(
      `SELECT id FROM agendamentos
       WHERE psicologo_id = ?
         AND inicio = ?
         AND status <> 'cancelado'
         AND id <> ?`,
      [psy, inicioFormatado, id]
    );

    if (conflitos.length > 0) {
      return res.status(409).json({
        erro: "Este psicólogo já possui um atendimento nessa data e horário."
      });
    }

    await pool.execute(
      `UPDATE agendamentos
       SET paciente_id = ?, psicologo_id = ?, inicio = ?, observacao = ?
       WHERE id = ?`,
      [pacienteId, psy, inicioFormatado, observacaoFormatada, id]
    );

    await logAction(req.user!.id, "atualizar", "agendamentos", id);

    return res.json({
      mensagem: "Atendimento atualizado com sucesso."
    });
  } catch (err) {
    console.error("Erro ao atualizar atendimento:", err);

    return res.status(500).json({
      erro: "Não foi possível atualizar o atendimento."
    });
  }
});
app.get("/api/audit-logs", only("administrador"), async (_req,res) => {
  const [rows] = await pool.query("SELECT l.id,u.nome usuario,l.acao,l.entidade,l.entidade_id,l.detalhes,l.criado_em FROM logs_acoes l LEFT JOIN usuarios u ON u.id=l.usuario_id ORDER BY l.criado_em DESC LIMIT 200");
  res.json(rows);
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`PsicoGest disponível em http://localhost:${port}`));
