import argon2 from "argon2";
import readline from "readline/promises";
import { stdin as input, stdout as output } from "process";
import { z } from "zod";
import { closeDatabaseConnection, db } from "../config/db";

const createAdminSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .max(128),
  role: z.enum(["owner", "admin", "staff"]).default("owner"),
});

function parseArgs(argv: string[]): Record<string, string> {
  const args: Record<string, string> = {};
  const positional: string[] = [];

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const eqIdx = token.indexOf("=");
      if (eqIdx !== -1) {
        args[token.slice(2, eqIdx)] = token.slice(eqIdx + 1);
      } else {
        const key = token.slice(2);
        const next = argv[i + 1];
        if (next && !next.startsWith("--")) {
          args[key] = next;
          i += 1;
        }
      }
    } else {
      positional.push(token);
    }
  }

  if (!args.name && positional[0]) args.name = positional[0];
  if (!args.email && positional[1]) args.email = positional[1];
  if (!args.password && positional[2]) args.password = positional[2];
  if (!args.role && positional[3]) args.role = positional[3];

  return args;
}

async function promptMissingValues(
  initial: Record<string, string>
): Promise<{ name: string; email: string; password: string; role: string }> {
  const rl = readline.createInterface({ input, output });
  try {
    const name =
      initial.name ??
      process.env.ADMIN_NAME ??
      (await rl.question("Admin full name: "));
    const email =
      initial.email ??
      process.env.ADMIN_EMAIL ??
      (await rl.question("Admin email: "));
    const password =
      initial.password ??
      process.env.ADMIN_PASSWORD ??
      (await rl.question("Admin password (min 8 chars): "));
    const role = initial.role ?? process.env.ADMIN_ROLE ?? "owner";
    return { name, email, password, role };
  } finally {
    rl.close();
  }
}

async function run(): Promise<void> {
  const rawArgs = parseArgs(process.argv.slice(2));
  const name = rawArgs.name ?? process.env.ADMIN_NAME;
  const email = rawArgs.email ?? process.env.ADMIN_EMAIL;
  const password = rawArgs.password ?? process.env.ADMIN_PASSWORD;
  const role = rawArgs.role ?? process.env.ADMIN_ROLE ?? "owner";

  const rawInput =
    name && email && password
      ? { name, email, password, role }
      : await promptMissingValues(rawArgs);

  const parsed = createAdminSchema.safeParse(rawInput);
  if (!parsed.success) {
    console.error("Validation error:", parsed.error.flatten().fieldErrors);
    process.exitCode = 1;
    return;
  }

  const existing = await db("users")
    .where({ email: parsed.data.email })
    .first("id");

  if (existing) {
    console.error(
      `An account with email "${parsed.data.email}" already exists.`
    );
    process.exitCode = 1;
    return;
  }

  const passwordHash = await argon2.hash(parsed.data.password, {
    type: argon2.argon2id,
  });

  const [created] = await db("users")
    .insert({
      name: parsed.data.name,
      email: parsed.data.email,
      password_hash: passwordHash,
      role: parsed.data.role,
      is_active: true,
    })
    .returning(["id", "name", "email", "role", "created_at"]);

  console.log("Admin account created successfully:", created);
}

run()
  .catch((err) => {
    console.error("Failed to create admin account:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabaseConnection();
  });
