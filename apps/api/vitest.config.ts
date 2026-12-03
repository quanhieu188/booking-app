import { defineConfig } from "vitest/config";

const TEST_DATABASE_URL = (process.env.TEST_DATABASE_URL ??=
  "postgresql://booking:booking@localhost:5432/booking_app_test");

export default defineConfig({
  test: {
    environment: "node",
    globalSetup: ["./src/test/global-setup.ts"],
    setupFiles: ["./src/test/setup.ts"],
    fileParallelism: false, // các file test dùng chung một database nên chạy lần lượt
    env: {
      NODE_ENV: "test",
      DATABASE_URL: TEST_DATABASE_URL,
      JWT_SECRET: "test-secret-test-secret-test-secret-123456",
      CLIENT_ORIGIN: "http://localhost:3000",
    },
  },
});
