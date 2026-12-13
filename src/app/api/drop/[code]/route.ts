import { getDropByCode } from "@/lib/drops";
import { corsJson, corsPreflight } from "@/lib/cors";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const drop = await getDropByCode(code);
  if (!drop) {
    return corsJson(request, {
      success: false,
      message: "cannot find your code",
    });
  }
  return corsJson(request, { success: true, ...drop });
}
