import app from "./app";
import { runAllJobs } from "./jobs/runner";

export default {
  fetch: app.fetch,
  scheduled: async (
    _event: any, // eslint-disable-line @typescript-eslint/no-explicit-any
    _env: any, // eslint-disable-line @typescript-eslint/no-explicit-any
    ctx: any, // eslint-disable-line @typescript-eslint/no-explicit-any
  ) => {
    ctx.waitUntil(runAllJobs());
  },
};
