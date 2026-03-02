import { Inngest } from "inngest";

/**
 * In development, Inngest SDK automatically routes events to the local
 * dev server (http://localhost:8288) — eventKey is not required.
 * In production, eventKey is mandatory for sending events to Inngest Cloud.
 */
const isDev = process.env.NODE_ENV === "development";

export const inngest = new Inngest({
  id: "pod-automation",
  ...(isDev ? {} : { eventKey: process.env.INNGEST_EVENT_KEY }),
});
