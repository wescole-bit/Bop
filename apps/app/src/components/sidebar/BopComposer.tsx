import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "@bb/shared-ui/icon";
import { cn } from "@bb/shared-ui/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@bb/shared-ui/popover";
import { useRouteNavigate } from "@/components/ui/app-route-anchor";
import { openThread } from "@/lib/split-layout/openThread";
import { orbitTone, threadLabel, type BopSpace } from "@/lib/bop";
import { Orbit } from "./BopSidebar";

const EXAMPLES_HIDDEN_KEY = "bop.examples.hidden";
const EXAMPLE_ROTATE_MS = 7000;

interface Example {
  id: string;
  prompt: string;
  reply: string;
  card: string;
  hint: string;
  followUp: string;
  visual: ReactNode;
}

const DRUM_ROWS = [
  { name: "KICK", tone: "#e07070", steps: [1, 0, 0, 1, 1, 0, 0, 0] },
  { name: "SNARE", tone: "#c99a4a", steps: [0, 0, 1, 0, 0, 0, 1, 0] },
  { name: "HAT", tone: "#3f9c9c", steps: [0, 1, 0, 1, 0, 1, 0, 1] },
  { name: "CLAP", tone: "#e87ab8", steps: [0, 0, 0, 0, 0, 0, 0, 1] },
];

const EXAMPLES: readonly Example[] = [
  {
    id: "drums",
    prompt: "Build me a little drum machine I can play",
    reply: "Here's PULSE-8, a four-voice step sequencer.",
    card: "Step sequencer",
    hint: "Click a step to change the beat",
    followUp: "Now add a cowbell",
    visual: (
      <div className="grid gap-1.5">
        {DRUM_ROWS.map((row) => (
          <div key={row.name} className="flex items-center gap-1.5">
            <span className="w-9 text-[8px] font-medium tracking-wide text-muted-foreground">
              {row.name}
            </span>
            {row.steps.map((on, i) => (
              <span
                key={i}
                className="size-5 rounded-[5px] border border-foreground/10"
                style={on ? { background: row.tone } : undefined}
              />
            ))}
          </div>
        ))}
      </div>
    ),
  },
  {
    id: "runs",
    prompt: "Chart my running log by week",
    reply: "Here's your mileage for the last eight weeks.",
    card: "Weekly distance",
    hint: "Hover a bar for the week's runs",
    followUp: "Mark my longest run",
    visual: (
      <div className="flex h-[104px] items-end gap-2 px-1">
        {[38, 52, 44, 61, 57, 72, 66, 84].map((h, i) => (
          <span
            key={i}
            className="flex-1 rounded-t-[4px]"
            style={{
              height: `${h}%`,
              background: i === 7 ? "#6366f1" : "rgb(99 102 241 / 0.35)",
            }}
          />
        ))}
      </div>
    ),
  },
  {
    id: "launch",
    prompt: "Plan the launch for our new pricing page",
    reply: "I split the launch into four workstreams.",
    card: "Launch plan",
    hint: "Each step opens its own thread",
    followUp: "Start the copy review",
    visual: (
      <div className="grid gap-1.5 text-[10px]">
        {[
          ["Copy review", "#10b981", true],
          ["Pricing table QA", "#f59e0b", true],
          ["Analytics events", "#3b82f6", false],
          ["Announcement post", "#ec4899", false],
        ].map(([label, tone, done]) => (
          <div
            key={String(label)}
            className="flex items-center gap-2 rounded-md border border-foreground/10 px-2 py-1.5"
          >
            <Orbit tone={String(tone)} spinning={!done} className="size-3" />
            <span className="flex-1">{label}</span>
            <span className="text-muted-foreground">
              {done ? "Done" : "Working…"}
            </span>
          </div>
        ))}
      </div>
    ),
  },
];

function readExamplesHidden(): boolean {
  try {
    return window.localStorage.getItem(EXAMPLES_HIDDEN_KEY) === "1";
  } catch {
    return false;
  }
}

function writeExamplesHidden(hidden: boolean) {
  const value = hidden ? "1" : "0";
  try {
    window.localStorage.setItem(EXAMPLES_HIDDEN_KEY, value);
  } catch {
    return;
  }
}

function ExamplePreview({ example }: { example: Example }) {
  return (
    <div
      key={example.id}
      aria-hidden
      className="pointer-events-none w-[330px] select-none text-[11px] opacity-70 [mask-image:radial-gradient(ellipse_75%_70%_at_50%_45%,black_55%,transparent_100%)] animate-in fade-in duration-700"
    >
      <div className="mb-2 ml-auto w-fit max-w-[85%] rounded-2xl bg-foreground/[0.06] px-3 py-1.5">
        {example.prompt}…
      </div>
      <p className="mb-1">{example.reply}</p>
      <p className="mb-2 flex items-center gap-1 text-[10px] text-muted-foreground">
        <Icon name="GridView" className="size-3" />
        {example.card}
      </p>
      <div className="rounded-xl border border-foreground/10 bg-background p-3 shadow-sm">
        <div className="mb-3 flex items-center gap-1.5 text-[10px] font-semibold tracking-wide">
          <span className="size-1.5 rounded-full bg-pink-500" />
          {example.card.toUpperCase()}
        </div>
        {example.visual}
        <p className="mt-3 border-t border-foreground/10 pt-2 text-center text-[10px] text-muted-foreground">
          {example.hint}
        </p>
      </div>
      <div className="mt-3 rounded-xl border border-foreground/10 bg-background px-3 py-2 text-muted-foreground">
        {example.followUp}
        <span className="ml-px inline-block h-3 w-px translate-y-0.5 bg-foreground/60" />
        <div className="mt-3 flex justify-between">
          <Icon name="Plus" className="size-3" />
          <span className="size-4 rounded-full bg-foreground/15" />
        </div>
      </div>
    </div>
  );
}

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
  const [hidden, setHidden] = useState(readExamplesHidden);
  const [index, setIndex] = useState(0);
  const example = EXAMPLES[index % EXAMPLES.length] ?? EXAMPLES[0];

  useEffect(() => {
    if (hidden) return;
    const id = window.setInterval(
      () => setIndex((current) => current + 1),
      EXAMPLE_ROTATE_MS,
    );
    return () => window.clearInterval(id);
  }, [hidden]);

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

  const toggleHidden = () => {
    const next = !hidden;
    setHidden(next);
    writeExamplesHidden(next);
  };

  const chat = space?.chat;
  return (
    <div className="flex min-h-[calc(100svh-7rem)] flex-1 flex-col">
      <button
        type="button"
        onClick={toggleHidden}
        className="absolute right-14 top-3 z-20 hidden items-center gap-1.5 rounded-md px-2 py-1 text-[13px] text-muted-foreground hover:bg-foreground/5 hover:text-foreground min-[1400px]:flex"
      >
        <Icon name="PanelRight" className="size-4" />
        {hidden ? "Show Examples" : "Hide Examples"}
      </button>
      {!hidden && example ? (
        <div className="absolute right-10 top-[13%] z-0 hidden min-[1400px]:block">
          <ExamplePreview example={example} />
        </div>
      ) : null}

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
