import childThreads from "@/core-contributions/child-threads";
import parentThread from "@/core-contributions/parent-thread";
import space from "@/core-contributions/space";
import { collectCoreContributionSlots } from "@/lib/core-contributions";

export const CORE_THREAD_CONTEXT_ITEMS = [
  space,
  parentThread,
  childThreads,
].flatMap((definition) =>
  collectCoreContributionSlots(definition, "threadContextItems"),
);
