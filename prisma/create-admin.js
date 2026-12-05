// Creates (or updates) a STATE_ADMIN / SUPER_ADMIN account.
// Usage: npm run admin:create -- --email admin@example.com --name "UP Admin" --state "Uttar Pradesh" --password "yourpassword"
import "dotenv/config";
import { parseArgs } from "node:util";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { INDIAN_STATES } from "../src/shared/states.js";
import { validatePassword } from "../src/shared/password.js";

const prisma = new PrismaClient();

const { values } = parseArgs({
  options: {
    email: { type: "string" },
    name: { type: "string" },
    state: { type: "string" },
    password: { type: "string" },
    role: { type: "string", default: "STATE_ADMIN" },
  },
});

async function main() {
  const email = values.email?.trim().toLowerCase();
  const name = values.name?.trim();
  const role = values.role;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new Error("--email is required and must be valid");
  if (!name) throw new Error("--name is required");
  if (!["STATE_ADMIN", "SUPER_ADMIN"].includes(role))
    throw new Error("--role must be STATE_ADMIN or SUPER_ADMIN");
  if (role === "STATE_ADMIN" && !INDIAN_STATES.includes(values.state)) {
    throw new Error(
      `--state is required for STATE_ADMIN and must be exactly one of:\n${INDIAN_STATES.join(", ")}`,
    );
  }
  const passwordError = validatePassword(values.password);
  if (passwordError) throw new Error(`--password: ${passwordError}`);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && existing.role === "FARMER") {
    throw new Error(
      "This email belongs to a farmer account. Use a different email for the admin.",
    );
  }

  const passwordHash = await bcrypt.hash(values.password, 12);
  const data = {
    name,
    passwordHash,
    role,
    state: role === "STATE_ADMIN" ? values.state : null,
    approvalStatus: "APPROVED",
    authProvider: "LOCAL",
  };
  await prisma.user.upsert({
    where: { email },
    update: data,
    create: { email, ...data },
  });
  console.log(
    `${existing ? "Updated" : "Created"} ${role} account: ${email}${data.state ? ` (${data.state})` : ""}`,
  );
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
