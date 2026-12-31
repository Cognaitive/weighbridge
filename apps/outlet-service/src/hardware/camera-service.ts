import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export type PlateReadResult = {
  plate: string | null;
  confidence: number | null;
  source: "mock" | "anpr" | "snapshot-only";
  snapshotFile: string | null;
  capturedAt: string;
  message?: string;
};

let lastSnapshotFile: string | null = null;
let mockPlateIndex = 0;
const MOCK_PLATES = ["DL01AB1234", "HR26BK5678", "UP32CT9012"];

function useMock(): boolean {
  return process.env.USE_MOCK_ANPR !== "false" && !process.env.ANPR_URL;
}

function snapshotDir(): string {
  return process.env.SNAPSHOT_DIR ?? path.join(process.cwd(), "data", "snapshots");
}

export function cameraStatus() {
  return {
    useMockAnpr: useMock(),
    snapshotUrlConfigured: Boolean(process.env.CAMERA_SNAPSHOT_URL),
    anprUrl: process.env.ANPR_URL ?? null,
    lastSnapshot: lastSnapshotFile,
    mockPlate: process.env.MOCK_ANPR_PLATE ?? null,
  };
}

export function lastSnapshotPath(): string | null {
  if (!lastSnapshotFile) return null;
  return path.join(snapshotDir(), lastSnapshotFile);
}

async function fetchSnapshotBytes(): Promise<Buffer | null> {
  const url = process.env.CAMERA_SNAPSHOT_URL;
  if (!url) return null;

  const headers: Record<string, string> = {};
  const auth = process.env.CAMERA_SNAPSHOT_AUTH;
  if (auth?.includes(":")) {
    headers.Authorization = `Basic ${Buffer.from(auth).toString("base64")}`;
  }

  const timeout = Number(process.env.CAMERA_TIMEOUT_MS ?? 10_000);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, { headers, signal: ctrl.signal });
    if (!res.ok) throw new Error(`Snapshot HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 100) throw new Error("Snapshot too small");
    return buf;
  } finally {
    clearTimeout(timer);
  }
}

async function saveSnapshot(jpeg: Buffer): Promise<string> {
  const dir = snapshotDir();
  await mkdir(dir, { recursive: true });
  const name = `cap-${Date.now()}.jpg`;
  await writeFile(path.join(dir, name), jpeg);
  lastSnapshotFile = name;
  return name;
}

async function runAnpr(jpeg: Buffer): Promise<{ plate: string; confidence: number } | null> {
  const anprUrl = process.env.ANPR_URL;
  if (anprUrl) {
    const timeout = Number(process.env.ANPR_TIMEOUT_MS ?? 12_000);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(anprUrl, {
        method: "POST",
        headers: { "Content-Type": "image/jpeg" },
        body: new Uint8Array(jpeg),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`ANPR HTTP ${res.status}`);
      const j = (await res.json()) as { plate?: string; vehicleNo?: string; confidence?: number };
      const plate = (j.plate ?? j.vehicleNo ?? "").trim().toUpperCase();
      if (!plate) return null;
      return { plate, confidence: typeof j.confidence === "number" ? j.confidence : 0.9 };
    } finally {
      clearTimeout(timer);
    }
  }

  if (useMock()) {
    const fixed = process.env.MOCK_ANPR_PLATE?.trim().toUpperCase();
    if (fixed) return { plate: fixed, confidence: 0.95 };
    const plate = MOCK_PLATES[mockPlateIndex % MOCK_PLATES.length];
    mockPlateIndex += 1;
    return { plate, confidence: 0.88 };
  }

  return null;
}

/** Pull snapshot (if configured), run ANPR (or mock), save image on disk. */
export async function readPlateFromCamera(): Promise<PlateReadResult> {
  const capturedAt = new Date().toISOString();
  let snapshotFile: string | null = null;
  let jpeg: Buffer | null = null;

  try {
    jpeg = await fetchSnapshotBytes();
    if (jpeg) snapshotFile = await saveSnapshot(jpeg);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Snapshot failed";
    if (!useMock() && !process.env.CAMERA_SNAPSHOT_URL) {
      return {
        plate: null,
        confidence: null,
        source: "snapshot-only",
        snapshotFile: null,
        capturedAt,
        message: "Set CAMERA_SNAPSHOT_URL or USE_MOCK_ANPR=true",
      };
    }
    if (!useMock()) {
      return {
        plate: null,
        confidence: null,
        source: "snapshot-only",
        snapshotFile,
        capturedAt,
        message: msg,
      };
    }
  }

  if (!jpeg && useMock()) {
    jpeg = Buffer.from(
      "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAn/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCwAA//2Q==",
      "base64",
    );
    snapshotFile = await saveSnapshot(jpeg);
  }

  if (!jpeg) {
    return {
      plate: null,
      confidence: null,
      source: "snapshot-only",
      snapshotFile,
      capturedAt,
      message: "No image captured",
    };
  }

  try {
    const anpr = await runAnpr(jpeg);
    if (!anpr) {
      return {
        plate: null,
        confidence: null,
        source: "snapshot-only",
        snapshotFile,
        capturedAt,
        message: "Image saved; enter plate manually or set ANPR_URL",
      };
    }
    return {
      plate: anpr.plate,
      confidence: anpr.confidence,
      source: process.env.ANPR_URL ? "anpr" : "mock",
      snapshotFile,
      capturedAt,
    };
  } catch (e) {
    return {
      plate: null,
      confidence: null,
      source: "snapshot-only",
      snapshotFile,
      capturedAt,
      message: e instanceof Error ? e.message : "ANPR failed",
    };
  }
}