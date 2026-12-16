import { Icon } from "@bb/shared-ui/icon";
import { ActivityMotion } from "@bb/shared-ui/activity-motion";
import { cn } from "@bb/shared-ui/lib/utils";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { isThreadRead } from "@bb/client-core";
import { THREAD_JUMP_APP_COMMAND_IDS, type ThreadListEntry } from "@bb/domain";
import { useAppCommandShortcuts } from "@/components/commands/AppCommandProvider";
import { useSidebarNavigation } from "@/hooks/queries/sidebar-navigation-query";
import { useArchivedThreads } from "@/hooks/queries/thread-queries";
import { useOpenNewThread } from "@/hooks/useOpenNewThread";
import { useRouteState } from "@/hooks/useRouteState";
import { useRouteNavigate } from "@/components/ui/app-route-anchor";
import { formatRelativeTime } from "@/lib/relative-time";
import { getThreadLocationPath } from "@/lib/route-paths";
import { useRootComposePlacement } from "@/lib/root-compose-selection";
import { openThread } from "@/lib/split-layout/openThread";
import { NewSpaceDialog } from "./NewSpaceDialog";

import {
  bopModel,
  isBusy,
  isQueued,
  needsYou,
  orbitTone,
  SPACE_GREETING,
  threadLabel,
  type BopSpace,
} from "@/lib/bop";

const ROW =
  "group/bop-row flex w-full min-w-0 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left outline-none transition-colors hover:bg-foreground/[0.045] focus-visible:ring-2 focus-visible:ring-ring aria-[current=true]:bg-foreground/[0.07]";
const ICON_BUTTON =
  "grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground";

export function Orbit({
  tone,
  spinning = false,
  dot = false,
  className,
}: {
  tone: string;
  spinning?: boolean;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("relative inline-grid size-4 shrink-0", className)}>
      <svg viewBox="0 0 16 16" fill="none" className="size-full" aria-hidden>
        <circle cx="8" cy="8" r="6.25" stroke={tone} strokeWidth="1.5" />
      </svg>
      <ActivityMotion
        motion="spin"
        active={spinning}
        aria-hidden
        className="absolute inset-0"
      >
        <svg viewBox="0 0 16 16" fill="none" className="size-full">
          <ellipse
            cx="8"
            cy="8"
            rx="6.25"
            ry="2.6"
            transform="rotate(-30 8 8)"
            stroke={tone}
            strokeWidth="1.1"
            opacity="0.55"
          />
          <circle cx="12.6" cy="5.4" r="1.6" fill={tone} />
        </svg>
      </ActivityMotion>
      {dot ? (
        <span className="absolute -right-0.5 -top-0.5 size-[7px] rounded-full bg-blue-500 ring-2 ring-sidebar" />
      ) : null}
    </span>
  );
}

function Kbd({ label }: { label: string | undefined }) {
  if (label === undefined) return null;
  return (
    <kbd className="ml-auto shrink-0 rounded-md border border-foreground/10 bg-background/70 px-1.5 py-px font-sans text-[11px] tabular-nums text-muted-foreground shadow-[0_1px_0_rgb(0_0_0/0.04)]">
      {label}
    </kbd>
  );
}

function SectionHeader({
  label,
  icon,
  count,
  open,
  onToggle,
  children,
}: {
  label: string;
  icon?: ReactNode;
  count?: number;
  open?: boolean;
  onToggle?: () => void;
  children?: ReactNode;
}) {
  const content = (
    <>
      {icon}
      <span className="shrink-0">{label}</span>
      <span className="h-px min-w-4 flex-1 bg-foreground/10" />
      {count !== undefined ? (
        <span className="shrink-0 tabular-nums">{count}</span>
      ) : null}
    </>
  );
  return (
    <div className="flex items-center gap-1 px-2 pb-1 pt-4 text-[13px] text-muted-foreground">
      {onToggle ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={onToggle}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-md py-0.5 text-left hover:text-foreground"
        >
          {content}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-2 py-0.5">
          {content}
        </div>
      )}
      {children}
    </div>
  );
}

function subtitle(thread: ThreadListEntry, now: number): string | null {
  if (thread.hasPendingInteraction) return "Needs your answer";
  if (thread.status === "error") return "Stopped with an error";
  if (isBusy(thread)) return "Working…";
  if (isQueued(thread)) return "Queued";
  if (!isThreadRead(thread))
    return `Done ${formatRelativeTime({ timestamp: thread.statusChangedAt, now })}`;
  return thread.environmentBranchName ?? null;
}

export function BopSidebar({ close }: { close: () => void }) {
  const { data } = useSidebarNavigation({ view: "full" });
  const model = useMemo(() => bopModel(data), [data]);
  const views = [...model.attention, ...model.pinned];
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  const jumpShortcuts = useAppCommandShortcuts(THREAD_JUMP_APP_COMMAND_IDS);
  const [editing, setEditing] = useState(false);
  const [openGroups, setOpenGroups] = useState<ReadonlySet<string>>(
    () => new Set(["waiting"]),
  );
  const [placement] = useRootComposePlacement();
  const { threadId: activeThreadId } = useRouteState();
  const openNewThread = useOpenNewThread();
  const navigateRoute = useRouteNavigate();
  const archived = useArchivedThreads(
    {},
    { enabled: openGroups.has("archived") },
  );
  const archivedThreads = useMemo(
    () => archived.data?.pages.flat().slice(0, 25) ?? [],
    [archived.data],
  );

  const toggle = (key: string) =>
    setOpenGroups((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  function compose(sectionId: string | null, projectId?: string) {
    openNewThread({
      projectId,
      placement: { sectionId, pinned: false },
      focusPrompt: true,
    });
    close();
  }
  function visitThread(thread: ThreadListEntry) {
    openThread({
      navigate: navigateRoute,
      projectId: thread.projectId,
      threadId: thread.id,
    });
    close();
  }

  const footerOpen = (key: string, list: ThreadListEntry[]) =>
    openGroups.has(key) ? list : [];
  const rowKeys = (prefix: string, list: readonly ThreadListEntry[]) =>
    list.map((t) => `${prefix}:${t.id}`);
  const spaceChats = (list: readonly BopSpace[]) =>
    list.flatMap((s) => (s.chat ? [s.chat] : []));
  const shortcutOrder = [
    ...rowKeys("views", views),
    ...rowKeys("space", spaceChats(model.spaces)),
    ...(openGroups.has("inactive-spaces")
      ? rowKeys("space", spaceChats(model.inactiveSpaces))
      : []),
    ...rowKeys(
      "group",
      model.groups.flatMap((g) => g.threads),
    ),
    ...rowKeys("waiting", footerOpen("waiting", model.waiting)),
    ...rowKeys("recent", footerOpen("recent", model.recent)),
    ...rowKeys("older", footerOpen("older", model.older)),
  ];
  const shortcutLabel = (rowKey: string) => {
    const command = THREAD_JUMP_APP_COMMAND_IDS[shortcutOrder.indexOf(rowKey)];
    return command ? jumpShortcuts.get(command)?.label : undefined;
  };

  function threadLink({
    prefix,
    thread,
    tone,
    label,
    detail,
    leading,
  }: {
    prefix: string;
    thread: ThreadListEntry;
    tone?: string;
    label?: string;
    detail?: string | null;
    leading?: ReactNode;
  }) {
    return (
      <a
        key={`${prefix}:${thread.id}`}
        href={getThreadLocationPath({
          threadId: thread.id,
          projectId: thread.projectId,
        })}
        data-sidebar-thread-shortcut-target=""
        data-sidebar-thread-id={thread.id}
        aria-current={activeThreadId === thread.id ? "true" : undefined}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          visitThread(thread);
        }}
        className={cn(ROW, detail ? "items-start" : undefined)}
      >
        {leading ?? (
          <Orbit
            tone={tone ?? orbitTone(thread.id)}
            spinning={isBusy(thread)}
            dot={needsYou(thread)}
            className={detail ? "mt-0.5" : undefined}
          />
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-medium text-foreground/90">
            {label ?? threadLabel(thread)}
          </span>
          {detail ? (
            <span className="block truncate text-[12.5px] text-muted-foreground">
              {detail}
            </span>
          ) : null}
        </span>
        <Kbd label={shortcutLabel(`${prefix}:${thread.id}`)} />
      </a>
    );
  }

  function spaceRow(space: BopSpace) {
    const tone = orbitTone(space.id);
    const current =
      placement.sectionId === space.id ||
      (space.chat !== undefined && activeThreadId === space.chat.id);
    if (space.chat) {
      return threadLink({
        prefix: "space",
        thread: space.chat,
        label: space.name,
        leading: (
          <Orbit tone={tone} spinning={space.busy} dot={space.waiting} />
        ),
      });
    }
    return (
      <button
        key={space.id}
        type="button"
        className={ROW}
        aria-current={current ? "true" : undefined}
        onClick={() => compose(space.id, space.workers[0]?.projectId)}
      >
        <Orbit tone={tone} spinning={space.busy} dot={space.waiting} />
        <span className="truncate text-[14px] font-medium text-foreground/90">
          {space.name}
        </span>
        <span className="ml-auto text-[11px] text-muted-foreground opacity-0 group-hover/bop-row:opacity-100">
          Set a goal
        </span>
      </button>
    );
  }

  const footerGroups = [
    { key: "waiting", label: "Waiting", threads: model.waiting },
    { key: "recent", label: "Inactive Last 24h", threads: model.recent },
    { key: "older", label: "Older", threads: model.older },
  ].filter((g) => g.key !== "older" || g.threads.length > 0);

  return (
    <section
      aria-label="Bop"
      className="min-h-0 flex-1 overflow-y-auto px-2 pb-3 text-[14px]"
    >
      <div className="px-2 pb-2 pt-1 text-[13px] text-muted-foreground">
        Views
      </div>
      {views.length > 0 ? (
        <div
          data-bop-views=""
          className="grid gap-0.5 rounded-xl border border-foreground/10 bg-background p-1 shadow-[0_1px_2px_rgb(0_0_0/0.04)]"
        >
          {views.map((t) =>
            threadLink({
              prefix: "views",
              thread: t,
              detail: [
                model.spaceOf.get(t.id)?.name ??
                  model.projectNames.get(t.projectId),
                subtitle(t, now),
              ]
                .filter(Boolean)
                .join(" · "),
            }),
          )}
        </div>
      ) : (
        <div
          data-bop-views=""
          className="rounded-xl border border-dashed border-foreground/10 px-3 py-2.5 text-[12.5px] text-muted-foreground"
        >
          Threads that are done or need you show up here.
        </div>
      )}

      <SectionHeader label="Spaces">
        <button
          type="button"
          className={ICON_BUTTON}
          aria-label="New Space"
          onClick={() => setEditing(true)}
        >
          <Icon name="Plus" className="size-3.5" />
        </button>
      </SectionHeader>
      <NewSpaceDialog
        open={editing}
        onOpenChange={setEditing}
        projects={data?.projects ?? []}
        existingNames={model.allSpaces.map((space) => space.name)}
        onCreated={(space) => {
          openNewThread({
            projectId: space.projectId,
            placement: { sectionId: space.id, pinned: false },
            focusPrompt: true,
            initialPrompt: space.goal || SPACE_GREETING,
            replaceInitialPrompt: true,
            autoSubmit: true,
          });
          close();
        }}
      />
      {model.allSpaces.length === 0 ? (
        <button
          type="button"
          className={cn(ROW, "text-muted-foreground")}
          onClick={() => setEditing(true)}
        >
          <Orbit tone="currentColor" />
          New Space
        </button>
      ) : null}
      {model.spaces.map((s) => spaceRow(s))}
      {model.inactiveSpaces.length > 0 ? (
        <>
          <button
            type="button"
            aria-expanded={openGroups.has("inactive-spaces")}
            onClick={() => toggle("inactive-spaces")}
            className={cn(ROW, "text-muted-foreground")}
          >
            <Icon
              name="ChevronRight"
              className={cn(
                "size-3.5 transition-transform",
                openGroups.has("inactive-spaces") && "rotate-90",
              )}
            />
            Inactive
            <span className="ml-auto tabular-nums">
              {model.inactiveSpaces.length}
            </span>
          </button>
          {openGroups.has("inactive-spaces")
            ? model.inactiveSpaces.map((s) => spaceRow(s))
            : null}
        </>
      ) : null}

      {model.groups.map((group) => (
        <div key={group.id}>
          <SectionHeader
            label={group.name}
            icon={<Icon name="FolderGit" className="size-3.5 shrink-0" />}
          />
          {group.threads.map((t) =>
            threadLink({
              prefix: "group",
              thread: t,
              detail: subtitle(t, now),
            }),
          )}
        </div>
      ))}

      <div className="pt-3">
        {footerGroups.map((group) => (
          <div key={group.key}>
            <SectionHeader
              label={group.label}
              count={group.threads.length}
              open={openGroups.has(group.key)}
              onToggle={() => toggle(group.key)}
            />
            {openGroups.has(group.key)
              ? group.threads.map((t) =>
                  threadLink({
                    prefix: group.key,
                    thread: t,
                    detail: subtitle(t, now),
                  }),
                )
              : null}
          </div>
        ))}
        <SectionHeader
          label="Archived"
          count={archived.data ? archivedThreads.length : undefined}
          open={openGroups.has("archived")}
          onToggle={() => toggle("archived")}
        />
        {openGroups.has("archived") ? (
          archived.isLoading ? (
            <div className="px-2 py-1 text-[12.5px] text-muted-foreground">
              Loading…
            </div>
          ) : archivedThreads.length === 0 ? (
            <div className="px-2 py-1 text-[12.5px] text-muted-foreground">
              Nothing archived.
            </div>
          ) : (
            archivedThreads.map((t) =>
              threadLink({
                prefix: "archived",
                thread: t,
                tone: "var(--muted-foreground)",
                detail: formatRelativeTime({
                  timestamp: t.archivedAt ?? t.updatedAt,
                  now,
                }),
              }),
            )
          )
        ) : null}
      </div>
    </section>
  );
}
