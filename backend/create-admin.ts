import bcrypt from "bcryptjs";
import { pool } from "./src/db";

async function main() {
  const nome = process.env.ADMIN_NOME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const senha = process.env.ADMIN_SENHA;

  if (!nome || !email || !senha || senha.length < 8) {
    throw new Error("Defina ADMIN_NOME, ADMIN_EMAIL e ADMIN_SENHA (mínimo de 8 caracteres) no ambiente antes de executar.");
  }

  const [existing]: any = await pool.execute("SELECT id FROM usuarios WHERE email = ?", [email]);
  if (existing.length) throw new Error("Já existe um usuário com esse e-mail.");

  const hash = await bcrypt.hash(senha, 12);
  const [result]: any = await pool.execute(
    "INSERT INTO usuarios (perfil_id, nome, email, senha_hash, situacao) VALUES (1, ?, ?, ?, 'ativo')",
    [nome, email, hash]
  );
  console.log(`Administrador criado com ID ${result.insertId}. Guarde as credenciais com segurança.`);
}

main()
  .catch((error) => {
    console.error("Não foi possível criar o administrador:", error.message || error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
