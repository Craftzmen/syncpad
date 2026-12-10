export type ChatAttachmentPayload = {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  data: string;
};

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const MAX_FILES = 6;

const ALLOWED = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
  "text/plain",
]);

export function isAllowedAttachmentType(mimeType: string) {
  return ALLOWED.has(mimeType);
}

const EXTENSION_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  pdf: "application/pdf",
  txt: "text/plain",
};

function resolveMimeType(file: File) {
  if (isAllowedAttachmentType(file.type)) return file.type;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return EXTENSION_MIME[extension] ?? "";
}

export async function filesToAttachments(files: FileList | File[]): Promise<ChatAttachmentPayload[]> {
  const list = [...files].slice(0, MAX_FILES);
  const out: ChatAttachmentPayload[] = [];
  for (const file of list) {
    const mimeType = resolveMimeType(file);
    if (!mimeType) {
      throw new Error(`Unsupported file type: ${file.name}`);
    }
    if (file.size > MAX_FILE_BYTES) {
      throw new Error(`File too large (max 8MB): ${file.name}`);
    }
    const data = await readBase64(file);
    out.push({
      id: crypto.randomUUID(),
      name: file.name,
      mimeType,
      size: file.size,
      data,
    });
  }
  return out;
}

function readBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const base64 = result.includes(",") ? result.split(",")[1]! : result;
      resolve(base64);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function parseAttachmentsJson(raw: string | null | undefined): ChatAttachmentPayload[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as ChatAttachmentPayload[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}