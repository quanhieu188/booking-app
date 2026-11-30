import {
  loginSchema,
  registerSchema,
  settingsFormSchema as settingsSchema,
} from "@booking/shared";
import type { z } from "zod";

export { loginSchema, registerSchema, settingsSchema };

export type LoginForm = z.infer<typeof loginSchema>;
export type RegisterForm = z.infer<typeof registerSchema>;
export type SettingsForm = z.infer<typeof settingsSchema>;