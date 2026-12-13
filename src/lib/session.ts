import { cookies } from "next/headers";
import { cookieName } from "./constants";
import { db } from "@/db";
import { users } from "@/db/schema";

// Any UUID shape is accepted so the client can pick its own generator.
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const getOrCreateSession = async () => {
  const cookieStore = await cookies();

  const sessionCookie = cookieStore.get(cookieName);

  if (!sessionCookie || !sessionCookie.value) {
    const [{ id }] = await db.insert(users).values({}).returning({ id: users.id });

    cookieStore.set(cookieName, id, {
      httpOnly: true,
      secure: process.env.NODE_ENV == "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
    });

    return id;
  }

  return sessionCookie.value;
};

/**
 * Resolve the user for a request. Native clients cannot rely on cross-origin
 * cookies, so they send a device UUID. Web requests keep using the cookie.
 */
export async function resolveUserId(request: Request): Promise<string> {
  const deviceId = request.headers.get("x-dropbin-device-id");

  if (deviceId && UUID_PATTERN.test(deviceId)) {
    await db.insert(users).values({ id: deviceId }).onConflictDoNothing();
    return deviceId;
  }

  return getOrCreateSession();
}

export default getOrCreateSession;
