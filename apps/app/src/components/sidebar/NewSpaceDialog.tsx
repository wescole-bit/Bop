import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Icon } from "@bb/shared-ui/icon";
import { isNonImeKey } from "@bb/shared-ui/lib/ime-keyboard";
import { PERSONAL_PROJECT_ID } from "@bb/domain";
import { applySidebarSectionCreateResult } from "@/hooks/cache-owners/sidebar-group-cache-owner";
import { sdk } from "@/lib/sdk";
import { SPACE } from "@/lib/bop";

const FIELD =
  "w-full rounded-lg border border-foreground/15 bg-background px-3 py-2 text-[14px] outline-none transition-shadow focus-visible:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring/40";

export interface CreatedSpace {
  id: string;
  projectId: string;
  goal: string;
}

function Row({
  label,
  optional = false,
  help,
  htmlFor,
  children,
}: {
  label: string;
  optional?: boolean;
  help: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-3 border-b border-foreground/10 py-5 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] sm:gap-8">
      <label htmlFor={htmlFor} className="text-[13px]">
        <span className="font-semibold">{label}</span>
        {optional ? (
          <span className="ml-1.5 text-muted-foreground">(optional)</span>
        ) : null}
        <span className="mt-1 block max-w-64 leading-snug text-muted-foreground">
          {help}
        </span>
      </label>
      <div>{children}</div>
    </div>
  );
}

export function NewSpaceDialog({
  open,
  onOpenChange,
  projects,
  existingNames,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: readonly { id: string; name: string }[];
  existingNames: readonly string[];
  onCreated: (space: CreatedSpace) => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [projectId, setProjectId] = useState<string>(PERSONAL_PROJECT_ID);
  const trimmed = name.trim();
  const duplicate = existingNames.some(
    (existing) => existing.toLowerCase() === trimmed.toLowerCase(),
  );
  const create = useMutation({
    mutationFn: () => sdk.threadSections.create({ name: SPACE + trimmed }),
    onSuccess(section) {
      applySidebarSectionCreateResult({ queryClient, section });
      onCreated({ id: section.id, projectId, goal: goal.trim() });
      setName("");
      setGoal("");
      onOpenChange(false);
    },
  });
  const canCreate = trimmed.length > 0 && !duplicate && !create.isPending;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (isNonImeKey(event, "Escape")) onOpenChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onOpenChange, open]);

  if (!open) return null;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bop-create-space-title"
      className="fixed inset-0 z-50 flex flex-col bg-background text-foreground"
    >
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-foreground/10 pl-24 pr-4 text-[14px]">
        <button
          type="button"
          aria-label="Back"
          className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
          onClick={() => onOpenChange(false)}
        >
          <Icon name="ArrowLeft" className="size-4" />
        </button>
        <span className="text-muted-foreground">Spaces</span>
        <span className="text-muted-foreground">/</span>
        <span className="font-medium">Create</span>
        <button
          type="button"
          aria-label="Close"
          className="ml-auto grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
          onClick={() => onOpenChange(false)}
        >
          <Icon name="X" className="size-4" />
        </button>
      </header>
      <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[2fr_3fr]">
        <section className="px-10 py-12 lg:border-r lg:border-foreground/10">
          <h1
            id="bop-create-space-title"
            className="text-[17px] font-semibold tracking-tight"
          >
            What's this Space for?
          </h1>
          <p className="mt-2 max-w-72 text-[15px] leading-relaxed text-muted-foreground">
            Give it a name and say what the work is for. You can change any of
            it later.
          </p>
        </section>
        <section className="bg-muted/40 px-6 py-12 lg:px-14 lg:py-20">
          <form
            className="mx-auto max-w-2xl rounded-2xl border border-foreground/10 bg-background px-6 py-2 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-18px_rgb(0_0_0/0.18)]"
            onSubmit={(event) => {
              event.preventDefault();
              if (canCreate) create.mutate();
            }}
          >
            <Row
              label="Name"
              help="Shown in the sidebar and at the top of the Space."
              htmlFor="bop-space-name"
            >
              <input
                id="bop-space-name"
                autoFocus
                className={FIELD}
                value={name}
                maxLength={70}
                onChange={(event) => setName(event.target.value)}
              />
              {duplicate ? (
                <p role="alert" className="mt-1.5 text-[13px] text-destructive">
                  That space already exists.
                </p>
              ) : null}
            </Row>
            <Row
              label="Goal"
              optional
              help="What the work here is for. The space's agent keeps its threads directed toward it."
              htmlFor="bop-space-goal"
            >
              <textarea
                id="bop-space-goal"
                className={FIELD + " min-h-28 resize-y"}
                value={goal}
                onChange={(event) => setGoal(event.target.value)}
                onKeyDown={(event) => {
                  if (
                    isNonImeKey(event, "Enter") &&
                    (event.metaKey || event.ctrlKey) &&
                    canCreate
                  ) {
                    event.preventDefault();
                    create.mutate();
                  }
                }}
              />
            </Row>
            <Row
              label="Project"
              optional
              help="The project the Space's threads run in. Without one, they run in a personal folder with no repository."
              htmlFor="bop-space-project"
            >
              <div className="relative">
                <Icon
                  name="Folder"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <select
                  id="bop-space-project"
                  className={FIELD + " appearance-none pl-9"}
                  value={projectId}
                  onChange={(event) => setProjectId(event.target.value)}
                >
                  <option value={PERSONAL_PROJECT_ID}>No Project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
                <Icon
                  name="ChevronDown"
                  className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
              </div>
            </Row>
            {create.isError ? (
              <p role="alert" className="pt-3 text-[13px] text-destructive">
                {create.error.message}
              </p>
            ) : null}
            <div className="flex justify-end py-5">
              <button
                type="submit"
                disabled={!canCreate}
                className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-[14px] font-medium text-background disabled:opacity-40"
              >
                Create Space
                <kbd className="rounded border border-background/30 px-1 font-sans text-[11px]">
                  ↵
                </kbd>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>,
    document.body,
  );
}
