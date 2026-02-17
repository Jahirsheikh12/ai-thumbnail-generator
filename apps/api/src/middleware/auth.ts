import type { Request, Response, NextFunction } from "express";
import { verifyApiJwt } from "../services/jwt.js";

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Missing bearer token" });
    }

    const token = header.replace("Bearer ", "").trim();
    const payload = await verifyApiJwt(token);
    req.auth = payload as typeof req.auth;
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid auth token" });
  }
}
