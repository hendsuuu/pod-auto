import { serve } from "inngest/next";
import { inngest } from "@/workflows/inngest.client";
import {
  generateConceptsWorkflow,
  composePrintFilesWorkflow,
} from "@/workflows/generation";
import { renderMockupsWorkflow } from "@/workflows/mockup";
import {
  buildListingDraftWorkflow,
  publishListingWorkflow,
} from "@/workflows/publish";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    generateConceptsWorkflow,
    composePrintFilesWorkflow,
    renderMockupsWorkflow,
    buildListingDraftWorkflow,
    publishListingWorkflow,
  ],
});
