import { describe, expect, test } from "bun:test";
import { BACKUP_ROUTERS, DEFAULT_BACKUP_ROUTER, PRIMARY_ROUTER } from "../shared";
import { defaultSettings, settingsInput } from "./settings";

describe("routerModel", () => {
  test("the backup router is a decision model other than the primary", () => {
    expect(defaultSettings("org").routerModel).toBe(DEFAULT_BACKUP_ROUTER);
    expect(BACKUP_ROUTERS.map((m) => m.id)).not.toContain(PRIMARY_ROUTER);
    for (const { id } of BACKUP_ROUTERS) {
      expect(settingsInput.safeParse({ routerModel: id }).success).toBe(true);
    }
  });

  test("refuses chat models and the primary router", () => {
    expect(settingsInput.safeParse({ routerModel: "@cf/moonshotai/kimi-k2.7-code" }).success).toBe(false);
    expect(settingsInput.safeParse({ routerModel: PRIMARY_ROUTER }).success).toBe(false);
  });
});
