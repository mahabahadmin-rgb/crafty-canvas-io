import type { MahabahAuthContext } from "@/lib/supabase/auth";
import { uploadPublicSubmissionDocument } from "@/lib/supabase/mahabah";

const allowedMimeTypes = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

export function validUploadedFiles(form: FormData) {
  const files = form
    .getAll("files")
    .filter((value): value is File => value instanceof File && value.size > 0);
  const invalid = files.find(
    (file) => file.size > 10 * 1024 * 1024 || !allowedMimeTypes.has(file.type),
  );
  return { files, invalid };
}

// Only the server's verified session can assign a request or document to an account.
export function submissionOwner(actor: MahabahAuthContext | null) {
  const organizationId = actor?.role === "business" ? actor.organizationId : null;
  return { ownerUserId: organizationId ? null : (actor?.userId ?? null), organizationId };
}

export async function uploadPublicSubmissionDocuments(
  files: File[],
  actor: MahabahAuthContext | null,
  target: { entityId: string; entityType: string; label: string },
) {
  // The parent record already exists. Return a partial result even if storage throws,
  // and wait for every upload so retries never race an unfinished first submission.
  const uploads = await Promise.allSettled(
    files.map((file) =>
      uploadPublicSubmissionDocument({
        ...target,
        ...submissionOwner(actor),
        uploadedBy: actor?.userId ?? null,
        file,
      }),
    ),
  );
  return uploads.every((result) => result.status === "fulfilled" && result.value.persisted);
}
