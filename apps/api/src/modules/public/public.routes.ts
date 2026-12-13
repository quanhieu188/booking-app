import { slotsQuerySchema } from "@booking/shared";
import { Router } from "express";
import { getPublicSlots } from "./public.service.js";

export const publicRouter = Router();

publicRouter.get("/:slug/slots", async (req, res) => {
  const query = slotsQuerySchema.parse(req.query);
  const result = await getPublicSlots(req.params.slug, query);

  // Danh sách slot đổi ngay khi có người đặt, không để cache giữ bản cũ
  res.set("Cache-Control", "no-store");
  res.json(result);
});