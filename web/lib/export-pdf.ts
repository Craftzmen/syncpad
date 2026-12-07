import { parseBoard } from "@/lib/kanban";
import { codeTokenStyle, highlightCode, type ExportNode } from "@/lib/export-page";
import { displayPageTitle, isGhostTitle } from "@/lib/page-title";

type PdfRun = {
  text: string;
  bold?: boolean;
  italics?: boolean;
  fontSize?: number;
  color?: string;
  background?: string;
  link?: string;
  decoration?: string | string[];
  decorationColor?: string;
};

type PdfBlock = Record<string, unknown>;

const PAGE_WIDTH = 595.28;
const PAGE_MARGIN_X = 36;
const CONTENT_WIDTH = Math.round(PAGE_WIDTH - PAGE_MARGIN_X * 2);

let pdfMakePromise: Promise<{ pdfMake: PdfMaker; font: string }> | null = null;

type PdfFile = {
  getBlob?: () => Promise<Blob | Uint8Array>;
  getBuffer?: () => Promise<Uint8Array>;
};

type PdfMaker = {
  addVirtualFileSystem: (vfs: Record<string, string>) => void;
  addFonts: (fonts: Record<string, Record<string, string>>) => void;
  addFontContainer: (container: {
    standardFonts?: unknown[];
    fonts?: Record<string, Record<string, string>>;
    vfs?: Record<string, string>;
  }) => void;
  createPdf: (definition: Record<string, unknown>) => PdfFile;
};

const INTER = {
  normal: "Inter-Regular.ttf",
  bold: "Inter-Bold.ttf",
  italics: "Inter-Italic.ttf",
  bolditalics: "Inter-BoldItalic.ttf",
};

type FontReader = (file: string) => Promise<Uint8Array>;
let fontReader: FontReader | null = null;
const emojiImages = new Map<string, string>();

export function setPdfEmojiImage(emoji: string, dataUrl: string) {
  emojiImages.set(emoji, dataUrl);
}

export function setPdfFontSource(reader: FontReader) {
  fontReader = reader;
  pdfMakePromise = null;
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  const chunk = 0x2000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

async function interFiles() {
  const files: Record<string, string> = {};
  for (const name of Object.values(INTER)) {
    const bytes = fontReader
      ? await fontReader(name)
      : await fetch(`/fonts/${name}`).then((response) => {
          if (!response.ok) throw new Error("Inter font failed to load");
          return response.arrayBuffer();
        });
    files[name] = bytesToBase64(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
  }
  return files;
}

function asMaker(imported: unknown) {
  const record = imported as { default?: PdfMaker; createPdf?: PdfMaker["createPdf"] };
  if (typeof record.createPdf === "function") return record as PdfMaker;
  if (record.default && typeof record.default.createPdf === "function") return record.default;
  throw new Error("PDF exporter failed to load");
}

function asVfs(imported: unknown) {
  const record = imported as { default?: Record<string, unknown> } & Record<string, unknown>;
  const source =
    record.default && typeof record.default["Roboto-Regular.ttf"] === "string"
      ? record.default
      : record;
  const files: Record<string, string> = {};
  for (const key of Object.keys(source)) {
    const value = source[key];
    if (typeof value === "string") files[key] = value;
  }
  if (typeof files["Roboto-Regular.ttf"] !== "string") {
    throw new Error("PDF fonts failed to load");
  }
  return files;
}

function asFontContainer(imported: unknown) {
  const record = imported as {
    default?: { standardFonts?: unknown[]; fonts?: Record<string, Record<string, string>> };
    standardFonts?: unknown[];
    fonts?: Record<string, Record<string, string>>;
  };
  const source = record.fonts ? record : record.default;
  if (!source?.fonts || !source.standardFonts) throw new Error("Code font failed to load");
  return source;
}

function loadPdfMaker() {
  if (!pdfMakePromise) {
    pdfMakePromise = (async () => {
      const pdfMake = asMaker(await import("pdfmake/build/pdfmake"));
      const vfs = asVfs(await import("pdfmake/build/vfs_fonts"));
      let font = "Roboto";
      try {
        Object.assign(vfs, await interFiles());
        pdfMake.addFonts({ Inter: INTER });
        font = "Inter";
      } catch (error) {
        console.error("Inter font failed to load, using the built-in PDF font", error);
      }
      pdfMake.addVirtualFileSystem(vfs);
      try {
        pdfMake.addFontContainer(asFontContainer(await import("pdfmake/build/standard-fonts/Courier")));
      } catch (error) {
        console.error("Code font failed to load", error);
      }
      return { pdfMake, font };
    })().catch((error) => {
      pdfMakePromise = null;
      throw error;
    });
  }
  return pdfMakePromise;
}

function safeUrl(value: unknown) {
  const trimmed = String(value ?? "").trim();
  if (!trimmed || /[\u0000-\u001f]/.test(trimmed)) return "";
  if (/^data:image\/[a-z0-9.+-]+;base64,/i.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.protocol === "http:" || url.protocol === "https:") return trimmed;
  } catch {
    return "";
  }
  return "";
}

function cssColor(value: unknown) {
  const color = String(value ?? "").trim();
  if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color)) return color;
  if (/^(?:rgb|hsl)a?\([\d\s,%.]+\)$/i.test(color)) return color;
  return "";
}

function percent(value: unknown) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 20 || number > 100) return null;
  return Math.round(number);
}

function attr(node: ExportNode, name: string) {
  return node.attrs?.[name];
}

function textOf(node: ExportNode): string {
  if (node.text) return node.text;
  if (node.type === "hardBreak") return "\n";
  if (node.type === "inlineMath") return String(attr(node, "latex") ?? "");
  return (node.content ?? []).map(textOf).join("");
}

function youtubeUrl(src: string) {
  const safe = safeUrl(src);
  if (safe) return safe;
  if (/^[\w-]{6,}$/.test(src)) return `https://www.youtube.com/watch?v=${src}`;
  return "";
}

function collectHeadings(node: ExportNode, into: { level: number; text: string }[]) {
  if (node.type === "heading") {
    const text = textOf(node).trim();
    if (text) into.push({ level: Number(attr(node, "level")) || 1, text });
  }
  if (node.type !== "toc") node.content?.forEach((child) => collectHeadings(child, into));
}

function flatten(parts: Array<PdfRun | PdfRun[] | null>) {
  const runs: PdfRun[] = [];
  for (const part of parts) {
    if (!part) continue;
    if (Array.isArray(part)) runs.push(...part);
    else runs.push(part);
  }
  return runs;
}

async function inlines(nodes: ExportNode[] | undefined) {
  const parts: Array<PdfRun | PdfRun[] | null> = [];
  for (const node of nodes ?? []) parts.push(await inline(node));
  return flatten(parts);
}

async function inline(node: ExportNode): Promise<PdfRun | PdfRun[] | null> {
  if (node.type === "hardBreak") return { text: "\n" };
  if (node.type === "inlineMath") {
    const latex = String(attr(node, "latex") ?? "").trim();
    return latex ? { text: latex, italics: true, color: "#37352f" } : null;
  }
  if (node.type !== "text") return inlines(node.content);
  const raw = node.text ?? "";
  if (!raw) return null;
  const marks = node.marks ?? [];
  const run: PdfRun = { text: raw };
  if (marks.some((mark) => mark.type === "bold")) run.bold = true;
  if (marks.some((mark) => mark.type === "italic")) run.italics = true;
  const decoration = [
    marks.some((mark) => mark.type === "underline") ? "underline" : "",
    marks.some((mark) => mark.type === "strike") ? "lineThrough" : "",
  ].filter(Boolean);
  if (decoration.length === 1) run.decoration = decoration[0];
  if (decoration.length > 1) run.decoration = decoration;
  if (marks.some((mark) => mark.type === "code")) {
    run.background = "#f3f3f1";
    run.fontSize = 10;
  }
  const highlight = marks.find((mark) => mark.type === "highlight");
  if (highlight) run.background = cssColor(highlight.attrs?.color) || "#fbf3db";
  const link = marks.find((mark) => mark.type === "link");
  const href = safeUrl(link?.attrs?.href);
  if (href) {
    run.link = href;
    run.color = "#37352f";
    run.decoration = "underline";
    run.decorationColor = "#37352f";
  }
  return run;
}

const hairline = {
  hLineWidth: () => 0.6,
  vLineWidth: () => 0.6,
  hLineColor: () => "#e6e6e6",
  vLineColor: () => "#e6e6e6",
  paddingLeft: () => 0,
  paddingRight: () => 0,
  paddingTop: () => 0,
  paddingBottom: () => 0,
};

const tableLines = {
  hLineWidth: () => 0.6,
  vLineWidth: () => 0.6,
  hLineColor: () => "#e4e3e0",
  vLineColor: () => "#e4e3e0",
  paddingLeft: () => 10,
  paddingRight: () => 10,
  paddingTop: () => 8,
  paddingBottom: () => 8,
};

function flushMargin(block: PdfBlock): PdfBlock {
  return { ...block, margin: [0, 0, 0, 0] };
}

function card(stack: PdfBlock[], fill?: string): PdfBlock {
  return {
    table: {
      widths: ["*"],
      body: [[{ stack, margin: [12, 10, 12, 10], fillColor: fill }]],
    },
    layout: fill ? "noBorders" : hairline,
    margin: [0, 6, 0, 6],
  };
}

async function blocks(nodes: ExportNode[] | undefined) {
  const out: PdfBlock[] = [];
  for (const node of nodes ?? []) {
    const piece = await block(node);
    if (!piece) continue;
    if (Array.isArray(piece)) out.push(...piece);
    else out.push(piece);
  }
  return out;
}

async function block(node: ExportNode): Promise<PdfBlock | PdfBlock[] | null> {
  switch (node.type) {
    case "doc":
      return blocks(node.content);
    case "paragraph": {
      const text = await inlines(node.content);
      if (text.length === 0) return null;
      return { text, margin: [0, 1, 0, 3] };
    }
    case "heading": {
      const level = Math.min(4, Math.max(1, Number(attr(node, "level")) || 1));
      const text = await inlines(node.content);
      return {
        text: text.length ? text : " ",
        style: `h${level}`,
        margin: [0, level === 1 ? 16 : 12, 0, 4],
      };
    }
    case "bulletList":
    case "orderedList":
      return list(node);
    case "taskList":
      return tasks(node);
    case "blockquote":
      return quote(await blocks(node.content));
    case "codeBlock":
      return codeBlock(textOf(node), String(attr(node, "language") ?? ""));
    case "horizontalRule":
      return {
        canvas: [
          {
            type: "line",
            x1: 0,
            y1: 0,
            x2: CONTENT_WIDTH,
            y2: 0,
            lineWidth: 0.6,
            lineColor: "#e6e6e6",
          },
        ],
        margin: [0, 10, 0, 10],
      };
    case "image":
      return imageBlock(node);
    case "youtube":
      return linkCard("YouTube", youtubeUrl(String(attr(node, "src") ?? "")));
    case "video": {
      const src = safeUrl(attr(node, "src"));
      if (!src || src.startsWith("data:")) return linkCard("Video", "");
      return linkCard("Video", src);
    }
    case "callout":
      return callout(String(attr(node, "emoji") || "💡"), await blocks(node.content));
    case "toggle":
      return toggle(node);
    case "kanban":
      return kanban(node);
    case "bookmark":
      return linkCard(
        String(attr(node, "title") || attr(node, "href") || "Bookmark"),
        safeUrl(attr(node, "href")),
      );
    case "mermaid":
      return diagram(String(attr(node, "source") ?? ""));
    case "blockMath": {
      const latex = String(attr(node, "latex") ?? "").trim();
      if (!latex) return null;
      return {
        text: latex,
        italics: true,
        alignment: "center",
        fontSize: 12,
        color: "#191919",
        margin: [0, 8, 0, 8],
      };
    }
    case "toc":
      return toc();
    case "table":
      return table(node);
    default:
      return blocks(node.content);
  }
}

async function list(node: ExportNode): Promise<PdfBlock> {
  const items: Array<PdfBlock | PdfBlock[]> = [];
  for (const item of node.content ?? []) {
    const inner = await blocks(item.content);
    items.push(inner.length <= 1 ? (inner[0] ?? { text: " " }) : { stack: inner });
  }
  if (node.type === "orderedList") {
    return {
      ol: items,
      start: Number(attr(node, "start")) || 1,
      margin: [0, 2, 0, 6],
    };
  }
  return { ul: items, margin: [0, 2, 0, 6] };
}

async function tasks(node: ExportNode): Promise<PdfBlock> {
  const rows: PdfBlock[] = [];
  for (const item of node.content ?? []) {
    const checked = Boolean(attr(item, "checked"));
    const inner = await blocks(item.content);
    rows.push({
      columns: [
        {
          width: 14,
          canvas: [
            checked
              ? { type: "rect", x: 0, y: 1, w: 10, h: 10, r: 2, color: "#2383e2" }
              : { type: "rect", x: 0, y: 1, w: 10, h: 10, r: 2, lineColor: "#b5b5b5", lineWidth: 1 },
          ],
        },
        {
          width: "*",
          stack: inner.length ? inner : [{ text: " " }],
          margin: [4, 0, 0, 0],
        },
      ],
      margin: [0, 1, 0, 3],
    });
  }
  return { stack: rows, margin: [0, 2, 0, 4] };
}

function quote(inner: PdfBlock[]): PdfBlock {
  return {
    table: {
      widths: [3, "*"],
      body: [[
        { text: "", fillColor: "#e4e4e2" },
        { stack: inner.length ? inner : [{ text: " " }], margin: [10, 1, 0, 1] },
      ]],
    },
    layout: "noBorders",
    margin: [0, 6, 0, 6],
  };
}

function codeBlock(code: string, language = ""): PdfBlock {
  const runs = highlightCode(code, language).map((span) => {
    const style = codeTokenStyle(span.classes);
    return {
      text: span.text,
      font: "Courier",
      color: style.color ?? "#37352f",
      italics: style.italics,
      preserveLeadingSpaces: true,
    };
  });
  return {
    table: {
      widths: ["*"],
      body: [[
        {
          text: runs.length ? runs : " ",
          font: "Courier",
          fontSize: 10,
          color: "#37352f",
          fillColor: "#f7f6f3",
          margin: [12, 9, 12, 9],
          preserveLeadingSpaces: true,
        },
      ]],
    },
    layout: "noBorders",
    margin: [0, 6, 0, 6],
  };
}

function kanban(node: ExportNode): PdfBlock {
  return {
    columns: parseBoard(attr(node, "board")).map((column) => ({
      stack: [
        { text: column.title || "Untitled", bold: true, fontSize: 11, color: "#191919", margin: [0, 0, 0, 4] },
        ...(column.cards.length > 0
          ? column.cards.map((card) => ({
              text: [
                card.title || "Untitled",
                [card.priority, card.due, card.assignee, ...card.labels].filter(Boolean).join(" · "),
                card.description,
              ]
                .filter(Boolean)
                .join("\n"),
              fontSize: 10,
              color: "#37352f",
              margin: [0, 0, 0, 6],
            }))
          : [{ text: " ", fontSize: 10 }]),
      ],
      width: "*",
    })),
    columnGap: 10,
    margin: [0, 6, 0, 8],
  };
}

function linkCard(label: string, href: string): PdfBlock {
  const stack: PdfBlock[] = [
    {
      text: label,
      bold: true,
      fontSize: 11,
      color: "#191919",
      link: href || undefined,
    },
  ];
  if (href) {
    stack.push({
      text: href,
      fontSize: 9,
      color: "#8a8a8a",
      link: href,
      margin: [0, 2, 0, 0],
    });
  }
  return card(stack);
}

async function callout(emoji: string, inner: PdfBlock[]): Promise<PdfBlock> {
  const icon = emojiImage(emoji);
  const text = (inner.length ? inner : [{ text: " " }]).map(flushMargin);
  return {
    table: {
      widths: [30, "*"],
      body: [[
        icon
          ? { image: icon, width: 15, margin: [12, 9, 0, 8], fillColor: "#f7f6f3" }
          : { text: "", margin: [12, 8, 0, 8], fillColor: "#f7f6f3" },
        {
          stack: text,
          margin: [6, 8, 12, 8],
          fillColor: "#f7f6f3",
        },
      ]],
    },
    layout: hairline,
    margin: [0, 4, 0, 4],
  };
}

async function toggle(node: ExportNode): Promise<PdfBlock> {
  const children = node.content ?? [];
  const summary = children[0] ? await block(children[0]) : { text: "Toggle", bold: true };
  const rest = await blocks(children.slice(1));
  const summaryBlock = summary
    ? Array.isArray(summary)
      ? { stack: summary }
      : summary
    : { text: "Toggle", bold: true };
  return {
    stack: [
      summaryBlock,
      rest.length ? { stack: rest, margin: [14, 2, 0, 2] } : { text: "" },
    ],
    margin: [0, 4, 0, 4],
  };
}

function toc(): PdfBlock | null {
  const headings: { level: number; text: string }[] = [];
  if (headingSource) collectHeadings(headingSource, headings);
  if (headings.length === 0) return null;
  return {
    stack: [
      { text: "On this page", fontSize: 9, color: "#8a8a8a", margin: [0, 2, 0, 4] },
      ...headings.map((heading) => ({
        text: heading.text,
        fontSize: 11,
        color: "#37352f",
        margin: [(heading.level - 1) * 12, 1, 0, 1],
      })),
    ],
    margin: [0, 4, 0, 8],
  };
}

async function table(node: ExportNode): Promise<PdfBlock | null> {
  const rows = (node.content ?? []).filter((row) => row.type === "tableRow");
  if (rows.length === 0) return null;
  const width = Math.max(...rows.map((row) => row.content?.length ?? 0));
  const body: PdfBlock[][] = [];
  for (const row of rows) {
    const cells: PdfBlock[] = [];
    for (const cell of row.content ?? []) {
      const inner = await blocks(cell.content);
      const header = cell.type === "tableHeader";
      const span = Number(attr(cell, "colspan"));
      const background = cssColor(attr(cell, "backgroundColor") ?? attr(cell, "background"));
      cells.push({
        stack: (inner.length ? inner : [{ text: " " }]).map(flushMargin),
        fillColor: background || (header ? "#f7f6f3" : "#ffffff"),
        bold: header || undefined,
        colSpan: span > 1 ? span : undefined,
      });
      for (let extra = 1; extra < span; extra += 1) cells.push({ text: "" });
    }
    while (cells.length < width) cells.push({ text: " ", fillColor: "#ffffff" });
    body.push(cells.slice(0, width));
  }
  const header = (rows[0]?.content ?? []).some((cell) => cell.type === "tableHeader");
  return {
    table: {
      headerRows: header ? 1 : 0,
      widths: Array.from({ length: width }, () => "*"),
      body,
    },
    layout: tableLines,
    margin: [0, 6, 0, 8],
  };
}

async function imageBlock(node: ExportNode): Promise<PdfBlock | null> {
  const src = safeUrl(attr(node, "src"));
  if (!src) return null;
  const data = await imageData(src);
  const alt = String(attr(node, "alt") ?? "").trim();
  if (!data) {
    return alt ? { text: alt, italics: true, color: "#8a8a8a", margin: [0, 4, 0, 4] } : null;
  }
  const ratio = percent(attr(node, "width")) ?? 100;
  const width = Math.max(96, Math.round((CONTENT_WIDTH * ratio) / 100));
  return { image: data, width, margin: [0, 6, 0, 6] };
}

async function diagram(source: string): Promise<PdfBlock | null> {
  const trimmed = source.trim();
  if (!trimmed) return null;
  try {
    const mermaid = (await import("mermaid")).default;
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      theme: "neutral",
      fontFamily: "Inter, sans-serif",
    });
    const id = `pdf-${Math.random().toString(36).slice(2, 8)}`;
    const rendered = await mermaid.render(id, trimmed);
    const svg = rendered.svg.replace(/<script[\s\S]*?<\/script>/gi, "");
    const png = await svgToPng(svg);
    if (png) return { image: png, width: Math.min(CONTENT_WIDTH, 460), margin: [0, 8, 0, 8] };
  } catch {
    return codeBlock(trimmed);
  }
  return codeBlock(trimmed);
}

async function imageData(src: string) {
  if (/^data:image\/(?:png|jpe?g);base64,/i.test(src)) return src;
  if (src.startsWith("data:image/")) return rasterize(src);
  if (typeof fetch !== "function") return null;
  try {
    const response = await fetch(src);
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!blob.type.startsWith("image/")) return null;
    const data = await blobToDataUrl(blob);
    if (/^data:image\/(?:png|jpe?g);base64,/i.test(data)) return data;
    return rasterize(data);
  } catch {
    return null;
  }
}

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.onload = () => resolve(String(reader.result || ""));
    reader.readAsDataURL(blob);
  });
}

function rasterize(src: string) {
  if (typeof document === "undefined") return Promise.resolve(null);
  return new Promise<string | null>((resolve) => {
    const image = new Image();
    image.onload = () => {
      const max = 1800;
      const scale = Math.min(1, max / Math.max(image.naturalWidth, image.naturalHeight, 1));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) {
        resolve(null);
        return;
      }
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.92));
    };
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function svgToPng(svg: string) {
  if (typeof document === "undefined") return Promise.resolve(null);
  return new Promise<string | null>((resolve) => {
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      const width = image.naturalWidth || 640;
      const height = image.naturalHeight || 200;
      const canvas = document.createElement("canvas");
      const scale = Math.min(2, 1400 / width);
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(url);
        resolve(null);
        return;
      }
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/png"));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    image.src = url;
  });
}

function emojiImage(emoji: string) {
  const prepared = emojiImages.get(emoji);
  if (prepared) return prepared;
  if (typeof document === "undefined" || !emoji.trim()) return null;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.font = "96px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(emoji, size / 2, size / 2);
  return cropCanvas(canvas).toDataURL("image/png");
}

function cropCanvas(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) return canvas;
  const { width, height } = canvas;
  const pixels = context.getImageData(0, 0, width, height).data;
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (pixels[(y * width + x) * 4 + 3] <= 16) continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < minX || maxY < minY) return canvas;
  const pad = 4;
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const sw = Math.min(width - sx, maxX - minX + 1 + pad * 2);
  const sh = Math.min(height - sy, maxY - minY + 1 + pad * 2);
  const cropped = document.createElement("canvas");
  cropped.width = sw;
  cropped.height = sh;
  cropped.getContext("2d")?.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
  return cropped;
}

let headingSource: ExportNode | null = null;

export async function pageToPdf(doc: ExportNode, title: string, emoji?: string | null) {
  headingSource = doc.type === "doc" ? doc : { type: "doc", content: [doc] };
  try {
    const body = await blocks(doc.type === "doc" ? doc.content : [doc]);
    const name = isGhostTitle(title) ? "Page" : displayPageTitle(title);
    const content: PdfBlock[] = [];
    const icon = emoji?.trim() ? emojiImage(emoji.trim()) : null;
    if (icon) content.push({ image: icon, width: 36, margin: [0, 0, 0, 12] });
    if (!isGhostTitle(title)) {
      content.push({ text: name, style: "title", margin: [0, 0, 0, 8] });
    }
    content.push(...(body.length ? body : [{ text: "" }]));
    const { pdfMake, font } = await loadPdfMaker();
    const file = pdfMake.createPdf({
      info: { title: name },
      pageSize: "A4",
      pageMargins: [PAGE_MARGIN_X, 40, PAGE_MARGIN_X, 32],
      defaultStyle: {
        font,
        fontSize: 12,
        color: "#37352f",
        lineHeight: 1.5,
      },
      styles: {
        title: { fontSize: 30, bold: true, color: "#37352f" },
        h1: { fontSize: 22, bold: true, color: "#37352f" },
        h2: { fontSize: 18, bold: true, color: "#37352f" },
        h3: { fontSize: 15, bold: true, color: "#37352f" },
        h4: { fontSize: 13, bold: true, color: "#37352f" },
      },
      footer: (current: number) => ({
        text: String(current),
        alignment: "right",
        margin: [0, 10, PAGE_MARGIN_X, 0],
        fontSize: 9,
        color: "#b0b0b0",
      }),
      content,
    });
    const bytes = file.getBlob ? await file.getBlob() : await file.getBuffer?.();
    if (!bytes) throw new Error("PDF exporter failed to create a file");
    if (bytes instanceof Blob) return bytes;
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    return new Blob([copy], { type: "application/pdf" });
  } finally {
    headingSource = null;
  }
}
