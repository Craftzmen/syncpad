import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { requireDb } from "@/db";
import { shareLinks } from "@/db/schema";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ token: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  const { token } = await params;
  const database = requireDb();
  const [link] = await database
    .select()
    .from(shareLinks)
    .where(eq(shareLinks.token, token))
    .limit(1);

  if (!link || (link.expiresAt && link.expiresAt < new Date())) {
    return unavailable();
  }

  const cookieStore = await cookies();
  cookieStore.set(`share_${link.documentId}`, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: new URL(request.url).protocol === "https:",
    maxAge: 60 * 60 * 24 * 7,
  });

  redirect(`/doc/${link.documentId}`);
}

function unavailable() {
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Link unavailable · SyncPad</title>
  </head>
  <body style="margin:0;min-height:100vh;display:grid;place-items:center;font-family:Inter,ui-sans-serif,system-ui,sans-serif;background:#fff;color:#1c1c1c">
    <main style="max-width:24rem;padding:2rem;text-align:center">
      <h1 style="margin:0;font-size:1.25rem;font-weight:600">This link is unavailable</h1>
      <p style="margin:0.75rem 0 0;line-height:1.5;color:#5c5c5c">It may have expired, or this page is no longer shared.</p>
    </main>
  </body>
</html>`;

  return new Response(html, {
    status: 404,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
