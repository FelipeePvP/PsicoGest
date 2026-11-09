import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

export type AuthUser = { id: number; perfil: string; psicologoId?: number };
declare global { namespace Express { interface Request { user?: AuthUser } } }

export function auth(req: Request, res: Response, next: NextFunction) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ erro: "Faça login para continuar." });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || "troque-este-segredo") as AuthUser;
    next();
  } catch { return res.status(401).json({ erro: "Sessão inválida ou expirada." }); }
}
export function only(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.perfil)) return res.status(403).json({ erro: "Acesso negado." });
    next();
  };
}
