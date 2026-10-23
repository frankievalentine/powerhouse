import {
  AUTO_MODEL,
  BACKUP_ROUTERS,
  type BackupRouterId,
  DEFAULT_BACKUP_ROUTER,
  isRepoSlug,
  type OrgSettings,
  SETTINGS_LIMITS,
} from "../shared";
import { z } from "zod";
import { DEFAULT_ROLE_ID, hostList, modelId } from "./roles";
import { isTimeZone } from "./schedule-rules";

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function defaultSettings(orgId: string): OrgSettings {
  return {
    approveBrowserActions: false,
    autoRoute: true,
    blockedHosts: [],
    companyProfile: "",
    conciseAnswers: true,
    dailyBudgetUsd: 0,
    fallbackRoleId: DEFAULT_ROLE_ID,
    historyLimit: 50,
    jobModel: AUTO_MODEL,
    mcpServer: false,
    voice: false,
    maxConcurrentJobs: 10,
    maxSteps: 8,
    orgName: orgId,
    routerModel: DEFAULT_BACKUP_ROUTER,
    timeZone: "",
    website: "",
    repository: "",
  };
}

const { historyLimit, maxConcurrentJobs, maxSteps } = SETTINGS_LIMITS;

/** Every field is optional so the client can save one section at a time. */
export const settingsInput = z
  .object({
    approveBrowserActions: z.boolean(),
    autoRoute: z.boolean(),
    blockedHosts: hostList(SETTINGS_LIMITS.blockedHosts),
    companyProfile: z.string().trim().max(SETTINGS_LIMITS.companyProfile),
    conciseAnswers: z.boolean(),
    mcpServer: z.boolean(),
    voice: z.boolean(),
    dailyBudgetUsd: z.number().min(SETTINGS_LIMITS.dailyBudgetUsd.min).max(SETTINGS_LIMITS.dailyBudgetUsd.max),
    fallbackRoleId: z.string().min(1),
    historyLimit: z.number().int().min(historyLimit.min).max(historyLimit.max),
    jobModel: z.union([modelId, z.literal(AUTO_MODEL)]),
    maxConcurrentJobs: z.number().int().min(maxConcurrentJobs.min).max(maxConcurrentJobs.max),
    maxSteps: z.number().int().min(maxSteps.min).max(maxSteps.max),
    orgName: z.string().trim().min(1).max(SETTINGS_LIMITS.orgName),
    routerModel: z.enum(BACKUP_ROUTERS.map((m) => m.id) as [BackupRouterId, ...BackupRouterId[]], { message: "Pick a decision model" }),
    timeZone: z.string().refine((value) => value === "" || isTimeZone(value), "Not a known time zone"),
    website: z
      .string()
      .trim()
      .max(SETTINGS_LIMITS.website)
      .transform((value) => (value && !/^https?:\/\//i.test(value) ? `https://${value}` : value))
      .refine((value) => value === "" || isHttpsUrl(value), "Enter a web address such as https://example.com"),
    repository: z
      .string()
      .trim()
      .transform((value) => value.replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$|\/$/, ""))
      .refine((value) => value === "" || isRepoSlug(value), "Enter the repository as owner/name"),
  })
  .partial();

export type SettingsInput = z.input<typeof settingsInput>;

/** Settings labels as the Settings sheet shows them, for validation messages. */
export const SETTINGS_LABELS: Record<string, string> = {
  approveBrowserActions: "Ask before browser actions",
  autoRoute: "Automatic routing",
  blockedHosts: "Blocked sites",
  companyProfile: "Company profile",
  conciseAnswers: "Concise answers",
  mcpServer: "MCP server",
  voice: "Voice",
  dailyBudgetUsd: "Daily budget",
  fallbackRoleId: "Fallback role",
  historyLimit: "History size",
  jobModel: "Job model",
  maxConcurrentJobs: "Concurrent jobs",
  maxSteps: "Steps per turn",
  orgName: "Organization name",
  website: "Website",
  repository: "GitHub repository",
  routerModel: "Backup router model",
  timeZone: "Time zone",
};
