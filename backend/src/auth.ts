import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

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

export function auth(req: Request, res: Response, next: NextFunction) {
  const authorization = req.headers.authorization || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return res.status(401).json({
      erro: "Faça login para continuar."
    });
  }

  try {
    req.user = jwt.verify(match[1], getJwtSecret()) as AuthUser;
    next();
  } catch {
    return res.status(401).json({
      erro: "Sessão inválida ou expirada."
    });
  }
}

export function only(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.perfil)) {
      return res.status(403).json({
        erro: "Acesso negado."
      });
    }

    next();
  };
}