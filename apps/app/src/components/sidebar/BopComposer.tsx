import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "@bb/shared-ui/icon";
import { cn } from "@bb/shared-ui/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@bb/shared-ui/popover";
import { useRouteNavigate } from "@/components/ui/app-route-anchor";
import { openThread } from "@/lib/split-layout/openThread";
import { orbitTone, threadLabel, type BopSpace } from "@/lib/bop";
import { Orbit } from "./BopSidebar";

const EXAMPLE_ROTATE_MS = 7000;

const EXAMPLES = [
  { id: "drums", prompt: "Build me a little drum machine I can play" },
  { id: "runs", prompt: "Chart my running log by week" },
  { id: "launch", prompt: "Plan the launch for our new pricing page" },
] as const;

export function SpaceChip({
  spaces,
  value,
  onChange,
}: {
  spaces: readonly BopSpace[];
  value: BopSpace | undefined;
  onChange: (spaceId: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const choose = (id: string | null) => {
    onChange(id);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-bop-chip=""
          aria-label="Space"
          className="h-8 gap-2 px-2.5 text-sm text-foreground/85 hover:bg-foreground/[0.03]"
        >
          {value ? (
            <span
              className="grid size-[18px] place-items-center rounded-full text-[10px] font-semibold text-white"
              style={{ background: orbitTone(value.id) }}
            >
              {value.name.slice(0, 1).toUpperCase()}
            </span>
          ) : (
            <Orbit tone="var(--color-muted-foreground)" />
          )}
          <span className="max-w-36 truncate">{value?.name ?? "No space"}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="grid w-56 gap-0.5 p-1 text-sm">
        <button
          type="button"
          onClick={() => choose(null)}
          className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-foreground/5"
        >
          <Orbit tone="var(--color-muted-foreground)" />
          No space
          {value ? null : <Icon name="Check" className="ml-auto size-3.5" />}
        </button>
        {spaces.map((space) => (
          <button
            key={space.id}
            type="button"
            onClick={() => choose(space.id)}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-foreground/5"
          >
            <Orbit tone={orbitTone(space.id)} />
            <span className="truncate">{space.name}</span>
            {value?.id === space.id ? (
              <Icon name="Check" className="ml-auto size-3.5" />
            ) : null}
          </button>
        ))}
        {spaces.length === 0 ? (
          <p className="px-2 py-1.5 text-xs text-muted-foreground">
            Create a space from the sidebar to group threads around a goal.
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

export function BopHome({
  space,
  leave,
  composer,
  onInsertPrompt,
}: {
  space?: BopSpace;
  leave: () => void;
  composer: ReactNode;
  onInsertPrompt: (text: string) => void;
}) {
  const navigateRoute = useRouteNavigate();
  const [index, setIndex] = useState(0);
  const example = EXAMPLES[index % EXAMPLES.length] ?? EXAMPLES[0];

  useEffect(() => {
    const id = window.setInterval(
      () => setIndex((current) => current + 1),
      EXAMPLE_ROTATE_MS,
    );
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        event.key.toLowerCase() === "i" &&
        example
      ) {
        event.preventDefault();
        onInsertPrompt(example.prompt);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [example, onInsertPrompt]);

  const chat = space?.chat;
  return (
    <div className="flex min-h-[calc(100svh-7rem)] flex-1 flex-col">
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center pb-16 text-center">
        <h1 className="text-[17px] font-semibold tracking-tight">
          {space ? space.name : "What are we building?"}
        </h1>
        {space ? (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
            {chat ? (
              <button
                type="button"
                className="inline-flex items-center gap-1.5 hover:text-foreground"
                onClick={() =>
                  openThread({
                    navigate: navigateRoute,
                    projectId: chat.projectId,
                    threadId: chat.id,
                  })
                }
              >
                <Orbit tone={orbitTone(space.id)} className="size-3.5" />
                Open space chat
              </button>
            ) : (
              <span>Your first message sets the space's goal.</span>
            )}
            {space.workers.length > 0 ? (
              <span>
                {space.workers.length} thread
                {space.workers.length === 1 ? "" : "s"}
              </span>
            ) : null}
            <button
              type="button"
              className="hover:text-foreground"
              onClick={leave}
            >
              Leave space
            </button>
          </div>
        ) : null}
        {space && space.workers.length > 0 ? (
          <div className="mt-4 flex max-w-xl flex-wrap justify-center gap-1.5">
            {space.workers.slice(0, 6).map((t) => (
              <button
                key={t.id}
                type="button"
                className="inline-flex max-w-56 items-center gap-1.5 rounded-full border border-foreground/10 bg-background px-2.5 py-1 text-[12.5px] hover:bg-foreground/[0.03]"
                onClick={() =>
                  openThread({
                    navigate: navigateRoute,
                    projectId: t.projectId,
                    threadId: t.id,
                  })
                }
              >
                <Orbit tone={orbitTone(t.id)} className="size-3" />
                <span className="truncate">{threadLabel(t)}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="relative z-10">{composer}</div>

      {example ? (
        <div className="relative z-10 mt-4 flex items-center gap-3 px-2 text-[14px]">
          <button
            type="button"
            onClick={() => onInsertPrompt(example.prompt)}
            className="flex min-w-0 items-center gap-2 text-foreground/80 hover:text-foreground"
          >
            <Orbit tone={orbitTone(example.id)} />
            <span className="truncate">{example.prompt}</span>
          </button>
          <span className="ml-auto flex shrink-0 items-center gap-2 text-[13px] text-muted-foreground">
            <kbd className="rounded-md border border-foreground/15 px-1.5 py-px font-sans text-[11px]">
              ⌃ I
            </kbd>
            Insert in Prompt
          </span>
        </div>
      ) : null}
      <div className={cn("shrink-0", space ? "h-[8vh]" : "h-[10vh]")} />
    </div>
  );
}
