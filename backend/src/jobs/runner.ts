import { logger } from "../lib/logger";
import { purgeDeletedMembers } from "../modules/admin/members";
import { sendClassReminders } from "./classReminders";
import { expireSubscriptions } from "./expireSubscriptions";
import { sendRenewalReminders } from "./renewalReminders";

export type JobSummary = {
  startedAt: string;
  finishedAt: string;
  expired: number;
  renewalReminders: number;
  classReminders: number;
  purgedDeletedMembers: number;
  failedJobs: string[];
};

/** Runs every job. One failing job never stops the others. Safe to run as often as you like. */
export async function runAllJobs(): Promise<JobSummary> {
  const startedAt = new Date().toISOString();
  const summary: JobSummary = {
    startedAt,
    finishedAt: startedAt,
    expired: 0,
    renewalReminders: 0,
    classReminders: 0,
    purgedDeletedMembers: 0,
    failedJobs: [],
  };

  try {
    summary.expired = await expireSubscriptions();
  } catch (err) {
    logger.error("Job failed: expireSubscriptions", err);
    summary.failedJobs.push("expireSubscriptions");
  }

  try {
    summary.renewalReminders = await sendRenewalReminders();
  } catch (err) {
    logger.error("Job failed: sendRenewalReminders", err);
    summary.failedJobs.push("sendRenewalReminders");
  }

  try {
    summary.classReminders = await sendClassReminders();
  } catch (err) {
    logger.error("Job failed: sendClassReminders", err);
    summary.failedJobs.push("sendClassReminders");
  }

  try {
    summary.purgedDeletedMembers = await purgeDeletedMembers();
  } catch (err) {
    logger.error("Job failed: purgeDeletedMembers", err);
    summary.failedJobs.push("purgeDeletedMembers");
  }

  summary.finishedAt = new Date().toISOString();
  return summary;
}
