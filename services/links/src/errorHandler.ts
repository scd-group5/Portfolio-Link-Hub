// errorHandler: the last middleware in every service. Other services copy this file as-is.
// Without it, Express answers errors with an HTML page that can include the stack trace
// (file paths and code lines). This always answers with short JSON instead.
import { Request, Response, NextFunction } from "express";

type HttpError = Error & { status?: number; expose?: boolean };

// Express knows this is an error handler because it takes 4 arguments.
export function errorHandler(err: HttpError, _req: Request, res: Response, _next: NextFunction) {
  const status = err.status && err.status >= 400 ? err.status : 500;

  if (status >= 500) {
    // Unexpected error (e.g. database down): log the details on the server only.
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }

  // Client error raised by Express itself (e.g. broken JSON, 400). `expose` marks
  // messages that are safe to show; otherwise give a generic one.
  res.status(status).json({ error: err.expose ? "Invalid request: " + err.message : "Invalid request" });
}
