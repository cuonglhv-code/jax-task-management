import { db } from "./index";
import { allowlist } from "./schema";
import { eq } from "drizzle-orm";

async function seed() {
  const email = process.env.SEED_MANAGER_EMAIL;
  const name = process.env.SEED_MANAGER_NAME ?? "Manager";

  if (!email) {
    throw new Error(
      "SEED_MANAGER_EMAIL must be set to bootstrap the first manager account"
    );
  }

  const existing = await db
    .select()
    .from(allowlist)
    .where(eq(allowlist.email, email))
    .limit(1);

  if (existing.length > 0) {
    console.log(`Allowlist already contains ${email}, skipping.`);
    return;
  }

  await db.insert(allowlist).values({
    email,
    assignedRole: "manager",
  });

  console.log(`Added ${email} (${name}) to the allowlist as manager.`);
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
