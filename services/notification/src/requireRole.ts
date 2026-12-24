// requireRole: Express middleware that checks the JWT and the user's role.
// Other services copy this file as-is (no shared package).
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export type Role = "admin" | "editor";

export interface TokenUser {
  sub: string;
  email: string;
  role: Role;
}

// Lets route handlers read req.user after this middleware has run.
declare global {
  namespace Express {
    interface Request {
      user?: TokenUser;
    }
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    // Expect a header like "Authorization: Bearer <token>".
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: "Missing token" });
    }

    let user: TokenUser;
    try {
      // Throws if the signature is wrong or the token has expired.
      user = jwt.verify(token, process.env.JWT_SECRET as string) as TokenUser;
    } catch {
      return res.status(401).json({ error: "Invalid token" });
    }

    if (!roles.includes(user.role)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    req.user = user;
    next();
  };
}
