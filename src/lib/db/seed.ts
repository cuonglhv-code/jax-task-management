import { db } from "./index";
import { allowlist } from "./schema";
import { eq } from "drizzle-orm";
import { normalizeEmail } from "./queries/users";

async function seed() {
  const rawEmail = process.env.SEED_MANAGER_EMAIL;
  const name = process.env.SEED_MANAGER_NAME ?? "Manager";

  if (!rawEmail) {
    throw new Error(
      "SEED_MANAGER_EMAIL must be set to bootstrap the first manager account"
    );
  }

  // Must match the normalization applied at lookup time (getAllowlistEntry),
  // or an uppercase-containing SEED_MANAGER_EMAIL silently locks out the
  // very account meant to bootstrap the rest of the team.
  const email = normalizeEmail(rawEmail);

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
