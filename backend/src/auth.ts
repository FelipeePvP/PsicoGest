
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { RowDataPacket } from "mysql2";
import { pool } from "./db";

dotenv.config();

export type AuthUser = {
  id: number;
  perfil: string;
  psicologoId?: number;
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_SECRET não configurado ou muito curto. Configure um segredo com pelo menos 32 caracteres no arquivo .env."
    );
  }

  return secret;
}

export async function auth(req: Request, res: Response, next: NextFunction) {
  const authorization = req.headers.authorization || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return res.status(401).json({
      erro: "Faça login para continuar."
    });
  }

  let decoded: AuthUser;

  try {
    decoded = jwt.verify(match[1], getJwtSecret()) as AuthUser;

    if (!Number.isInteger(decoded.id) || decoded.id < 1) {
      return res.status(401).json({
        erro: "Sessão inválida ou expirada."
      });
    }
  } catch {
    return res.status(401).json({
      erro: "Sessão inválida ou expirada."
    });
  }

  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT u.id, u.situacao, p.nome AS perfil, ps.id AS psicologoId
       FROM usuarios u
       JOIN perfis p ON p.id = u.perfil_id
       LEFT JOIN psicologos ps ON ps.usuario_id = u.id
       WHERE u.id = ?`,
      [decoded.id]
    );

    const usuario = rows[0];

    if (!usuario || usuario.situacao !== "ativo") {
      return res.status(401).json({
        erro: "Sua conta está inativa ou sem acesso."
      });
    }

    req.user = {
      id: Number(usuario.id),
      perfil: usuario.perfil,
      psicologoId: usuario.psicologoId
        ? Number(usuario.psicologoId)
        : undefined
    };

    return next();
  } catch (err) {
    console.error("Erro ao verificar situação do usuário:", err);

    return res.status(500).json({
      erro: "Erro interno ao verificar acesso."
    });
  }
}

export function only(...perfis: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !perfis.includes(req.user.perfil)) {
      return res.status(403).json({
        erro: "Você não tem permissão para realizar esta ação."
      });
    }

    return next();
  };
}