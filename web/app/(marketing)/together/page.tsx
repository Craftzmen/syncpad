import type { Metadata } from "next";
import { Eye, PencilLine } from "lucide-react";

import { Band, Intro, Mark, Scene } from "@/components/marketing/frame";
import { CommentScene, CursorLine, ShareScene } from "@/components/marketing/scenes";

export const metadata: Metadata = {
  title: "Together — SyncPad",
  description:
    "Live cursors, comments, and edit or view access on a SyncPad page.",
};

export default function TogetherPage() {
  return (
    <>
      <Band tone="blue">
        <Intro
          eyebrow="Together"
          title="The page shows who is here."
          body="When two people open the same document, each one sees the other's cursor and the writing as it changes. Avatars collect in the header. A name pill sits just above the cursor, in that person's color, with white text and a white ring."
        />
        <div className="mt-8">
          <Scene label="Amina is writing">
            <div className="mb-10 flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-full bg-[#f3d7c3] text-[13px] font-medium text-[#6b3d24]">A</span>
              <div>
                <p className="text-[13px] font-medium">Amina</p>
                <p className="text-[12px] text-black/45">On this page</p>
              </div>
              <span className="ml-auto flex size-8 items-center justify-center rounded-full bg-[#d7e4f7] text-[13px] font-medium text-[#23406b] ring-2 ring-white">M</span>
            </div>
            <CursorLine />
          </Scene>
        </div>
      </Band>

      <Band tone="peach">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <Intro
            eyebrow="Comments"
            title="A note stays on the sentence."
            body="Highlight a passage and leave a comment. The mark stays on the text. Hover it to read the note, or open the comment list from the page. When you are signed in, a comment can also email the owner and the other people on the page."
          />
          <Scene label="Comment">
            <CommentScene />
          </Scene>
        </div>
      </Band>

      <Band tone="green">
        <Intro
          eyebrow="Sharing"
          title="Edit access changes the page. View access reads it."
          body="Invite someone by email and choose edit or view. An existing account sees the page under Shared without reloading the app. A share link can also open the page for someone you send it to."
        />
        <div className="mt-8">
          <ShareScene />
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <article className="rounded-2xl border border-black/[0.08] bg-white px-5 py-5">
            <Mark icon={PencilLine} />
            <h3 className="mt-3 text-[16px] font-semibold tracking-[-0.02em]">Can edit</h3>
            <ul className="mt-3 space-y-2 text-[14px] leading-6 text-black/65">
              <li>Change the title, the blocks, the icon, and the cover.</li>
              <li>Invite other people and choose their access.</li>
              <li>Save a version and restore an earlier one.</li>
              <li>The owner can move the page to trash.</li>
            </ul>
          </article>
          <article className="rounded-2xl border border-black/[0.08] bg-white px-5 py-5">
            <Mark icon={Eye} />
            <h3 className="mt-3 text-[16px] font-semibold tracking-[-0.02em]">Can view</h3>
            <ul className="mt-3 space-y-2 text-[14px] leading-6 text-black/65">
              <li>Read the page while other people write.</li>
              <li>See the cursors and the avatars.</li>
              <li>Leave a comment when signed in.</li>
              <li>Export PDF, HTML, or Markdown.</li>
            </ul>
          </article>
        </div>
      </Band>

      <Band>
        <Intro
          eyebrow="While you are away"
          title="The page is still there when you come back."
          body="Titles, sidebar names, and the note itself save as they change. Open another page and return, and the writing you left is the writing you see. A shared page stays in Shared, with the pin still on it if you pinned it."
        />
      </Band>
    </>
  );
}