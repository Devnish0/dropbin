import { createFileDrop, createTextDrop } from "@/lib/drops";
import {
  createFileDropSchema,
  createTextDropSchema,
} from "@/lib/validations/drop";
import { corsJson, corsPreflight } from "@/lib/cors";
import { resolveUserId } from "@/lib/session";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function POST(request: Request) {
  const body = await request.json();

  if (body.type === "image" || body.type === "file") {
    const parsedBody = createFileDropSchema.safeParse(body);
    if (!parsedBody.success) {
      return corsJson(request, {
        success: false,
        error: parsedBody.error.issues[0].message,
      });
    }
    const userId = await resolveUserId(request);
    const response = await createFileDrop(parsedBody.data, userId);
    return corsJson(request, response);
  }

  const parsedBody = createTextDropSchema.safeParse(body);
  if (!parsedBody.success) {
    return corsJson(request, {
      success: false,
      error: parsedBody.error.issues[0].message,
    });
  }

  const userId = await resolveUserId(request);
  const response = await createTextDrop(parsedBody.data, userId);
  return corsJson(request, response);
}
