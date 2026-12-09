"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { AppSidebar } from "@/components/AppSidebar";
import { CommandPalette } from "@/components/CommandPalette";
import { pageTemplate } from "@/lib/templates";
import {
  mergeServerDocs,
  rememberAdded,
  rememberPatch,
  rememberRemoved,
} from "@/lib/workspace-memory";

export type SidebarDoc = {
  id: string;
  title: string;
  icon?: string | null;
  isFavorite?: boolean;
  isPinned?: boolean;
  shared?: boolean;
  owned?: boolean;
  updatedAt?: string;
};

const WorkspaceContext = createContext<{
  docs: SidebarDoc[];
  createDoc: (templateId?: string) => Promise<void>;
  rememberDoc: (doc: SidebarDoc) => void;
  forgetDoc: (id: string) => void;
  patchDoc: (id: string, partial: Partial<SidebarDoc>) => void;
} | null>(null);

export function useWorkspace() {
  return useContext(WorkspaceContext);
}

export function useCreateDoc() {
  const value = useContext(WorkspaceContext);
  if (!value) {
    throw new Error("useCreateDoc must be used inside WorkspaceShell");
  }
  return value.createDoc;
}

export function WorkspaceShell({
  documents,
  userName,
  userImage,
  children,
  railOnly = false,
}: {
  documents: SidebarDoc[];
  userName?: string | null;
  userImage?: string | null;
  children: ReactNode;
  railOnly?: boolean;
}) {
  const router = useRouter();
  const [docs, setDocs] = useState(() => mergeServerDocs(documents));
  const [commandOpen, setCommandOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const creatingRef = useRef(false);

  useEffect(() => {
    setDocs(mergeServerDocs(documents));
  }, [documents]);

  async function createDoc(templateId?: string) {
    if (creatingRef.current) return;
    const starter = typeof templateId === "string" ? pageTemplate(templateId) : null;
    if (typeof templateId === "string" && !starter) return;
    creatingRef.current = true;
    setCreating(true);
    const id = crypto.randomUUID();
    const optimistic: SidebarDoc = {
      id,
      title: starter?.title ?? "New page",
      icon: starter?.icon ?? null,
      isFavorite: false,
      isPinned: false,
      shared: false,
      owned: true,
    };
    rememberAdded(optimistic);
    setDocs((current) => [optimistic, ...current.filter((item) => item.id !== id)]);
    setCommandOpen(false);
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(starter ? { id, template: starter.id } : { id }),
      });
      if (!res.ok) {
        rememberRemoved(id);
        setDocs((current) => current.filter((item) => item.id !== id));
        return;
      }
      router.push(`/doc/${id}`);
    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  }

  function rememberDoc(doc: SidebarDoc) {
    rememberAdded(doc);
    setDocs((current) => [doc, ...current.filter((item) => item.id !== doc.id)]);
  }

  function forgetDoc(id: string) {
    rememberRemoved(id);
    setDocs((current) => current.filter((item) => item.id !== id));
  }

  function patchDoc(id: string, partial: Partial<SidebarDoc>) {
    rememberPatch(id, partial);
    setDocs((current) =>
      current.map((item) => (item.id === id ? { ...item, ...partial } : item)),
    );
  }

  useEffect(() => {
    let stopped = false;
    const pull = async () => {
      try {
        const response = await fetch("/api/documents", {
          cache: "no-store",
          credentials: "same-origin",
        });
        if (stopped) return;
        if (response.status === 401) {
          stopped = true;
          return;
        }
        if (!response.ok) return;
        const incoming = (await response.json()) as SidebarDoc[];
        if (!Array.isArray(incoming) || stopped) return;
        setDocs(mergeServerDocs(incoming));
      } catch {
        // The next pass tries again.
      }
    };
    const interval = window.setInterval(() => void pull(), 5000);
    const onFocus = () => {
      if (document.visibilityState === "hidden") return;
      void pull();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      stopped = true;
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <WorkspaceContext.Provider value={{ docs, createDoc, rememberDoc, forgetDoc, patchDoc }}>
      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        documents={docs}
      />
      <div className="fixed inset-0 flex overflow-hidden overscroll-none">
        <AppSidebar
          documents={docs}
          userName={userName}
          userImage={userImage}
          creating={creating}
          railOnly={railOnly}
          onSearch={() => setCommandOpen(true)}
        />
        <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white">
          {children}
        </div>
      </div>
    </WorkspaceContext.Provider>
  );
}