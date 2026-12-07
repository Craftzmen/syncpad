"""Build the SyncPad project presentation. Stdlib only: writes Office Open XML."""

import zipfile
from xml.sax.saxutils import escape

W, H = 13.333333, 7.5
FONT = "Calibri"
EMU = 914400


class _Align:
    LEFT = "l"
    CENTER = "ctr"
    RIGHT = "r"


class _Anchor:
    TOP = "t"
    MIDDLE = "ctr"
    BOTTOM = "b"


PP_ALIGN = _Align()
MSO_ANCHOR = _Anchor()


def inches(value):
    return int(round(value * EMU))

INK = "191919"
INK_2 = "3C3C39"
MUTED = "6F6E69"
SOFT = "8C8B86"
LINE = "E4E2DD"
PAPER = "F6F5F2"
WHITE = "FFFFFF"
CARD = "FFFFFF"
BLUE = "EEF3FB"
PEACH = "FBF4EF"
GREEN = "F3F7F2"
CREAM = "F7F6F3"
ACCENT = "2F6FED"
PEACH_BAR = "E7D0C0"
HAIR = "EFEDE9"


class Slide:
    def __init__(self):
        self.bg = "FFFFFF"
        self.shapes = []
        self.note = ""
        self._id = 2

    def _next_id(self):
        value = self._id
        self._id += 1
        return value


class Deck:
    def __init__(self):
        self.slides = self
        self.items = []

    def add_slide(self, _layout=None):
        slide = Slide()
        self.items.append(slide)
        return slide

    def save(self, path):
        write_pptx(path, self.items)


def add_text(slide, x, y, w, h, paragraphs, anchor=MSO_ANCHOR.TOP, align=PP_ALIGN.LEFT):
    slide.shapes.append(
        {
            "kind": "text",
            "id": slide._next_id(),
            "x": x,
            "y": y,
            "w": w,
            "h": h,
            "anchor": anchor,
            "align": align,
            "paragraphs": paragraphs,
        }
    )


def rect(slide, x, y, w, h, fill, line=None, radius=None, line_pt=1):
    slide.shapes.append(
        {
            "kind": "shape",
            "geom": "roundRect" if radius is not None else "rect",
            "id": slide._next_id(),
            "x": x,
            "y": y,
            "w": w,
            "h": h,
            "fill": fill,
            "line": line,
            "radius": radius,
            "line_pt": line_pt,
        }
    )


def oval(slide, x, y, w, h, fill, line=None):
    slide.shapes.append(
        {
            "kind": "shape",
            "geom": "ellipse",
            "id": slide._next_id(),
            "x": x,
            "y": y,
            "w": w,
            "h": h,
            "fill": fill,
            "line": line,
            "radius": None,
            "line_pt": 1.25,
        }
    )


def bg(slide, color):
    slide.bg = color


def footer(slide, number, total, dark=False):
    color = "A3A29C" if dark else SOFT
    add_text(
        slide,
        0.62,
        7.08,
        4,
        0.28,
        [{"text": "SyncPad", "size": 11, "color": color}],
    )
    add_text(
        slide,
        10.4,
        7.08,
        2.3,
        0.28,
        [{"text": f"{number:02d}  /  {total:02d}", "size": 11, "color": color, "align": PP_ALIGN.RIGHT}],
        align=PP_ALIGN.RIGHT,
    )


def eyebrow(slide, text, y=0.38):
    add_text(slide, 0.62, y, 8, 0.28, [{"text": text, "size": 13, "color": SOFT, "bold": True}])


def title(slide, text, y=0.68, h=0.7, size=32, w=12):
    add_text(
        slide,
        0.62,
        y,
        w,
        h,
        [{"text": text, "size": size, "color": INK, "bold": True, "spacing": 0.95}],
    )


def notes(slide, text):
    slide.note = text


def card_title_body(slide, x, y, w, h, heading, body, fill=WHITE, bar=None):
    rect(slide, x, y, w, h, fill, LINE, radius=0.12)
    if bar:
        rect(slide, x + 0.24, y + 0.2, 0.46, 0.07, bar, radius=0.5)
    add_text(
        slide,
        x + 0.24,
        y + 0.42,
        w - 0.48,
        0.42,
        [{"text": heading, "size": 18, "color": INK, "bold": True}],
    )
    add_text(
        slide,
        x + 0.24,
        y + 0.96,
        w - 0.48,
        h - 1.2,
        [{"text": body, "size": 15, "color": MUTED, "spacing": 1.12}],
    )


TOTAL = 13


def build():
    prs = Deck()
    blank = None

    cover(prs, blank)
    what(prs, blank)
    steps(prs, blank)
    workspace(prs, blank)
    blocks(prs, blank)
    together(prs, blank)
    access(prs, blank)
    keep(prs, blank)
    architecture(prs, blank)
    sync(prs, blank)
    data(prs, blank)
    stack(prs, blank)
    close(prs, blank)

    return prs


def cover(prs, blank):
    slide = prs.slides.add_slide(blank)
    bg(slide, INK)
    add_text(
        slide,
        0.72,
        1.42,
        6.6,
        0.32,
        [{"text": "Collaborative documents", "size": 15, "color": "A7A6A1"}],
    )
    add_text(
        slide,
        0.72,
        1.86,
        6.8,
        2.5,
        [
            {
                "text": "A calm editor\nfor pages you write\ntogether.",
                "size": 40,
                "color": WHITE,
                "bold": True,
                "spacing": 0.96,
            }
        ],
    )
    add_text(
        slide,
        0.72,
        4.55,
        6.3,
        1.15,
        [
            {
                "text": "SyncPad is a real-time workspace for notes, specs, and shared documents. Live cursors, comments, and access stay on the page.",
                "size": 16,
                "color": "C8C7C2",
                "spacing": 1.12,
            }
        ],
    )
    add_text(
        slide,
        0.72,
        6.55,
        6,
        0.3,
        [{"text": "Project presentation", "size": 13, "color": "8E8D88"}],
    )

    rect(slide, 8.05, 0.85, 4.55, 5.75, WHITE, radius=0.08)
    rect(slide, 8.22, 1.02, 4.21, 1.42, PEACH_BAR, radius=0.06)
    oval(slide, 8.42, 2.12, 0.48, 0.48, "F4E1D4", "FFFFFF")
    add_text(
        slide,
        8.42,
        2.2,
        0.48,
        0.36,
        [{"text": "S", "size": 13, "color": "6B3D24", "bold": True, "align": PP_ALIGN.CENTER}],
        align=PP_ALIGN.CENTER,
    )
    add_text(
        slide,
        8.42,
        2.72,
        3.8,
        0.4,
        [{"text": "Launch note", "size": 20, "color": INK, "bold": True}],
    )
    add_text(
        slide,
        8.42,
        3.18,
        3.85,
        0.7,
        [
            {
                "text": "Ship the editor first. Sharing and presence stay on the page.",
                "size": 13,
                "color": "5E5D58",
                "spacing": 1.05,
            }
        ],
    )
    rect(slide, 8.42, 4.02, 3.85, 0.72, "F7F6F3", radius=0.1)
    add_text(
        slide,
        8.58,
        4.12,
        3.55,
        0.54,
        [
            {
                "text": "The decision, in one sentence. The page is the place the work happens.",
                "size": 12,
                "color": "4A4946",
                "spacing": 1.02,
            }
        ],
    )
    oval(slide, 8.42, 5.05, 0.36, 0.36, "F3D7C3")
    oval(slide, 8.68, 5.05, 0.36, 0.36, "D7E4F7", "FFFFFF")
    add_text(
        slide,
        8.42,
        5.09,
        0.36,
        0.28,
        [{"text": "A", "size": 11, "color": "6B3D24", "bold": True, "align": PP_ALIGN.CENTER}],
        align=PP_ALIGN.CENTER,
    )
    add_text(
        slide,
        8.68,
        5.09,
        0.36,
        0.28,
        [{"text": "M", "size": 11, "color": "23406B", "bold": True, "align": PP_ALIGN.CENTER}],
        align=PP_ALIGN.CENTER,
    )
    add_text(
        slide,
        9.16,
        5.1,
        2.9,
        0.28,
        [{"text": "Amina and Malik are here", "size": 12, "color": MUTED}],
    )
    rect(slide, 8.42, 5.62, 2.15, 0.28, "2F6B4F", radius=0.5)
    add_text(
        slide,
        8.42,
        5.64,
        2.15,
        0.24,
        [{"text": "Amina", "size": 11, "color": WHITE, "bold": True, "align": PP_ALIGN.CENTER}],
        align=PP_ALIGN.CENTER,
    )
    notes(
        slide,
        "Open with the product, not the stack. SyncPad is a collaborative editor: one page, several people, the writing stays in sync.",
    )


def what(prs, blank):
    slide = prs.slides.add_slide(blank)
    bg(slide, PAPER)
    eyebrow(slide, "What it is")
    title(slide, "The page is where the work happens.")
    add_text(
        slide,
        0.62,
        1.46,
        10.5,
        0.5,
        [
            {
                "text": "A Notion-like editor, built so more than one person can be in the document at once.",
                "size": 16,
                "color": MUTED,
            }
        ],
    )
    cards = [
        (
            "Live editing",
            "Open the same page in two browsers and the writing updates as it changes. A title typed in the header shows up in the sidebar.",
            ACCENT,
        ),
        (
            "Presence",
            "Avatars sit in the header. A name pill in that person’s color marks the cursor, with a white ring so it stays readable on a cover.",
            "C47B4A",
        ),
        (
            "Something to keep",
            "Comments sit on a passage. Versions can be saved and restored. The page can leave as PDF, HTML, or Markdown.",
            "3E7A52",
        ),
    ]
    x = 0.62
    for heading, body, bar in cards:
        card_title_body(slide, x, 2.2, 3.9, 3.55, heading, body, WHITE, bar)
        x += 4.08
    footer(slide, 2, TOTAL)
    notes(slide, "Three promises: the writing syncs, you can see who is here, and the page can be saved, restored, or exported.")


def steps(prs, blank):
    slide = prs.slides.add_slide(blank)
    bg(slide, PAPER)
    eyebrow(slide, "A session")
    title(slide, "Four steps, then the page is live.")
    items = [
        ("01", "Sign in", "Continue with Google or GitHub. The same email can use either one, and the pages stay on that account."),
        ("02", "Open a page", "Create a page from the sidebar or from search. The title, icon, and cover save as you set them."),
        ("03", "Invite someone", "Share the page as edit or view. It appears in their Shared list while SyncPad is open."),
        ("04", "Take it with you", "Export the page as PDF, HTML, or Markdown. The file includes the title and the blocks."),
    ]
    for index, (num, heading, body) in enumerate(items):
        x = 0.62 + index * 3.15
        rect(slide, x, 2.2, 3.0, 4.15, WHITE, LINE, radius=0.12)
        add_text(slide, x + 0.24, 2.42, 2.5, 0.4, [{"text": num, "size": 14, "color": ACCENT, "bold": True}])
        add_text(slide, x + 0.24, 3.05, 2.52, 0.7, [{"text": heading, "size": 22, "color": INK, "bold": True}])
        add_text(
            slide,
            x + 0.24,
            3.9,
            2.52,
            2.05,
            [{"text": body, "size": 14, "color": MUTED, "spacing": 1.08}],
        )
    footer(slide, 3, TOTAL)
    notes(slide, "Walk a first session: sign in, create a page, invite a second person, then export. That is the demo path.")


def workspace(prs, blank):
    slide = prs.slides.add_slide(blank)
    bg(slide, PAPER)
    eyebrow(slide, "Workspace")
    title(slide, "Pinned, Shared, and Private.", w=7.2)
    add_text(
        slide,
        0.62,
        1.5,
        6.5,
        0.95,
        [
            {
                "text": "SyncPad is a sidebar of pages and one document at a time. Search opens the same list from the keyboard.",
                "size": 16,
                "color": MUTED,
                "spacing": 1.05,
            }
        ],
    )
    rows = [
        ("Pinned", "Stays at the top, including a shared page you have pinned."),
        ("Shared", "Pages you have given to someone, and pages given to you."),
        ("Private", "Pages that are still only yours."),
        ("Trash", "Restore a page you own, or delete it for good."),
    ]
    y = 2.65
    for label, body in rows:
        rect(slide, 0.62, y, 6.7, 0.88, WHITE, LINE, radius=0.1)
        add_text(slide, 0.84, y + 0.14, 1.7, 0.58, [{"text": label, "size": 15, "color": INK, "bold": True}], anchor=MSO_ANCHOR.MIDDLE)
        add_text(slide, 2.55, y + 0.16, 4.5, 0.58, [{"text": body, "size": 14, "color": MUTED}], anchor=MSO_ANCHOR.MIDDLE)
        y += 0.98

    rect(slide, 7.7, 1.5, 5.0, 5.05, WHITE, LINE, radius=0.1)
    add_text(slide, 7.96, 1.7, 4.4, 0.32, [{"text": "Search pages", "size": 13, "color": SOFT}])
    rect(slide, 7.96, 2.1, 4.48, 0.42, "F4F3F0", radius=0.08)
    add_text(slide, 8.12, 2.16, 4.1, 0.3, [{"text": "Find or create a page", "size": 13, "color": "9A9893"}])

    sections = [
        (2.72, "PINNED", [("Launch note", "–")]),
        (3.55, "SHARED", [("Product spec", "–"), ("Decision log", "–")]),
        (4.75, "PRIVATE", [("Weekly plan", "–")]),
    ]
    for sy, label, pages in sections:
        add_text(slide, 7.96, sy, 4, 0.24, [{"text": label, "size": 11, "color": SOFT, "bold": True}])
        py = sy + 0.28
        for name, icon in pages:
            add_text(slide, 7.96, py, 0.35, 0.28, [{"text": icon, "size": 12, "color": MUTED}])
            add_text(slide, 8.35, py, 3.6, 0.28, [{"text": name, "size": 14, "color": INK}])
            py += 0.32
    add_text(slide, 7.96, 6.05, 4, 0.28, [{"text": "Trash", "size": 13, "color": SOFT}])
    footer(slide, 4, TOTAL)
    notes(
        slide,
        "The sidebar is the map: pinned at the top, then shared, then private, trash at the bottom. Rename, favorite, icon, and cover all follow the page.",
    )


def blocks(prs, blank):
    slide = prs.slides.add_slide(blank)
    bg(slide, PAPER)
    eyebrow(slide, "Writing")
    title(slide, "Press  /  and build the page from blocks.")
    groups = [
        ("Suggested", "Text, to-do, large heading, bullets, and a callout.", CREAM),
        ("Basic", "Smaller headings, numbered lists, toggles, quotes, a divider, and code.", BLUE),
        ("Media", "Images and video, including YouTube. Resize from the corner. Links as bookmark cards.", PEACH),
        ("Advanced", "Tables, inline and block LaTeX, Mermaid diagrams, and a table of contents.", GREEN),
    ]
    for index, (heading, body, fill) in enumerate(groups):
        x = 0.62 + (index % 4) * 3.15
        rect(slide, x, 2.15, 3.0, 2.55, fill, radius=0.12)
        add_text(slide, x + 0.2, 2.32, 2.6, 0.4, [{"text": heading, "size": 18, "color": INK, "bold": True}])
        add_text(slide, x + 0.2, 2.82, 2.6, 1.6, [{"text": body, "size": 14, "color": INK_2, "spacing": 1.05}])

    rect(slide, 0.62, 4.95, 12.08, 1.8, WHITE, LINE, radius=0.1)
    add_text(
        slide,
        0.88,
        5.15,
        11.5,
        0.35,
        [{"text": "Also on the page", "size": 14, "color": SOFT, "bold": True}],
    )
    extras = [
        ("Format menu", "Bold, italic, strike, and the rest, on the selection."),
        ("Boards", "A kanban block: sprint, publishing, and bug boards."),
        ("Templates", "Meeting notes, briefs, checklists, and reading lists."),
        ("Page chrome", "Cover color, icon, and a title used everywhere."),
    ]
    for index, (heading, body) in enumerate(extras):
        x = 0.88 + index * 3.0
        add_text(slide, x, 5.58, 2.8, 0.32, [{"text": heading, "size": 14, "color": INK, "bold": True}])
        add_text(slide, x, 5.92, 2.8, 0.6, [{"text": body, "size": 13, "color": MUTED, "spacing": 1.02}])
    footer(slide, 5, TOTAL)
    notes(slide, "The slash menu is grouped the same way in the product: Suggested, Basic blocks, Media, and Advanced. Boards and templates sit alongside those blocks.")


def together(prs, blank):
    slide = prs.slides.add_slide(blank)
    bg(slide, PAPER)
    eyebrow(slide, "Together")
    title(slide, "See who is writing, and what they marked.")

    rect(slide, 0.62, 2.05, 7.35, 4.55, WHITE, LINE, radius=0.1)
    add_text(slide, 0.9, 2.25, 4, 0.28, [{"text": "On this page", "size": 12, "color": SOFT, "bold": True}])
    oval(slide, 0.9, 2.7, 0.42, 0.42, "F3D7C3")
    oval(slide, 1.18, 2.7, 0.42, 0.42, "D7E4F7", WHITE)
    add_text(slide, 0.9, 2.76, 0.42, 0.32, [{"text": "A", "size": 13, "color": "6B3D24", "bold": True, "align": PP_ALIGN.CENTER}], align=PP_ALIGN.CENTER)
    add_text(slide, 1.18, 2.76, 0.42, 0.32, [{"text": "M", "size": 13, "color": "23406B", "bold": True, "align": PP_ALIGN.CENTER}], align=PP_ALIGN.CENTER)
    add_text(slide, 1.74, 2.78, 4.5, 0.3, [{"text": "Amina and Malik are in the document.", "size": 14, "color": MUTED}])

    add_text(
        slide,
        0.9,
        3.4,
        6.7,
        0.7,
        [{"text": "Ship the editor first. Sharing and presence stay on the page, so the writing stays the interface.", "size": 16, "color": INK, "spacing": 1.05}],
    )
    rect(slide, 0.9, 4.35, 6.7, 1.85, "FBF6F1", radius=0.08)
    add_text(slide, 1.1, 4.55, 6.3, 0.28, [{"text": "Amina  ·  on this sentence", "size": 12, "color": "8A5A3A", "bold": True}])
    add_text(
        slide,
        1.1,
        4.92,
        6.3,
        0.95,
        [{"text": "Can we say this in one line? The comment stays beside the passage, and a new one can email the people on the page.", "size": 14, "color": INK_2, "spacing": 1.05}],
    )

    points = [
        ("Cursors", "Each person gets a color from their id. The caret carries their name."),
        ("Comments", "Hover the mark to peek, or open the list. Viewers can comment while signed in."),
        ("Mail", "A new comment can email the owner and the other people on the page."),
    ]
    y = 2.05
    for heading, body in points:
        rect(slide, 8.18, y, 4.52, 1.4, WHITE, LINE, radius=0.1)
        add_text(slide, 8.4, y + 0.16, 4.1, 0.32, [{"text": heading, "size": 16, "color": INK, "bold": True}])
        add_text(slide, 8.4, y + 0.52, 4.1, 0.72, [{"text": body, "size": 13, "color": MUTED, "spacing": 1.02}])
        y += 1.52
    footer(slide, 6, TOTAL)
    notes(slide, "Presence is the header avatars plus a named caret. Comments are anchored to a passage and can notify people by email.")


def access(prs, blank):
    slide = prs.slides.add_slide(blank)
    bg(slide, PAPER)
    eyebrow(slide, "Access")
    title(slide, "Invite someone to edit, or to view.")
    roles = [
        ("Owner", "The person who created the page. They edit, manage access, move it to trash, and restore it."),
        ("Edit", "Can change the writing. Those changes are stored. The page shows up under Shared."),
        ("View", "Can read, comment while signed in, and export. The live connection is read-only."),
    ]
    for index, (heading, body) in enumerate(roles):
        x = 0.62 + index * 4.15
        rect(slide, x, 1.95, 3.98, 2.35, WHITE, LINE, radius=0.1)
        add_text(slide, x + 0.24, 2.12, 3.5, 0.38, [{"text": heading, "size": 20, "color": INK, "bold": True}])
        add_text(slide, x + 0.24, 2.6, 3.5, 1.4, [{"text": body, "size": 14, "color": MUTED, "spacing": 1.05}])

    details = [
        ("Email invite", "Adds that address as edit or view. If they already have an account, the page appears in Shared without a reload."),
        ("Share link", "A token with a role and an optional expiry. Opening it grants that role on this document."),
        ("Enforced on the socket", "The app issues a JWT. Hocuspocus checks that the document id matches, and sets view connections to read-only."),
    ]
    for index, (heading, body) in enumerate(details):
        x = 0.62 + index * 4.15
        add_text(slide, x, 4.55, 3.9, 0.34, [{"text": heading, "size": 15, "color": INK, "bold": True}])
        add_text(slide, x, 4.95, 3.9, 1.45, [{"text": body, "size": 14, "color": MUTED, "spacing": 1.05}])
    footer(slide, 7, TOTAL)
    notes(slide, "Access is not only a UI flag. Viewers get a read-only WebSocket, and the server refuses to store updates from a view connection.")


def keep(prs, blank):
    slide = prs.slides.add_slide(blank)
    bg(slide, PAPER)
    eyebrow(slide, "Keep the work")
    title(slide, "Save a version, or take a copy with you.")
    items = [
        ("Version history", "Save the page as it stands. Restore replaces the current writing with that copy.", CREAM),
        ("Trash", "Owners can move a page out of the sidebar and bring it back, or delete it.", PEACH),
        ("Export", "PDF, HTML, or Markdown from the page menu. The file uses the page title.", GREEN),
        ("On this browser", "A local cache keeps the latest state so leaving the page and coming back holds what you just wrote.", BLUE),
    ]
    for index, (heading, body, fill) in enumerate(items):
        x = 0.62 + (index % 2) * 6.35
        y = 1.95 + (index // 2) * 1.7
        rect(slide, x, y, 6.15, 1.55, fill, radius=0.1)
        add_text(slide, x + 0.28, y + 0.22, 5.6, 0.36, [{"text": heading, "size": 18, "color": INK, "bold": True}])
        add_text(slide, x + 0.28, y + 0.66, 5.6, 0.7, [{"text": body, "size": 14, "color": INK_2, "spacing": 1.02}])

    add_text(
        slide,
        0.62,
        5.5,
        12.1,
        1.25,
        [
            {"text": "Templates start a page that is already a document.", "size": 15, "color": INK, "bold": True, "after": 6},
            {
                "text": "Meeting notes, project brief, weekly plan, reading list, decision log, launch checklist, and three boards: sprint, publishing, and bugs.",
                "size": 15,
                "color": MUTED,
                "spacing": 1.05,
            },
        ],
    )
    footer(slide, 8, TOTAL)
    notes(slide, "Versions are Yjs snapshots. Restore swaps the live fragment for the saved one. Export is PDF, HTML, or Markdown. IndexedDB is a local cache of the latest state, not a full offline editor.")


def architecture(prs, blank):
    slide = prs.slides.add_slide(blank)
    bg(slide, PAPER)
    eyebrow(slide, "Architecture")
    title(slide, "Two processes, one database.", size=30)

    boxes = [
        (0.62, 1.95, "Browser", "Next.js pages.\nTiptap editor, Yjs document,\nslash menu, sidebar."),
        (4.55, 1.95, "Next.js server", "Auth.js sessions.\nDocument APIs in Drizzle.\nIssues the collab JWT."),
        (0.62, 4.35, "Hocuspocus", "Node WebSocket server.\nAuthenticate, load, and store.\nPort 1234."),
        (4.55, 4.35, "Neon Postgres", "Pages, members, invites.\nYjs state and snapshots.\nComments."),
    ]
    for x, y, heading, body in boxes:
        rect(slide, x, y, 3.55, 1.85, WHITE, LINE, radius=0.1)
        add_text(slide, x + 0.22, y + 0.16, 3.1, 0.34, [{"text": heading, "size": 16, "color": INK, "bold": True}])
        add_text(slide, x + 0.22, y + 0.56, 3.1, 1.1, [{"text": body, "size": 13, "color": MUTED, "spacing": 1.02}])

    add_text(
        slide,
        0.62,
        3.88,
        3.55,
        0.32,
        [{"text": "WebSocket", "size": 12, "color": SOFT, "align": PP_ALIGN.CENTER}],
        align=PP_ALIGN.CENTER,
    )
    add_text(
        slide,
        4.55,
        3.88,
        3.55,
        0.32,
        [{"text": "SQL, both ways", "size": 12, "color": SOFT, "align": PP_ALIGN.CENTER}],
        align=PP_ALIGN.CENTER,
    )

    rect(slide, 8.4, 1.95, 4.3, 4.25, INK, radius=0.1)
    add_text(slide, 8.64, 2.15, 3.85, 0.34, [{"text": "How they split", "size": 16, "color": WHITE, "bold": True}])
    rules = [
        "The web app does not own the live document. Yjs does.",
        "Vercel hosts the Next.js app. The socket server needs a long-lived process.",
        "Both sides use the same HOCUSPOCUS_SECRET.",
        "View connections are marked read-only, and their updates are not stored.",
    ]
    y = 2.65
    for rule in rules:
        add_text(slide, 8.64, y, 3.85, 0.8, [{"text": rule, "size": 13, "color": "E4E2DC", "spacing": 1.02}])
        y += 0.82
    footer(slide, 9, TOTAL)
    notes(slide, "Frontend on Vercel, Hocuspocus on a host that can hold WebSockets, Postgres on Neon. The shared secret signs the collab token.")


def sync(prs, blank):
    slide = prs.slides.add_slide(blank)
    bg(slide, PAPER)
    eyebrow(slide, "Sync")
    title(slide, "One keystroke, merged with Yjs.")
    add_text(
        slide,
        0.62,
        1.42,
        11.5,
        0.4,
        [{"text": "Conflict-free replicated data. The project does not hand-roll operational transform.", "size": 15, "color": MUTED}],
    )
    steps_list = [
        ("1", "The editor writes", "Tiptap edits a ProseMirror document bound to a Y.Doc. StarterKit’s own undo is off, so collaboration owns history."),
        ("2", "The provider sends", "HocuspocusProvider ships the update over a WebSocket. The address is NEXT_PUBLIC_HOCUSPOCUS_URL."),
        ("3", "The server checks", "onAuthenticate verifies the JWT, matches the document id, and rejects a missing page. A view role is read-only."),
        ("4", "The state is stored", "onLoadDocument applies the saved update. onStoreDocument waits 400ms, at most 2 seconds, then writes the binary state."),
        ("5", "Everyone else merges", "Other clients apply the same update. Two people can type in the same paragraph without a lock."),
    ]
    for index, (num, heading, body) in enumerate(steps_list):
        y = 1.95 + index * 0.95
        oval(slide, 0.62, y + 0.08, 0.42, 0.42, INK)
        add_text(
            slide,
            0.62,
            y + 0.14,
            0.42,
            0.32,
            [{"text": num, "size": 13, "color": WHITE, "bold": True, "align": PP_ALIGN.CENTER}],
            align=PP_ALIGN.CENTER,
        )
        add_text(slide, 1.22, y + 0.02, 3.2, 0.36, [{"text": heading, "size": 16, "color": INK, "bold": True}])
        add_text(slide, 4.4, y + 0.02, 8.2, 0.8, [{"text": body, "size": 14, "color": MUTED, "spacing": 1.02}])
    footer(slide, 10, TOTAL)
    notes(slide, "Mention the debounce so it is clear the database is not written on every key. Yjs merges concurrent edits; there is no document lock.")


def data(prs, blank):
    slide = prs.slides.add_slide(blank)
    bg(slide, PAPER)
    eyebrow(slide, "Data")
    title(slide, "The page, and everything around it.", size=30)
    rows = [
        ("users, accounts, sessions", "Auth.js identity. Google or GitHub. The same email is one account."),
        ("documents", "Title, icon, cover, pin, favorite, and the time it was moved to trash."),
        ("document_members", "A user on a page, with role edit or view."),
        ("document_invites", "An email that has been invited, before or aside from membership."),
        ("share_links", "A token, a role, and an optional expiry."),
        ("yjs_document_state", "The live page, stored as one Yjs update."),
        ("document_snapshots", "A named copy of that state, with who saved it."),
        ("comments", "The note, an optional anchor in the page, and when it was resolved."),
    ]
    for index, (name, body) in enumerate(rows):
        col = index % 2
        row = index // 2
        x = 0.62 + col * 6.35
        y = 1.9 + row * 1.2
        rect(slide, x, y, 6.15, 1.08, WHITE, LINE, radius=0.08)
        add_text(slide, x + 0.22, y + 0.12, 5.7, 0.3, [{"text": name, "size": 14, "color": INK, "bold": True}])
        add_text(slide, x + 0.22, y + 0.46, 5.7, 0.48, [{"text": body, "size": 13, "color": MUTED}])
    footer(slide, 11, TOTAL)
    notes(slide, "Drizzle models these tables. The document body is not HTML in a column. It is the Yjs binary state, so the editor and the sync server share one representation.")


def stack(prs, blank):
    slide = prs.slides.add_slide(blank)
    bg(slide, PAPER)
    eyebrow(slide, "Stack")
    title(slide, "Typed, and split where the runtime splits.", size=30)
    tiles = [
        ("Frontend", "Next.js 16 App Router, React 19, TypeScript, Tailwind 4, shadcn/ui."),
        ("Editor", "Tiptap 3 on ProseMirror. Collaboration caret, slash menu, KaTeX, Mermaid, pdfmake."),
        ("Sync", "Yjs on the client. @hocuspocus/provider in the browser, @hocuspocus/server in Node."),
        ("Data", "Neon Postgres, Drizzle, and a local IndexedDB cache of the latest note."),
        ("Auth", "Auth.js with GitHub and Google. jose signs the short-lived collab token."),
        ("Deploy", "Web on Vercel. The socket server is a Node 22 image on port 1234. Use wss:// in production."),
    ]
    for index, (heading, body) in enumerate(tiles):
        col = index % 3
        row = index // 3
        x = 0.62 + col * 4.15
        y = 1.9 + row * 2.15
        rect(slide, x, y, 3.98, 1.98, WHITE, LINE, radius=0.1)
        add_text(slide, x + 0.22, y + 0.2, 3.5, 0.36, [{"text": heading, "size": 16, "color": INK, "bold": True}])
        add_text(slide, x + 0.22, y + 0.66, 3.5, 1.1, [{"text": body, "size": 14, "color": MUTED, "spacing": 1.05}])
    footer(slide, 12, TOTAL)
    notes(slide, "web/ and server/ are siblings, each with its own package.json. The server is not deployed as a Next.js route because it needs a persistent WebSocket.")


def close(prs, blank):
    slide = prs.slides.add_slide(blank)
    bg(slide, INK)
    add_text(
        slide,
        0.72,
        0.85,
        8,
        0.3,
        [{"text": "Run it", "size": 14, "color": "A7A6A1", "bold": True}],
    )
    add_text(
        slide,
        0.72,
        1.25,
        7.2,
        1.5,
        [{"text": "The writing is the interface.", "size": 36, "color": WHITE, "bold": True}],
    )
    add_text(
        slide,
        0.72,
        2.85,
        6.6,
        0.8,
        [{"text": "Open the same page in two browsers. That is the product.", "size": 18, "color": "C8C7C2"}],
    )

    commands = [
        ("1", "Copy web/.env.example and server/.env.example."),
        ("2", "From web/, push the schema with npm run db:push."),
        ("3", "From the repo root, npm run dev:server and npm run dev:web."),
    ]
    y = 3.9
    for num, line in commands:
        oval(slide, 0.72, y, 0.36, 0.36, "2A2A2A")
        add_text(slide, 0.72, y + 0.04, 0.36, 0.28, [{"text": num, "size": 12, "color": WHITE, "bold": True, "align": PP_ALIGN.CENTER}], align=PP_ALIGN.CENTER)
        add_text(slide, 1.24, y + 0.02, 6.4, 0.34, [{"text": line, "size": 16, "color": "E7E6E1"}])
        y += 0.55

    rect(slide, 8.35, 1.25, 4.25, 4.7, "242424", radius=0.08)
    add_text(slide, 8.6, 1.5, 3.8, 0.3, [{"text": "In the repo", "size": 13, "color": "A7A6A1", "bold": True}])
    repo = [
        ("web/", "The Next.js app. Editor, auth, API, and Drizzle schema."),
        ("server/", "Hocuspocus. A sibling of web, not inside it."),
        ("Auth", "GitHub is required to sign in. Google sits beside it."),
        ("Socket", "ws://localhost:1234 locally. wss:// once it is deployed."),
    ]
    yy = 2.05
    for heading, body in repo:
        add_text(slide, 8.6, yy, 3.75, 0.26, [{"text": heading, "size": 14, "color": WHITE, "bold": True}])
        add_text(slide, 8.6, yy + 0.28, 3.75, 0.55, [{"text": body, "size": 13, "color": "C8C7C2", "spacing": 1.02}])
        yy += 0.9
    add_text(slide, 0.72, 6.85, 6, 0.28, [{"text": "SyncPad", "size": 13, "color": "8E8D88"}])
    notes(slide, "End on the demo: two browsers, one page. Mention that env files come from the examples, and the database push has to happen before the servers start.")


A_NS = "http://schemas.openxmlformats.org/drawingml/2006/main"
P_NS = "http://schemas.openxmlformats.org/presentationml/2006/main"
R_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships"
OFFICE_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"


def xml_decl(body):
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + body


def run_xml(run):
    size = int(round(run.get("size", 16) * 100))
    bold = "1" if run.get("bold") else "0"
    italic = "1" if run.get("italic") else "0"
    color = run.get("color", INK)
    lines = run.get("text", "").split("\n")
    chunks = []
    props = (
        f'<a:rPr lang="en-US" sz="{size}" b="{bold}" i="{italic}" dirty="0">'
        f'<a:solidFill><a:srgbClr val="{color}"/></a:solidFill>'
        f'<a:latin typeface="{FONT}"/><a:ea typeface="{FONT}"/><a:cs typeface="{FONT}"/>'
        f"</a:rPr>"
    )
    for index, line in enumerate(lines):
        if index:
            chunks.append(f"<a:br>{props}</a:br>")
        chunks.append(f'<a:r>{props}<a:t xml:space="preserve">{escape(line)}</a:t></a:r>')
    return "".join(chunks)


def paragraph_xml(spec, default_align):
    align = spec.get("align", default_align)
    spacing = spec.get("spacing")
    before = spec.get("before") or 0
    after = spec.get("after") if spec.get("after") is not None else 0
    line = ""
    if spacing:
        line = f'<a:lnSpc><a:spcPct val="{int(round(spacing * 100000))}"/></a:lnSpc>'
    runs = spec.get("runs") or [spec]
    return (
        f'<a:p><a:pPr algn="{align}">'
        f"{line}"
        f'<a:spcBef><a:spcPts val="{int(round(before * 100))}"/></a:spcBef>'
        f'<a:spcAft><a:spcPts val="{int(round(after * 100))}"/></a:spcAft>'
        f"</a:pPr>{''.join(run_xml(item) for item in runs)}</a:p>"
    )


def xfrm(shape):
    return (
        "<a:xfrm>"
        f'<a:off x="{inches(shape["x"])}" y="{inches(shape["y"])}"/>'
        f'<a:ext cx="{inches(shape["w"])}" cy="{inches(shape["h"])}"/>'
        "</a:xfrm>"
    )


def geom_xml(shape):
    if shape["geom"] == "roundRect" and shape.get("radius") is not None:
        adj = int(round(shape["radius"] * 100000))
        return (
            '<a:prstGeom prst="roundRect"><a:avLst>'
            f'<a:gd name="adj" fmla="val {adj}"/>'
            "</a:avLst></a:prstGeom>"
        )
    return f'<a:prstGeom prst="{shape["geom"]}"><a:avLst/></a:prstGeom>'


def line_xml(shape):
    if shape.get("line"):
        width = int(round(shape.get("line_pt", 1) * 12700))
        return (
            f'<a:ln w="{width}"><a:solidFill><a:srgbClr val="{shape["line"]}"/>'
            "</a:solidFill></a:ln>"
        )
    return "<a:ln><a:noFill/></a:ln>"


def shape_xml(shape):
    return (
        "<p:sp>"
        "<p:nvSpPr>"
        f'<p:cNvPr id="{shape["id"]}" name="Shape {shape["id"]}"/>'
        '<p:cNvSpPr/><p:nvPr/>'
        "</p:nvSpPr><p:spPr>"
        f"{xfrm(shape)}{geom_xml(shape)}"
        f'<a:solidFill><a:srgbClr val="{shape["fill"]}"/></a:solidFill>'
        f"{line_xml(shape)}"
        "</p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p/></p:txBody></p:sp>"
    )


def text_xml(shape):
    paragraphs = "".join(
        paragraph_xml(spec, shape["align"]) for spec in shape["paragraphs"]
    )
    return (
        "<p:sp>"
        "<p:nvSpPr>"
        f'<p:cNvPr id="{shape["id"]}" name="Text {shape["id"]}"/>'
        '<p:cNvSpPr txBox="1"/><p:nvPr/>'
        "</p:nvSpPr><p:spPr>"
        f"{xfrm(shape)}"
        '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'
        "<a:noFill/><a:ln><a:noFill/></a:ln>"
        "</p:spPr><p:txBody>"
        f'<a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="{shape["anchor"]}" anchorCtr="0">'
        "<a:noAutofit/></a:bodyPr><a:lstStyle/>"
        f"{paragraphs}</p:txBody></p:sp>"
    )


def slide_xml(slide):
    shapes = "".join(
        text_xml(shape) if shape["kind"] == "text" else shape_xml(shape)
        for shape in slide.shapes
    )
    return xml_decl(
        f'<p:sld xmlns:a="{A_NS}" xmlns:r="{R_NS}" xmlns:p="{P_NS}">'
        "<p:cSld>"
        "<p:bg><p:bgPr>"
        f'<a:solidFill><a:srgbClr val="{slide.bg}"/></a:solidFill><a:effectLst/>'
        "</p:bgPr></p:bg><p:spTree>"
        '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>'
        "<p:grpSpPr><a:xfrm><a:off x=\"0\" y=\"0\"/><a:ext cx=\"0\" cy=\"0\"/>"
        '<a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'
        f"{shapes}</p:spTree></p:cSld>"
        "<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>"
    )


def content_types(count):
    overrides = [
        (
            "/ppt/presentation.xml",
            "application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml",
        ),
        (
            "/ppt/slideMasters/slideMaster1.xml",
            "application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml",
        ),
        (
            "/ppt/slideLayouts/slideLayout1.xml",
            "application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml",
        ),
        (
            "/ppt/theme/theme1.xml",
            "application/vnd.openxmlformats-officedocument.theme+xml",
        ),
        (
            "/ppt/presProps.xml",
            "application/vnd.openxmlformats-officedocument.presentationml.presProps+xml",
        ),
        (
            "/ppt/viewProps.xml",
            "application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml",
        ),
        (
            "/ppt/tableStyles.xml",
            "application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml",
        ),
        (
            "/docProps/core.xml",
            "application/vnd.openxmlformats-package.core-properties+xml",
        ),
        (
            "/docProps/app.xml",
            "application/vnd.openxmlformats-officedocument.extended-properties+xml",
        ),
    ]
    for index in range(1, count + 1):
        overrides.append(
            (
                f"/ppt/slides/slide{index}.xml",
                "application/vnd.openxmlformats-officedocument.presentationml.slide+xml",
            )
        )
        overrides.append(
            (
                f"/ppt/notesSlides/notesSlide{index}.xml",
                "application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml",
            )
        )
    overrides.append(
        (
            "/ppt/notesMasters/notesMaster1.xml",
            "application/vnd.openxmlformats-officedocument.presentationml.notesMaster+xml",
        )
    )
    body = "".join(
        f'<Override PartName="{part}" ContentType="{kind}"/>' for part, kind in overrides
    )
    return xml_decl(
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        f"{body}</Types>"
    )


def relationships(pairs):
    body = "".join(
        f'<Relationship Id="{rid}" Type="{kind}" Target="{target}"/>'
        for rid, kind, target in pairs
    )
    return xml_decl(f'<Relationships xmlns="{REL_NS}">{body}</Relationships>')


def presentation_xml(count):
    sld_ids = "".join(
        f'<p:sldId id="{255 + index}" r:id="rId{index + 1}"/>'
        for index in range(1, count + 1)
    )
    levels = []
    for level in range(1, 10):
        levels.append(
            f'<a:lvl{level}pPr marL="0" algn="l" defTabSz="914400">'
            '<a:defRPr sz="1800"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill>'
            f'<a:latin typeface="{FONT}"/></a:defRPr></a:lvl{level}pPr>'
        )
    return xml_decl(
        f'<p:presentation xmlns:a="{A_NS}" xmlns:r="{R_NS}" xmlns:p="{P_NS}" saveSubsetFonts="1">'
        '<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>'
        f'<p:notesMasterIdLst><p:notesMasterId r:id="rId{count + 2}"/></p:notesMasterIdLst>'
        f"<p:sldIdLst>{sld_ids}</p:sldIdLst>"
        f'<p:sldSz cx="{inches(W)}" cy="{inches(H)}" type="widescreen"/>'
        '<p:notesSz cx="6858000" cy="9144000"/>'
        f"<p:defaultTextStyle>{''.join(levels)}</p:defaultTextStyle>"
        "</p:presentation>"
    )


def presentation_rels(count):
    pairs = [
        ("rId1", f"{OFFICE_REL}/slideMaster", "slideMasters/slideMaster1.xml"),
    ]
    for index in range(1, count + 1):
        pairs.append((f"rId{index + 1}", f"{OFFICE_REL}/slide", f"slides/slide{index}.xml"))
    notes_rid = count + 2
    pairs.append((f"rId{notes_rid}", f"{OFFICE_REL}/notesMaster", "notesMasters/notesMaster1.xml"))
    pairs.append((f"rId{notes_rid + 1}", f"{OFFICE_REL}/presProps", "presProps.xml"))
    pairs.append((f"rId{notes_rid + 2}", f"{OFFICE_REL}/viewProps", "viewProps.xml"))
    pairs.append((f"rId{notes_rid + 3}", f"{OFFICE_REL}/tableStyles", "tableStyles.xml"))
    return relationships(pairs)


def slide_rels(index):
    return relationships(
        [
            ("rId1", f"{OFFICE_REL}/slideLayout", "../slideLayouts/slideLayout1.xml"),
            ("rId2", f"{OFFICE_REL}/notesSlide", f"../notesSlides/notesSlide{index}.xml"),
        ]
    )


def notes_slide_xml(text):
    safe = escape(text or "")
    return xml_decl(
        f'<p:notes xmlns:a="{A_NS}" xmlns:r="{R_NS}" xmlns:p="{P_NS}">'
        "<p:cSld><p:spTree>"
        '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>'
        "<p:grpSpPr><a:xfrm><a:off x=\"0\" y=\"0\"/><a:ext cx=\"0\" cy=\"0\"/>"
        '<a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'
        "<p:sp><p:nvSpPr><p:cNvPr id=\"2\" name=\"Notes\"/>"
        '<p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>'
        '<p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr>'
        "<p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/>"
        f'<a:p><a:r><a:rPr lang="en-US" sz="1400"><a:latin typeface="{FONT}"/></a:rPr>'
        f'<a:t xml:space="preserve">{safe}</a:t></a:r></a:p>'
        "</p:txBody></p:sp></p:spTree></p:cSld>"
        "<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>"
    )


def notes_slide_rels(index):
    return relationships(
        [
            ("rId1", f"{OFFICE_REL}/notesMaster", "../notesMasters/notesMaster1.xml"),
            ("rId2", f"{OFFICE_REL}/slide", f"../slides/slide{index}.xml"),
        ]
    )


THEME = f'''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="{A_NS}" name="SyncPad">
  <a:themeElements>
    <a:clrScheme name="SyncPad">
      <a:dk1><a:srgbClr val="191919"/></a:dk1>
      <a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="3C3C39"/></a:dk2>
      <a:lt2><a:srgbClr val="F6F5F2"/></a:lt2>
      <a:accent1><a:srgbClr val="2F6FED"/></a:accent1>
      <a:accent2><a:srgbClr val="3E7A52"/></a:accent2>
      <a:accent3><a:srgbClr val="C47B4A"/></a:accent3>
      <a:accent4><a:srgbClr val="23406B"/></a:accent4>
      <a:accent5><a:srgbClr val="6B3D24"/></a:accent5>
      <a:accent6><a:srgbClr val="8C8B86"/></a:accent6>
      <a:hlink><a:srgbClr val="2F6FED"/></a:hlink>
      <a:folHlink><a:srgbClr val="6B3D24"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="SyncPad">
      <a:majorFont><a:latin typeface="{FONT}"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>
      <a:minorFont><a:latin typeface="{FONT}"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="SyncPad">
      <a:fillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
      </a:fillStyleLst>
      <a:lnStyleLst>
        <a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
        <a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
        <a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
      </a:lnStyleLst>
      <a:effectStyleLst>
        <a:effectStyle><a:effectLst/></a:effectStyle>
        <a:effectStyle><a:effectLst/></a:effectStyle>
        <a:effectStyle><a:effectLst/></a:effectStyle>
      </a:effectStyleLst>
      <a:bgFillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
      </a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
  <a:objectDefaults/>
  <a:extraClrSchemeLst/>
</a:theme>
'''


def slide_master():
    return xml_decl(
        f'<p:sldMaster xmlns:a="{A_NS}" xmlns:r="{R_NS}" xmlns:p="{P_NS}">'
        "<p:cSld><p:bg><p:bgRef idx=\"1001\"><a:schemeClr val=\"bg1\"/></p:bgRef></p:bg><p:spTree>"
        '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>'
        "<p:grpSpPr><a:xfrm><a:off x=\"0\" y=\"0\"/><a:ext cx=\"0\" cy=\"0\"/>"
        '<a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'
        "</p:spTree></p:cSld>"
        '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" '
        'accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>'
        '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>'
        "<p:txStyles>"
        '<p:titleStyle><a:lvl1pPr algn="l"><a:defRPr sz="3200"/></a:lvl1pPr></p:titleStyle>'
        '<p:bodyStyle><a:lvl1pPr algn="l"><a:defRPr sz="1600"/></a:lvl1pPr></p:bodyStyle>'
        '<p:otherStyle><a:lvl1pPr algn="l"><a:defRPr sz="1600"/></a:lvl1pPr></p:otherStyle>'
        "</p:txStyles></p:sldMaster>"
    )


def notes_master():
    return xml_decl(
        f'<p:notesMaster xmlns:a="{A_NS}" xmlns:r="{R_NS}" xmlns:p="{P_NS}">'
        "<p:cSld><p:spTree>"
        '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>'
        "<p:grpSpPr><a:xfrm><a:off x=\"0\" y=\"0\"/><a:ext cx=\"0\" cy=\"0\"/>"
        '<a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'
        "<p:sp><p:nvSpPr><p:cNvPr id=\"2\" name=\"Notes Placeholder\"/>"
        '<p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>'
        '<p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr>'
        '<p:spPr><a:xfrm><a:off x="685800" y="4400550"/><a:ext cx="5486400" cy="3600450"/></a:xfrm>'
        '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>'
        "<p:txBody><a:bodyPr/><a:lstStyle/><a:p/></p:txBody></p:sp>"
        "</p:spTree></p:cSld>"
        '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" '
        'accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>'
        '<p:notesStyle><a:lvl1pPr algn="l"><a:defRPr sz="1400"/></a:lvl1pPr></p:notesStyle>'
        "</p:notesMaster>"
    )


def write_pptx(path, slides):
    count = len(slides)
    files = {
        "[Content_Types].xml": content_types(count),
        "_rels/.rels": relationships(
            [
                ("rId1", f"{OFFICE_REL}/officeDocument", "ppt/presentation.xml"),
                ("rId2", "http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties", "docProps/core.xml"),
                ("rId3", f"{OFFICE_REL}/extended-properties", "docProps/app.xml"),
            ]
        ),
        "docProps/core.xml": xml_decl(
            '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" '
            'xmlns:dc="http://purl.org/dc/elements/1.1/" '
            'xmlns:dcterms="http://purl.org/dc/terms/" '
            'xmlns:dcmitype="http://purl.org/dc/dcmitype/" '
            'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
            "<dc:title>SyncPad</dc:title>"
            "<dc:subject>A calm editor for pages you write together</dc:subject>"
            "<dc:creator>SyncPad</dc:creator>"
            "<cp:category>Project presentation</cp:category>"
            "</cp:coreProperties>"
        ),
        "docProps/app.xml": xml_decl(
            '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" '
            'xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">'
            "<Application>SyncPad</Application>"
            f"<Slides>{count}</Slides>"
            "<PresentationFormat>Widescreen</PresentationFormat>"
            "<Company></Company>"
            "<LinksUpToDate>false</LinksUpToDate>"
            "<SharedDoc>false</SharedDoc>"
            "<HyperlinksChanged>false</HyperlinksChanged>"
            "<AppVersion>16.0000</AppVersion>"
            "</Properties>"
        ),
        "ppt/presentation.xml": presentation_xml(count),
        "ppt/_rels/presentation.xml.rels": presentation_rels(count),
        "ppt/presProps.xml": xml_decl(
            f'<p:presentationPr xmlns:a="{A_NS}" xmlns:r="{R_NS}" xmlns:p="{P_NS}"/>'
        ),
        "ppt/viewProps.xml": xml_decl(
            f'<p:viewPr xmlns:a="{A_NS}" xmlns:r="{R_NS}" xmlns:p="{P_NS}">'
            '<p:normalViewPr><p:restoredLeft sz="15620"/><p:restoredTop sz="94660"/></p:normalViewPr>'
            "<p:slideViewPr><p:cSldViewPr>"
            '<p:cViewPr varScale="1"><p:scale><a:sx n="100" d="100"/><a:sy n="100" d="100"/></p:scale>'
            '<p:origin x="0" y="0"/></p:cViewPr><p:guideLst/>'
            "</p:cSldViewPr></p:slideViewPr>"
            "<p:notesTextViewPr><p:cViewPr><p:scale><a:sx n=\"100\" d=\"100\"/><a:sy n=\"100\" d=\"100\"/></p:scale>"
            '<p:origin x="0" y="0"/></p:cViewPr></p:notesTextViewPr>'
            "</p:viewPr>"
        ),
        "ppt/tableStyles.xml": xml_decl(
            f'<p:tblStyleLst xmlns:a="{A_NS}" xmlns:r="{R_NS}" xmlns:p="{P_NS}" def="{{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}}"/>'
        ),
        "ppt/theme/theme1.xml": THEME,
        "ppt/slideMasters/slideMaster1.xml": slide_master(),
        "ppt/slideMasters/_rels/slideMaster1.xml.rels": relationships(
            [
                ("rId1", f"{OFFICE_REL}/slideLayout", "../slideLayouts/slideLayout1.xml"),
                ("rId2", f"{OFFICE_REL}/theme", "../theme/theme1.xml"),
            ]
        ),
        "ppt/slideLayouts/slideLayout1.xml": xml_decl(
            f'<p:sldLayout xmlns:a="{A_NS}" xmlns:r="{R_NS}" xmlns:p="{P_NS}" type="blank" preserve="1">'
            '<p:cSld name="Blank"><p:spTree>'
            '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>'
            "<p:grpSpPr><a:xfrm><a:off x=\"0\" y=\"0\"/><a:ext cx=\"0\" cy=\"0\"/>"
            '<a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'
            "</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>"
        ),
        "ppt/slideLayouts/_rels/slideLayout1.xml.rels": relationships(
            [("rId1", f"{OFFICE_REL}/slideMaster", "../slideMasters/slideMaster1.xml")]
        ),
        "ppt/notesMasters/notesMaster1.xml": notes_master(),
        "ppt/notesMasters/_rels/notesMaster1.xml.rels": relationships(
            [("rId1", f"{OFFICE_REL}/theme", "../theme/theme1.xml")]
        ),
    }
    for index, slide in enumerate(slides, 1):
        files[f"ppt/slides/slide{index}.xml"] = slide_xml(slide)
        files[f"ppt/slides/_rels/slide{index}.xml.rels"] = slide_rels(index)
        files[f"ppt/notesSlides/notesSlide{index}.xml"] = notes_slide_xml(slide.note)
        files[f"ppt/notesSlides/_rels/notesSlide{index}.xml.rels"] = notes_slide_rels(index)
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for name, data in files.items():
            archive.writestr(name, data.encode("utf-8"))


if __name__ == "__main__":
    presentation = build()
    out = "/Users/apple/Projects/syncpad/SyncPad.pptx"
    presentation.save(out)
    print(out)

