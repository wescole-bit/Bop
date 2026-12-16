import { expect, it } from "vitest";
import { makeThreadListEntry } from "@bb/test-helpers/domain-fixtures";
import {
  makeSidebarBootstrapResponse,
  makeProjectWithThreadsResponse,
} from "@/test/fixtures/projects";
import { bopModel, SPACE_GREETING, spaceRequest } from "./bop";

const section = { id: "s", name: "✦ Launch", createdAt: 1, updatedAt: 1 };
function model(...threads: ReturnType<typeof makeThreadListEntry>[]) {
  return bopModel(
    makeSidebarBootstrapResponse({
      sections: [section, { ...section, id: "x", name: "Other" }],
      projects: [makeProjectWithThreadsResponse({ threads })],
    }),
  );
}
it("starts a space chat, then links workers and includes only visible members", () => {
  const first = spaceRequest(model().allSpaces[0], "Ship   it");
  expect(first).toEqual({ title: "Space chat · Ship it" });
  const { allSpaces: spaces } = model(
    makeThreadListEntry({
      id: "chat",
      sectionId: "s",
      title: "Space chat · Ship it",
    }),
    makeThreadListEntry({
      id: "worker",
      parentThreadId: "chat",
      sectionId: null,
    }),
    makeThreadListEntry({ id: "hidden", visibility: "hidden", sectionId: "s" }),
    makeThreadListEntry({ id: "other", sectionId: "x" }),
    makeThreadListEntry({ id: "old", sectionId: "s", archivedAt: 5 }),
  );
  expect(spaces).toHaveLength(1);
  expect(spaces[0]?.workers.map((t) => t.id)).toEqual(["worker"]);
  expect(spaceRequest(spaces[0], "Review")).toEqual({
    parentThreadId: "chat",
    parentNotifications: "stuck",
  });
  expect(spaceRequest(undefined, "Other")).toEqual({});
});
it("keeps threads distinct even when they share a workspace", () => {
  const { allSpaces: spaces } = model(
    ...["a", "b"].map((id) =>
      makeThreadListEntry({ id, sectionId: "s", environmentId: "shared" }),
    ),
    makeThreadListEntry({ id: "c", sectionId: "s", environmentId: null }),
  );
  expect(spaces[0]?.workers.map((t) => t.id)).toEqual(["a", "b", "c"]);
});
it("pulls threads that are done or need you into Views and sorts the rest", () => {
  const now = 10 * 24 * 60 * 60 * 1000;
  const hour = 60 * 60 * 1000;
  const read = { lastReadAt: now, latestAttentionAt: now - 2 * hour };
  const data = makeSidebarBootstrapResponse({
    sections: [section],
    projects: [
      makeProjectWithThreadsResponse({
        id: "p",
        name: "grantlink",
        threads: [
          makeThreadListEntry({
            id: "pin",
            projectId: "p",
            pinnedAt: 1,
            ...read,
          }),
          makeThreadListEntry({
            id: "busy",
            projectId: "p",
            status: "active",
            ...read,
          }),
          makeThreadListEntry({
            id: "ask",
            projectId: "p",
            hasPendingInteraction: true,
            ...read,
          }),
          makeThreadListEntry({
            id: "today",
            projectId: "p",
            statusChangedAt: now - 3 * hour,
            ...read,
          }),
          makeThreadListEntry({
            id: "old",
            projectId: "p",
            statusChangedAt: now - 48 * hour,
            ...read,
          }),
          makeThreadListEntry({
            id: "child",
            projectId: "p",
            parentThreadId: "busy",
            status: "active",
          }),
          makeThreadListEntry({ id: "member", projectId: "p", sectionId: "s" }),
          makeThreadListEntry({
            id: "done",
            projectId: "p",
            lastReadAt: now - 2 * hour,
            latestAttentionAt: now - hour,
          }),
          makeThreadListEntry({
            id: "failed",
            projectId: "p",
            status: "error",
            ...read,
          }),
          makeThreadListEntry({
            id: "queued",
            projectId: "p",
            status: "pending",
            queuedWork: "waiting",
            ...read,
          }),
        ],
      }),
    ],
  });
  const m = bopModel(data, now);
  expect(m.pinned.map((t) => t.id)).toEqual(["pin"]);
  expect(m.groups).toEqual([
    expect.objectContaining({
      name: "grantlink",
      threads: [expect.objectContaining({ id: "busy" })],
    }),
  ]);
  expect(m.attention.map((t) => t.id)).toEqual(["ask", "failed", "done"]);
  expect(m.waiting.map((t) => t.id)).toEqual(["queued"]);
  expect(m.recent.map((t) => t.id)).toEqual(["today"]);
  expect(m.older.map((t) => t.id)).toEqual(["old"]);
  expect(m.allSpaces[0]?.workers.map((t) => t.id)).toEqual(["member"]);
});
it("names a space chat after the space when it starts from the greeting", () => {
  expect(spaceRequest(model().allSpaces[0], SPACE_GREETING)).toEqual({
    title: "Space chat · Launch",
  });
});
