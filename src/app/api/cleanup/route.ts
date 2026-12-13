import { db } from "@/db";
import { drops } from "@/db/schema";
import { deleteR2ObjectsBatch } from "@/lib/r2";
import { gte, inArray, lte, or, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

const BATCH_SIZE = 1000;

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    // Local development convenience. Production must configure CRON_SECRET.
    return process.env.NODE_ENV !== "production";
  }

  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 },
    );
  }

  const dryRun = new URL(request.url).searchParams.get("dryRun") === "1";

  // Expired OR view-exhausted. The order matters: views must be the left side.
  const cleanupCondition = or(
    lte(drops.expiresAt, sql`now()`),
    gte(drops.views, drops.maxViews),
  );

  const expiredDrops = await db
    .select({
      id: drops.id,
      fileKey: drops.fileKey,
    })
    .from(drops)
    .where(cleanupCondition)
    .limit(BATCH_SIZE);

  const fileKeys = expiredDrops
    .map((drop) => drop.fileKey)
    .filter((key): key is string => Boolean(key));

  if (dryRun) {
    return NextResponse.json({
      success: true,
      dryRun: true,
      cleanedCount: expiredDrops.length,
      filesDeleted: fileKeys.length,
      hasMore: expiredDrops.length === BATCH_SIZE,
    });
  }

  if (expiredDrops.length === 0) {
    return NextResponse.json({
      success: true,
      dryRun: false,
      cleanedCount: 0,
      filesDeleted: 0,
      hasMore: false,
    });
  }

  // Delete database rows first so a failed storage delete can only leave orphaned
  // R2 objects, never a visible drop pointing at a missing file.
  await db.delete(drops).where(
    inArray(
      drops.id,
      expiredDrops.map((drop) => drop.id),
    ),
  );

  let filesDeleted = 0;
  if (fileKeys.length > 0) {
    try {
      await deleteR2ObjectsBatch(fileKeys);
      filesDeleted = fileKeys.length;
    } catch (error) {
      console.error("cleanup: failed to delete R2 objects", error);
    }
  }

  return NextResponse.json({
    success: true,
    dryRun: false,
    cleanedCount: expiredDrops.length,
    filesDeleted,
    hasMore: expiredDrops.length === BATCH_SIZE,
  });
}

export const dynamic = "force-dynamic";
