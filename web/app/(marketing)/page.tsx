import type { Metadata } from "next";
import {
  Download,
  Eye,
  FilePlus,
  History,
  LogIn,
  MessageSquare,
  PencilLine,
  Pin,
  UserPlus,
  Users,
} from "lucide-react";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { ProductPreview } from "@/components/auth-pages";
import { Band, Intro, Mark, PrimaryLink, QuietLink, Scene } from "@/components/marketing/frame";
import {
  CommentScene,
  CursorLine,
  ExportScene,
  HistoryScene,
  PagePicture,
  ShareScene,
} from "@/components/marketing/scenes";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SyncPad — pages you write together",
  description:
    "A calm collaborative editor for notes, specs, and shared documents. Live cursors, comments, access, and export stay on the page.",
};

const FEATURES = [
  {
    title: "Live editing",
    icon: PencilLine,
    body: "Open the same page with someone else and the writing updates as it changes. A title typed in the header shows up in the sidebar. Leaving the page and coming back keeps what you just wrote.",
  },
  {
    title: "Presence",
    icon: Users,
    body: "Avatars sit in the header for the people already on the document. A name pill in that person's color marks the cursor, with white text and a white ring so it stays readable on a picture or on the page.",
  },
  {
    title: "Comments",
    icon: MessageSquare,
    body: "A comment stays beside the passage. Hover the mark to peek at it, or open the list from the page. A new comment can email the owner and the other people on the page.",
  },
  {
    title: "Edit or view",
    icon: Eye,
    body: "Invite an email address to edit the page, or to view it. Edit can change the writing. View can read it, leave a comment while signed in, and export it.",
  },
  {
    title: "Version history",
    icon: History,
    body: "Save the page as it stands. The drawer lists those versions. Restore one when the page needs to go back, and the current writing is replaced by that saved copy.",
  },
  {
    title: "Pins and Shared",
    icon: Pin,
    body: "Pin a page to keep it at the top of the sidebar. A page with other people on it lives under Shared. A page that is only yours stays under Private.",
  },
] as const;

const STEPS = [
  {
    title: "Sign in",
    icon: LogIn,
    body: "Continue with Google or GitHub. The same email can use either one, and the pages stay on that account.",
  },
  {
    title: "Open a page",
    icon: FilePlus,
    body: "Create a page from the sidebar or the search menu. The title, icon, and cover save as you set them.",
  },
  {
    title: "Invite someone",
    icon: UserPlus,
    body: "Share the page as edit or view. It appears in their Shared list while SyncPad is open, without a full reload.",
  },
  {
    title: "Take it with you",
    icon: Download,
    body: "Export the page as PDF, HTML, or Markdown. The file includes the title and the blocks on the page.",
  },
] as const;

export default async function HomePage() {
  const session = await auth();
  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <>
      <Band>
        <div className="mx-auto max-w-[42rem] text-center">
          <p className="text-[13px] font-medium text-black/45">Collaborative documents</p>
          <h1 className="mt-3 text-[40px] leading-[1.05] font-semibold tracking-[-0.04em] text-balance sm:text-[60px]">
            A calm editor for pages you write together.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[16px] leading-7 text-black/60">
            Notes, specs, and shared documents. Live cursors, comments, and access stay on the page, and the writing can leave as PDF, HTML, or Markdown.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <PrimaryLink href="/login">Sign in</PrimaryLink>
            <QuietLink href="/product">See the product</QuietLink>
          </div>
        </div>
        <div className="mt-12">
          <ProductPreview />
        </div>
      </Band>

      <Band tight className="border-t border-black/[0.06]">
        <div className="grid gap-px overflow-hidden rounded-2xl border border-black/[0.08] bg-black/[0.08] sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <article key={feature.title} className="bg-white px-5 py-6">
              <Mark icon={feature.icon} />
              <h2 className="mt-3 text-[16px] font-semibold tracking-[-0.02em]">{feature.title}</h2>
              <p className="mt-2 text-[14px] leading-6 text-black/60">{feature.body}</p>
            </article>
          ))}
        </div>
      </Band>

      <Band tone="cream">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <Intro
            eyebrow="Writing"
            title="The blocks the page is made of."
            body="Press / and insert a heading, a to-do, a callout, a table, code, a picture, a video, a formula, or a diagram. Drag a corner to resize an image or a video after it is on the page."
          />
          <Scene label="Launch note">
            <p className="text-[15px] leading-7">A shared page for the launch, with the decisions written once.</p>
            <div className="mt-3">
              <PagePicture src="/covers/bloom.jpg" alt="A picture in the note, between the writing" />
            </div>
            <div className="mt-3 flex gap-2 rounded-lg bg-[#f7f6f3] px-3 py-2.5 text-[14px] leading-6">
              <span>💡</span>
              <span>Ship the editor first. Sharing and presence stay on the page.</span>
            </div>
            <p className="mt-3 border-l-2 border-black/15 pl-3 text-[14px] leading-6 text-black/55">
              Keep the page calm. The writing is the interface.
            </p>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-[#f6f5f4] px-3 py-2.5 font-mono text-[12.5px] leading-5">
              <span className="text-[#d73a49]">const</span> role = <span className="text-[#032f62]">&quot;edit&quot;</span>
            </pre>
          </Scene>
        </div>
        <p className="mt-8">
          <QuietLink href="/writing">Every block</QuietLink>
        </p>
      </Band>

      <Band tone="blue">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
          <Scene label="On this page">
            <div className="mb-8 flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-[#f3d7c3] text-[12px] font-medium text-[#6b3d24]">A</span>
              <span className="-ml-2 flex size-7 items-center justify-center rounded-full bg-[#d7e4f7] text-[12px] font-medium text-[#23406b] ring-2 ring-white">M</span>
              <p className="ml-1 text-[13px] text-black/50">Amina and Malik are in the document.</p>
            </div>
            <CursorLine />
            <div className="mt-8">
              <CommentScene />
            </div>
          </Scene>
          <Intro
            eyebrow="Together"
            title="See who is writing, and what they marked."
            body="The cursor carries a name. The comment sits on the sentence. Presence in the header shows who is here, so the page stays the place where the work happens."
          />
        </div>
        <p className="mt-8">
          <QuietLink href="/together">How people share a page</QuietLink>
        </p>
      </Band>

      <Band tone="green">
        <Intro
          eyebrow="Access"
          title="Invite someone to edit, or to view."
          body="An email invite adds that person to the page. If they already have an account, the page shows up under Shared while their app is open. A view-only person reads and exports. An editor changes the writing."
        />
        <div className="mt-8">
          <ShareScene />
        </div>
      </Band>

      <Band tone="peach">
        <Intro
          eyebrow="Keep the work"
          title="Save a version, pin the page, or take a copy with you."
          body="Version history keeps a named copy you can restore. Pinning holds a page at the top of the sidebar. The owner can move a page to trash and restore it later. Export writes the current page out as PDF, HTML, or Markdown."
        />
        <div className="mt-8 space-y-4">
          <HistoryScene />
          <ExportScene />
        </div>
      </Band>

      <Band>
        <Intro
          eyebrow="From sign-in to a shared page"
          title="Four steps, then the page is live."
        />
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-black/[0.08] bg-[#fafafa] px-4 py-5">
              <div className="flex items-center justify-between">
                <Mark icon={step.icon} />
                <p className="text-[12px] font-medium text-black/35">0{index + 1}</p>
              </div>
              <h3 className="mt-3 text-[16px] font-semibold tracking-[-0.02em]">{step.title}</h3>
              <p className="mt-2 text-[14px] leading-6 text-black/60">{step.body}</p>
            </li>
          ))}
        </ol>
      </Band>

      <Band tone="ink">
        <p className="text-[13px] font-medium text-white/50">SyncPad</p>
        <h2 className="mt-2 max-w-xl text-[32px] leading-[1.12] font-semibold tracking-[-0.035em] sm:text-[44px]">
          Open a page and write it with someone else.
        </h2>
        <p className="mt-4 max-w-lg text-[16px] leading-7 text-white/70">
          Sign in with Google or GitHub. The document, the people, and the access are waiting on the page.
        </p>
        <div className="mt-8">
          <PrimaryLink href="/login" light>
            Sign in
          </PrimaryLink>
        </div>
      </Band>
    </>
  );
}
