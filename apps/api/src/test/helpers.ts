import request from "supertest";
import { app } from "../app.js";

// Đăng ký một tài khoản và trả về một "trình duyệt giả" đã đăng nhập (giữ cookie).
export async function signUp(email = "test@example.com", name = "Test User") {
  const agent = request.agent(app);
  const res = await agent.post("/auth/register").send({ name, email, password: "Password123" });
  if (res.status !== 201) {
    throw new Error(`signUp failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { agent, user: res.body.user as { id: string; email: string; slug: string } };
}
