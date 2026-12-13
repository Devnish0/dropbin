import { getPresignedUploadUrl } from "@/lib/r2";
import { fileUploadSchema } from "@/lib/validations/upload";
import { corsJson, corsPreflight } from "@/lib/cors";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function POST(request: Request) {
  const body = await request.json();
  const parsedBody = fileUploadSchema.safeParse(body);

  if (!parsedBody.success) {
    return corsJson(request, {
      success: false,
      error: parsedBody.error.issues[0].message,
    });
  }

  const fileKey = `uploads/${crypto.randomUUID()}-${parsedBody.data.fileName}`;
  const uploadUrl = await getPresignedUploadUrl(
    fileKey,
    parsedBody.data.contentType,
  );
  return corsJson(request, { uploadUrl, fileKey }, { status: 200 });
}
