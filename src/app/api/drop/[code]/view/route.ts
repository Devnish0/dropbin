import { consumeDropByCode } from "@/lib/drops";
import { corsJson, corsPreflight } from "@/lib/cors";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const drop = await consumeDropByCode(code);

  if (!drop) {
    return corsJson(
      request,
      {
        success: false,
        message: "Drop not found, expired, or out of views.",
      },
      { status: 404 },
    );
  }

  return corsJson(request, { success: true, ...drop });
}
