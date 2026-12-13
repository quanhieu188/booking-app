import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./lib/error-handler.js";
import cookieParser from "cookie-parser";
import { authRouter } from "./modules/auth/auth.routes.js";
import { availabilityRouter } from "./modules/availability/availability.routes.js";
import { settingsRouter } from "./modules/settings/settings.routes.js";
import { publicRouter } from "./modules/public/public.routes.js";

export const app = express();
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/auth", authRouter);
app.use("/availability", availabilityRouter);
app.use("/settings", settingsRouter);
app.use("/public", publicRouter);

app.use(notFoundHandler);
app.use(errorHandler);
