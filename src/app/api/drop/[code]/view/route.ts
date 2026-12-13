import { consumeDropByCode } from "@/lib/drops";
import { NextResponse } from "next/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const drop = await consumeDropByCode(code);

  if (!drop) {
    return NextResponse.json(
      {
        success: false,
        message: "Drop not found, expired, or out of views.",
      },
      { status: 404 },
    );
  }

  return NextResponse.json({ success: true, ...drop });
}
