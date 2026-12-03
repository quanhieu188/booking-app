import { afterAll, beforeEach } from "vitest";
import { prisma } from "../lib/prisma.js";

// Không xoá dữ liệu của database không phải database test.
const dbName = new URL(process.env.DATABASE_URL ?? "postgresql://x/none").pathname.slice(1);
if (!dbName.endsWith("_test")) {
  throw new Error(
    `Refusing to run tests against database "${dbName}": its name must end with "_test"`,
  );
}

beforeEach(async () => {
  await prisma.user.deleteMany(); // lịch rảnh và booking bị xoá theo
});

afterAll(async () => {
  await prisma.$disconnect();
});
