const HIDDEN_HOST_STYLE =
  "position:fixed;left:-10000px;top:0;width:1px;height:1px;overflow:hidden;visibility:hidden;pointer-events:none;";

export type MermaidDiagram = {
  svg: string;
  width: number;
  height: number;
};

function safeCanvasDataUrl(canvas: HTMLCanvasElement, type: string, quality?: number) {
  try {
    return canvas.toDataURL(type, quality);
  } catch {
    return null;
  }
}

function stripForeignObjects(svg: SVGSVGElement) {
  for (const foreign of [...svg.querySelectorAll("foreignObject")]) {
    const text = foreign.textContent?.replace(/\s+/g, " ").trim() ?? "";
    if (!text) {
      foreign.remove();
      continue;
    }
    const width = Number(foreign.getAttribute("width")) || 80;
    const height = Number(foreign.getAttribute("height")) || 24;
    const x = Number(foreign.getAttribute("x")) || 0;
    const y = Number(foreign.getAttribute("y")) || 0;
    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", String(x + width / 2));
    label.setAttribute("y", String(y + height / 2));
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("dominant-baseline", "middle");
    label.setAttribute("font-family", "Inter, ui-sans-serif, sans-serif");
    label.setAttribute("font-size", "14");
    label.setAttribute("fill", "#37352f");
    label.textContent = text;
    foreign.parentNode?.insertBefore(label, foreign);
    foreign.remove();
  }
}

function fitSvgViewBox(svg: SVGSVGElement, padding = 12) {
  const target =
    svg.querySelector<SVGGraphicsElement>(".root, g.root") ??
    svg.querySelector<SVGGraphicsElement>("g") ??
    svg;
  let box: DOMRect;
  try {
    box = target.getBBox();
  } catch {
    return { width: 360, height: 180 };
  }
  if (!box.width || !box.height) return { width: 360, height: 180 };

  const x = box.x - padding;
  const y = box.y - padding;
  const width = Math.max(1, box.width + padding * 2);
  const height = Math.max(1, box.height + padding * 2);
  svg.setAttribute("viewBox", `${x} ${y} ${width} ${height}`);
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  return { width, height };
}

export async function renderMermaidDiagram(source: string): Promise<MermaidDiagram | null> {
  if (typeof document === "undefined") return null;
  const trimmed = source.trim();
  if (!trimmed) return null;

  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = HIDDEN_HOST_STYLE;
  document.body.appendChild(host);

  const id = `syncpad-export-${Math.random().toString(36).slice(2, 10)}`;

  try {
    const mermaid = (await import("mermaid")).default;
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      theme: "neutral",
      fontFamily: "Inter, ui-sans-serif, sans-serif",
      flowchart: { htmlLabels: false, useMaxWidth: false },
      themeVariables: {
        fontSize: "14px",
        fontFamily: "Inter, ui-sans-serif, sans-serif",
      },
    });

    const rendered = await mermaid.render(id, trimmed, host);
    document.getElementById(id)?.remove();

    host.innerHTML = rendered.svg.replace(/<script[\s\S]*?<\/script>/gi, "");
    const svg = host.querySelector("svg");
    if (!(svg instanceof SVGSVGElement)) return null;

    stripForeignObjects(svg);
    const { width, height } = fitSvgViewBox(svg);
    const serialized = new XMLSerializer().serializeToString(svg);
    return { svg: serialized, width, height };
  } catch {
    return null;
  } finally {
    host.remove();
    document.getElementById(id)?.remove();
  }
}

export function rasterizeSvgToPng(
  svg: string,
  width: number,
  height: number,
  pixelRatio = 2,
): Promise<string | null> {
  if (typeof document === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(width * pixelRatio));
        canvas.height = Math.max(1, Math.round(height * pixelRatio));
        const context = canvas.getContext("2d");
        if (!context) {
          resolve(null);
          return;
        }
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(safeCanvasDataUrl(canvas, "image/png"));
      } catch {
        resolve(null);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    image.src = url;
  });
}

export async function mermaidDiagramToPng(
  source: string,
  maxWidth: number,
): Promise<{ dataUrl: string; width: number } | null> {
  const diagram = await renderMermaidDiagram(source);
  if (!diagram) return null;
  const scale = Math.min(1, maxWidth / diagram.width);
  const width = Math.max(96, Math.round(diagram.width * scale));
  const height = Math.max(48, Math.round(diagram.height * scale));
  const dataUrl = await rasterizeSvgToPng(diagram.svg, width, height);
  if (!dataUrl) return null;
  return { dataUrl, width };
}