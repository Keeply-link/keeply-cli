import { conf } from "./config.js";

const NPM_REGISTRY_URL = "https://registry.npmjs.org/@keeply-link/cli/latest";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h

async function fetchLatestVersion(): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(NPM_REGISTRY_URL, { signal: controller.signal });
    clearTimeout(timeout);
    const data = (await res.json()) as { version: string };
    return data.version ?? null;
  } catch {
    return null;
  }
}

export function isNewer(latest: string, current: string): boolean {
  const parse = (v: string) => v.split(".").map(Number);
  const [lMaj, lMin, lPatch] = parse(latest);
  const [cMaj, cMin, cPatch] = parse(current);
  if (lMaj !== cMaj) return lMaj > cMaj;
  if (lMin !== cMin) return lMin > cMin;
  return lPatch > cPatch;
}

export async function checkForUpdate(
  currentVersion: string,
): Promise<string | null> {
  try {
    const lastChecked = conf.get("updateLastChecked");
    const cachedVersion = conf.get("updateLatestVersion");
    const now = Date.now();

    let latestVersion: string | null = null;

    if (lastChecked && now - lastChecked < CACHE_TTL_MS && cachedVersion) {
      latestVersion = cachedVersion;
    } else {
      latestVersion = await fetchLatestVersion();
      if (latestVersion) {
        conf.set("updateLastChecked", now);
        conf.set("updateLatestVersion", latestVersion);
      }
    }

    if (latestVersion && isNewer(latestVersion, currentVersion)) {
      return latestVersion;
    }
  } catch {
    // never fail
  }
  return null;
}
