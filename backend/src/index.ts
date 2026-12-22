import app from "./app";
import { runAllJobs } from "./jobs/runner";

export default {
  fetch: app.fetch,
  scheduled: async (_event: any, _env: any, ctx: any) => {
    ctx.waitUntil(runAllJobs());
  },
} as any;
