import { google, calendar_v3 } from "googleapis";
import { getUserById } from "@/lib/db/queries/users";
import { decryptToken } from "@/lib/auth/token-crypto";

/**
 * Returns an authenticated Calendar client for the given user, or null if
 * they never granted Calendar scope (or their token is otherwise missing).
 * Callers must treat null as "skip sync", not an error.
 */
export async function getCalendarClientForUser(
  userId: string
): Promise<calendar_v3.Calendar | null> {
  const user = await getUserById(userId);
  if (!user?.googleRefreshTokenEncrypted) return null;

  if (!process.env.AUTH_GOOGLE_ID || !process.env.AUTH_GOOGLE_SECRET) {
    return null;
  }

  let refreshToken: string;
  try {
    refreshToken = decryptToken(user.googleRefreshTokenEncrypted);
  } catch {
    return null;
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.AUTH_GOOGLE_ID,
    process.env.AUTH_GOOGLE_SECRET
  );
  oauth2Client.setCredentials({ refresh_token: refreshToken });

  return google.calendar({ version: "v3", auth: oauth2Client });
}
