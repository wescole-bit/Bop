import { useState } from "react";
import {
  experimental_THREAD_INFO_SECTION_GROUPS,
  type ExperimentalThreadContextCardProps,
  type PluginSidebarThread,
} from "@get-bb/plugin-sdk";
import {
  definePluginApp,
  experimental_useSidebarThreads as useSidebarThreads,
  useBbNavigate,
} from "@get-bb/plugin-sdk/app";
import { Icon } from "@bb/shared-ui/icon";
import { InfoRowTime } from "@bb/shared-ui/info-list-row";
import { cn } from "@bb/shared-ui/lib/utils";
import bopOrbit from "./components/bop-orbit";

const { Orbit, orbitTone } = bopOrbit;

const SPACE_PREFIX = "✦ ";
const CHAT_PREFIX = "Space chat · ";
const OLDER_THAN_MS = 72 * 60 * 60 * 1000;
const LIFECYCLES = ["active", "archived"] as const;

function isBusy(thread: PluginSidebarThread): boolean {
  return (
    thread.status === "active" ||
    thread.status === "starting" ||
    thread.status === "stopping"
  );
}

function needsYou(thread: PluginSidebarThread): boolean {
  if (thread.hasPendingInteraction || thread.status === "error") return true;
  return !isBusy(thread) && thread.isUnread;
}

function ThreadGroup({
  label,
  threads,
  defaultOpen,
}: {
  label: string;
  threads: readonly PluginSidebarThread[];
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const navigate = useBbNavigate();
  if (threads.length === 0) return null;
  return (
    <div className="border-t border-foreground/10 first:border-t-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-1.5 py-2 text-left text-[13px] text-muted-foreground hover:text-foreground"
      >
        {label}
        <Icon
          name="ChevronRight"
          className={cn("size-3 transition-transform", open && "rotate-90")}
        />
        <span className="h-px flex-1 bg-foreground/10" />
        <span className="tabular-nums">{threads.length}</span>
      </button>
      {open ? (
        <ul className="grid gap-0.5 pb-2">
          {threads.map((thread) => (
            <li key={thread.id}>
              <button
                type="button"
                onClick={() => navigate.toThread(thread.id)}
                className="flex w-full min-w-0 items-center gap-2 rounded-md px-1.5 py-1 text-left text-[13px] hover:bg-foreground/5"
              >
                <Orbit
                  tone={orbitTone(thread.id)}
                  spinning={isBusy(thread)}
                  dot={needsYou(thread)}
                  className="size-3.5"
                />
                <span className="min-w-0 flex-1 truncate">
                  {thread.displayTitle}
                </span>
                <InfoRowTime
                  timestamp={thread.archivedAt ?? thread.updatedAt}
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function SpaceSection({ threadId }: ExperimentalThreadContextCardProps) {
  const { threads, sections, projects } = useSidebarThreads({
    experimental_lifecycles: LIFECYCLES,
  });
  const [now] = useState(() => Date.now());
  const chat = threads.find(
    (thread) =>
      thread.id === threadId && (thread.title ?? "").startsWith(CHAT_PREFIX),
  );
  const section = sections.find(
    (candidate) =>
      candidate.id === chat?.sectionId &&
      candidate.name.startsWith(SPACE_PREFIX),
  );
  if (!chat || !section) return null;
  const name = section.name.slice(SPACE_PREFIX.length);
  const goal = (chat.title ?? "").slice(CHAT_PREFIX.length);
  const projectName =
    projects.find(
      (project) => project.id === chat.projectId && !project.isPersonal,
    )?.name ?? "No Project";
  const members = threads.filter(
    (thread) =>
      thread.id !== chat.id &&
      !thread.isHidden &&
      (thread.sectionId === section.id || thread.parentThreadId === chat.id),
  );
  const open = members.filter((thread) => !thread.isArchived);
  const archived = members.filter((thread) => thread.isArchived);
  const running = open.filter(isBusy);
  const waiting = open.filter((t) => !isBusy(t) && needsYou(t));
  const rest = open.filter((t) => !isBusy(t) && !needsYou(t));
  const idle = rest.filter((t) => now - t.updatedAt < OLDER_THAN_MS);
  const older = rest.filter((t) => now - t.updatedAt >= OLDER_THAN_MS);

  return (
    <section aria-label="Space" className="grid gap-3 px-1 py-1">
      <div>
        <h2 className="text-[14px] font-semibold">{name}</h2>
        {goal && goal !== name ? (
          <p className="mt-1 text-[13px] leading-snug text-foreground/80">
            {goal}
          </p>
        ) : null}
        <p className="mt-2 flex items-center gap-1.5 text-[12px] text-muted-foreground">
          <Icon name="FolderGit" className="size-3.5" />
          {projectName}
        </p>
      </div>
      {members.length > 0 ? (
        <>
          <div className="flex gap-4 text-[12px] text-muted-foreground">
            <span>
              <span className="font-medium tabular-nums text-foreground">
                {open.length}
              </span>{" "}
              open
            </span>
            <span>
              <span className="font-medium tabular-nums text-foreground">
                {archived.length}
              </span>{" "}
              archived
            </span>
          </div>
          <div>
            <ThreadGroup label="Running" threads={running} defaultOpen />
            <ThreadGroup label="Needs you" threads={waiting} defaultOpen />
            <ThreadGroup label="Idle" threads={idle} defaultOpen />
            <ThreadGroup
              label="Older Than 72h"
              threads={older}
              defaultOpen={false}
            />
            <ThreadGroup
              label="Archived"
              threads={archived}
              defaultOpen={false}
            />
          </div>
        </>
      ) : (
        <div className="grid justify-items-center gap-1 py-6 text-center">
          <Icon name="ListView" className="size-5 text-muted-foreground" />
          <p className="text-[13px] font-semibold">No Threads Yet</p>
          <p className="max-w-56 text-[12px] text-muted-foreground">
            Ask this Space to take something on. The threads it starts show up
            here.
          </p>
        </div>
      )}
    </section>
  );
}

export default definePluginApp((app) => {
  app.slots.experimental_threadContextItem({
    id: "space",
    title: "Space",
    group: experimental_THREAD_INFO_SECTION_GROUPS.related,
    order: 0,
    card: { section: SpaceSection },
  });
});
