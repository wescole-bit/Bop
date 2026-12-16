import type { SidebarBootstrapResponse } from "@bb/server-contract";
import type { ThreadListEntry } from "@bb/domain";
import { isThreadRead } from "@bb/client-core";
import { listSidebarNavigationThreads } from "@/hooks/cache-owners/query-cache";

export const SPACE = "✦ ";
export const CHAT = "Space chat · ";
export const SPACE_GREETING =
  "Introduce this space in a sentence and ask what we should work on first.";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const SPACE_INACTIVE_MS = 3 * DAY_MS;
const RECENTLY_LIVE_MS = HOUR_MS;
const ORBIT_TONES = [
  "#3b82f6",
  "#ef4444",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#6366f1",
] as const;

export function orbitTone(id: string): string {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return ORBIT_TONES[Math.abs(hash) % ORBIT_TONES.length] ?? ORBIT_TONES[0];
}

export function isBusy(thread: ThreadListEntry): boolean {
  return (
    thread.status === "active" ||
    thread.status === "starting" ||
    thread.status === "stopping"
  );
}

export function isQueued(thread: ThreadListEntry): boolean {
  return (
    !isBusy(thread) &&
    (thread.status === "pending" || thread.queuedWork !== "none")
  );
}

export function needsYou(thread: ThreadListEntry): boolean {
  if (thread.hasPendingInteraction || thread.status === "error") return true;
  return !isBusy(thread) && !isQueued(thread) && !isThreadRead(thread);
}

function attentionRank(thread: ThreadListEntry): number {
  if (thread.hasPendingInteraction) return 0;
  return thread.status === "error" ? 1 : 2;
}

function isLive(thread: ThreadListEntry, now: number): boolean {
  return isBusy(thread) || now - thread.statusChangedAt < RECENTLY_LIVE_MS;
}

export function threadLabel(thread: ThreadListEntry): string {
  return (
    thread.title?.replace(CHAT, "") || thread.titleFallback || "New thread"
  );
}

export function bopModel(data?: SidebarBootstrapResponse, now = Date.now()) {
  const threads = data
    ? listSidebarNavigationThreads(data).filter(
        (t) => !t.archivedAt && !t.deletedAt && t.visibility === "visible",
      )
    : [];
  const spaces = (data?.sections ?? [])
    .filter((s) => s.name.startsWith(SPACE))
    .map((section) => {
      const members = threads.filter((t) => t.sectionId === section.id);
      const chat = members.find((t) => t.title?.startsWith(CHAT));
      const workers = threads.filter(
        (t) =>
          t.id !== chat?.id &&
          (t.sectionId === section.id ||
            (chat && t.parentThreadId === chat.id && !t.sectionId)),
      );
      const all = chat ? [chat, ...workers] : workers;
      const lastActivityAt = Math.max(
        section.updatedAt,
        ...all.map((t) => t.updatedAt),
      );
      return {
        id: section.id,
        name: section.name.slice(SPACE.length),
        chat,
        workers,
        busy: all.some(isBusy),
        waiting: all.some(needsYou),
        inactive:
          !all.some((t) => isBusy(t) || !isThreadRead(t)) &&
          now - lastActivityAt > SPACE_INACTIVE_MS,
      };
    });

  const inSpace = new Set(
    spaces.flatMap((s) => [
      ...(s.chat ? [s.chat.id] : []),
      ...s.workers.map((t) => t.id),
    ]),
  );
  const ids = new Set(threads.map((t) => t.id));
  const listed = threads
    .filter(
      (t) =>
        !inSpace.has(t.id) && !(t.parentThreadId && ids.has(t.parentThreadId)),
    )
    .sort((a, b) => b.latestAttentionAt - a.latestAttentionAt);

  const spaceOf = new Map(
    spaces.flatMap((s) =>
      [...(s.chat ? [s.chat] : []), ...s.workers].map(
        (t) => [t.id, s] as const,
      ),
    ),
  );
  const attention = [...threads.filter((t) => inSpace.has(t.id)), ...listed]
    .filter(needsYou)
    .sort(
      (a, b) =>
        attentionRank(a) - attentionRank(b) ||
        b.latestAttentionAt - a.latestAttentionAt,
    );
  const attentionIds = new Set(attention.map((t) => t.id));
  const pinned = listed
    .filter((t) => t.pinnedAt !== null && !attentionIds.has(t.id))
    .sort((a, b) =>
      (a.pinSortKey ?? "").localeCompare(b.pinSortKey ?? "", "en"),
    );
  const rest = listed.filter(
    (t) => t.pinnedAt === null && !attentionIds.has(t.id),
  );
  const waiting = rest.filter(isQueued);
  const live = rest.filter((t) => !isQueued(t) && isLive(t, now));
  const idle = rest.filter((t) => !isQueued(t) && !isLive(t, now));

  const projectNames = new Map<string, string>([
    ...(data?.projects ?? []).map((p) => [p.id, p.name] as const),
    ...(data ? [[data.personalProject.id, "No project"] as const] : []),
  ]);
  const groups: { id: string; name: string; threads: ThreadListEntry[] }[] = [];
  for (const thread of live) {
    let group = groups.find((g) => g.id === thread.projectId);
    if (!group) {
      group = {
        id: thread.projectId,
        name: projectNames.get(thread.projectId) ?? "Project",
        threads: [],
      };
      groups.push(group);
    }
    group.threads.push(thread);
  }

  return {
    attention,
    pinned,
    spaceOf,
    spaces: spaces.filter((s) => !s.inactive),
    inactiveSpaces: spaces.filter((s) => s.inactive),
    allSpaces: spaces,
    groups,
    waiting,
    recent: idle.filter((t) => now - t.statusChangedAt < DAY_MS),
    older: idle.filter((t) => now - t.statusChangedAt >= DAY_MS),
    projectNames,
  };
}
export type BopModel = ReturnType<typeof bopModel>;
export type BopSpace = BopModel["allSpaces"][number];

export function spaceRequest(space: BopSpace | undefined, text?: string) {
  if (!space) return {};
  if (space.chat)
    return {
      parentThreadId: space.chat.id,
      parentNotifications: "stuck" as const,
    };
  const goal =
    text === SPACE_GREETING
      ? null
      : text?.trim().replace(/\s+/g, " ").slice(0, 100);
  return { title: CHAT + (goal || space.name) };
}
