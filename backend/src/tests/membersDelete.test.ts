import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { session as sessionTable, user } from "../db/schema";
import app from "../app";
import { createMembers, newRunId, cleanup } from "./helpers";

type DeleteResponse = { deleted: boolean };
type MemberRow = { id: string };
type MembersListResponse = { data: MemberRow[] };

describe("admin member delete / restore / purge", () => {
  const runId = newRunId();
  const adminId = `admin-${runId}`;
  let memberId: string;
  let adminToken: string;

  beforeAll(async () => {
    await db.insert(user).values({
      id: adminId,
      name: "Test Admin",
      email: `admin-${runId}@test.local`,
      emailVerified: true,
      role: "admin",
    });
    [memberId] = await createMembers(runId, 1);

    await db.insert(sessionTable).values({
      id: `sess-${runId}`,
      token: `admin-token-${runId}`,
      userId: adminId,
      expiresAt: new Date(Date.now() + 86400000),
    });
    adminToken = `Bearer admin-token-${runId}`;
  });

  afterAll(async () => {
    await cleanup({ userIds: [adminId, memberId] });
  });

  it("soft-deletes a member (suspended + deletedAt) and excludes it from the list", async () => {
    const del = await app.request(`/v1/admin/members/${memberId}`, {
      method: "DELETE",
      headers: { Authorization: adminToken },
    });
    expect(del.status).toBe(200);
    const body = (await del.json()) as DeleteResponse;
    expect(body.deleted).toBe(true);

    const [target] = await db.select().from(user).where(eq(user.id, memberId));
    expect(target.status).toBe("suspended");
    expect(target.deletedAt).not.toBeNull();

    const list = await app.request("/v1/admin/members", {
      headers: { Authorization: adminToken },
    });
    expect(list.status).toBe(200);
    const json = (await list.json()) as MembersListResponse;
    expect(json.data.some((m) => m.id === memberId)).toBe(false);

    const listWithDeleted = await app.request("/v1/admin/members?includeDeleted=true", {
      headers: { Authorization: adminToken },
    });
    const json2 = (await listWithDeleted.json()) as MembersListResponse;
    expect(json2.data.some((m) => m.id === memberId)).toBe(true);
  });

  it("restores a soft-deleted member back to active and visible", async () => {
    await app.request(`/v1/admin/members/${memberId}`, {
      method: "DELETE",
      headers: { Authorization: adminToken },
    });
    const res = await app.request(`/v1/admin/members/${memberId}/restore`, {
      method: "POST",
      headers: { Authorization: adminToken },
    });
    expect(res.status).toBe(200);

    const [target] = await db.select().from(user).where(eq(user.id, memberId));
    expect(target.status).toBe("active");
    expect(target.deletedAt).toBeNull();
  });

  it("purges a member deleted more than the window ago", async () => {
    await db
      .update(user)
      .set({ status: "suspended", deletedAt: new Date(Date.now() - 10 * 86400000) })
      .where(eq(user.id, memberId));

    const { purgeDeletedMembers } = await import("../modules/admin/members");
    const purged = await purgeDeletedMembers(3);
    expect(purged).toBeGreaterThanOrEqual(1);

    const [gone] = await db.select().from(user).where(eq(user.id, memberId));
    expect(gone).toBeUndefined();
  });
});
