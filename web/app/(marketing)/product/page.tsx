import type { Metadata } from "next";
import { Mail, RotateCcw, Settings, Trash2 } from "lucide-react";

import { Band, Intro, Mark, PrimaryLink, Scene } from "@/components/marketing/frame";
import {
  ExportScene,
  PageChromeScene,
  PaletteScene,
  SidebarScene,
} from "@/components/marketing/scenes";

export const metadata: Metadata = {
  title: "Product — SyncPad",
  description:
    "The SyncPad workspace: sidebar, search, icons and covers, trash, settings, and export.",
};

export default function ProductPage() {
  return (
    <>
      <Band>
        <Intro
          eyebrow="Product"
          title="The workspace around the page."
          body="SyncPad is a sidebar of pages and one document at a time. Search finds a page. The page itself holds the title, the icon, the cover, the writing, and the people."
        />
        <div className="mt-8">
          <PrimaryLink href="/login">Sign in</PrimaryLink>
        </div>
      </Band>

      <Band tone="cream" className="border-t border-black/[0.04]">
        <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <Intro
              eyebrow="Sidebar"
              title="Pinned, Shared, and Private."
              body="Pinned pages stay at the top, including the pin mark when a shared page is pinned. Shared holds pages you have given to someone and pages someone has given to you. Private holds the pages that are still only yours. Trash sits at the bottom."
            />
            <ul className="mt-6 space-y-3 text-[15px] leading-6 text-black/65">
              <li>A new page appears in the sidebar as soon as you create it.</li>
              <li>Rename it from the row. The name on the page follows.</li>
              <li>Favorite a page from its menu when you want a star beside the name.</li>
            </ul>
          </div>
          <SidebarScene />
        </div>
      </Band>

      <Band>
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <Scene label="Search">
            <PaletteScene />
          </Scene>
          <Intro
            eyebrow="Find a page"
            title="Search opens the pages you already have."
            body="The search menu lists pinned, shared, and private pages, and it can start a new page. It is the same list as the sidebar, reached from the keyboard or the search button."
          />
        </div>
      </Band>

      <Band tone="blue">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <Intro
            eyebrow="The top of a page"
            title="A cover, an icon, and a title."
            body="Add a cover color and an icon when the page should be recognizable in the sidebar. The title is the name everywhere else: the header, the sidebar, search, and the file you export."
          />
          <PageChromeScene />
        </div>
      </Band>

      <Band tone="peach">
        <Intro
          eyebrow="Trash and settings"
          title="Pages you own can be restored. The account can be closed."
          body="Move a page you own to trash. Open Trash from the sidebar to restore it or delete it for good. Settings shows the name, the email, and whether this session signed in with Google or GitHub. You can send a test email, log out, or delete the account."
        />
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Scene label="Trash">
            <div className="flex items-center justify-between gap-3 text-[14px]">
              <span className="flex items-center gap-2.5 font-medium">
                <Mark icon={Trash2} />
                Old outline
              </span>
              <span className="inline-flex items-center gap-1.5 text-black/45">
                <RotateCcw className="size-3.5" strokeWidth={1.75} aria-hidden />
                Restore
              </span>
            </div>
            <p className="mt-3 text-[13px] leading-5 text-black/55">
              Restoring puts the page back in the sidebar. Deleting it removes that page.
            </p>
          </Scene>
          <Scene label="Settings">
            <div className="mb-3">
              <Mark icon={Settings} />
            </div>
            <dl className="space-y-2 text-[14px]">
              <div className="flex justify-between gap-4">
                <dt className="text-black/45">Signed in with</dt>
                <dd>Google or GitHub</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="inline-flex items-center gap-1.5 text-black/45">
                  <Mail className="size-3.5" strokeWidth={1.75} aria-hidden />
                  Email
                </dt>
                <dd>Invites and comment mail</dd>
              </div>
            </dl>
          </Scene>
        </div>
      </Band>

      <Band tone="green">
        <Intro
          eyebrow="Export"
          title="Leave with the page, in the format you need."
          body="From the page menu, export what is on the page now. PDF downloads a file named after the page. HTML is one file you can open in a browser. Markdown keeps the headings, lists, tasks, tables, code, and images."
        />
        <div className="mt-8">
          <ExportScene />
        </div>
      </Band>
    </>
  );
}
