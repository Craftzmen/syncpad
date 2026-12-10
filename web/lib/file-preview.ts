const previewCache = new Map<string, string>();

export function cachedFilePreview(id: string) {
  return previewCache.get(id) ?? null;
}

type PreviewFile = {
  id: string;
  mimeType: string;
  data: string;
};

export async function filePreviewUrl(file: PreviewFile) {
  const cached = previewCache.get(file.id);
  if (cached) return cached;

  let url: string | null = null;
  if (file.mimeType === "application/pdf") url = await renderPdf(file.data);
  else if (file.mimeType.startsWith("text/")) url = renderText(file.data);

  if (url) previewCache.set(file.id, url);
  return url;
}

async function renderPdf(base64: string) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const task = pdfjs.getDocument({
    data: base64ToBytes(base64),
    useSystemFonts: true,
    isEvalSupported: false,
  });
  const pdf = await task.promise;
  try {
    const page = await pdf.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 360 / base.width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, viewport }).promise;
    return canvas.toDataURL("image/jpeg", 0.86);
  } finally {
    await pdf.destroy();
  }
}

function renderText(base64: string) {
  const text = decodeBase64(base64).replace(/\s+/g, " ").trim().slice(0, 700);
  const canvas = document.createElement("canvas");
  canvas.width = 360;
  canvas.height = 460;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#2b2b2b";
  context.font = "16px ui-sans-serif, system-ui, sans-serif";
  let line = "";
  let y = 36;
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (context.measureText(next).width > 312) {
      context.fillText(line, 24, y);
      line = word;
      y += 24;
      if (y > 430) break;
    } else {
      line = next;
    }
  }
  if (line && y <= 430) context.fillText(line, 24, y);
  return canvas.toDataURL("image/png");
}

function base64ToBytes(base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function decodeBase64(base64: string) {
  return new TextDecoder().decode(base64ToBytes(base64));
}
