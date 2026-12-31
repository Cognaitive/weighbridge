import { isWeightStable, DEFAULT_STABILITY } from "@weighbridge/domain-ticket";

export type LiveWeight = {
  kg: number | null;
  stable: boolean;
  source: "mock" | "serial";
  port?: string;
};

const readings: number[] = [];
let mockBase = 15240;
let mockTick = 0;
let currentKg = 15240;
let mockTimer: ReturnType<typeof setInterval> | null = null;
let serialKg: number | null = null;
let serialPortLabel: string | undefined;

function pushReading(kg: number) {
  readings.push(kg);
  if (readings.length > 20) readings.shift();
}

export function setMockBase(kg: number) {
  mockBase = kg;
}

function tickMock() {
  mockTick += 1;
  const noise = mockTick < 8 ? Math.sin(mockTick) * 25 : Math.sin(mockTick * 0.3) * 2;
  currentKg = Math.round(mockBase + noise);
  pushReading(currentKg);
}

export function startScaleService(): void {
  if (mockTimer) return;
  tickMock();
  mockTimer = setInterval(tickMock, 500);

  if (process.env.USE_MOCK_SCALE === "false" && process.env.SCALE_PORT) {
    void openSerial(process.env.SCALE_PORT, Number(process.env.SCALE_BAUD ?? 9600));
  }
}

export function getLiveWeight(): LiveWeight {
  const kg = process.env.USE_MOCK_SCALE !== "false" ? currentKg : serialKg ?? currentKg;
  const stable =
    readings.length >= DEFAULT_STABILITY.minReadings
      ? isWeightStable(readings, DEFAULT_STABILITY)
      : false;
  return {
    kg,
    stable,
    source:
      process.env.USE_MOCK_SCALE !== "false" ? "mock" : serialKg != null ? "serial" : "mock",
    port: serialPortLabel ?? process.env.SCALE_PORT,
  };
}

export function pushJumboDisplay(kg: number): void {
  const port = process.env.JUMBO_PORT;
  if (!port) return;
  console.log(`[jumbo ${port}] ${kg} kg`);
}

async function openSerial(portPath: string, baudRate: number) {
  try {
    const { SerialPort } = await import("serialport");
    const { ReadlineParser } = await import("@serialport/parser-readline");
    const port = new SerialPort({ path: portPath, baudRate, autoOpen: true });
    const parser = port.pipe(new ReadlineParser({ delimiter: "\r\n" }));
    serialPortLabel = portPath;
    parser.on("data", (line: string) => {
      const m = line.match(/(\d+(?:\.\d+)?)/);
      if (m) {
        serialKg = Math.round(Number(m[1]));
        pushReading(serialKg);
        pushJumboDisplay(serialKg);
      }
    });
    port.on("error", (err) => console.error("[scale]", err.message));
    console.log(`[scale] listening on ${portPath} @ ${baudRate}`);
  } catch (e) {
    console.error("[scale] serial open failed, using mock:", e);
  }
}

export function scaleStatus() {
  return {
    mockBaseKg: mockBase,
    useMock: process.env.USE_MOCK_SCALE !== "false",
    scalePort: process.env.SCALE_PORT ?? null,
    jumboPort: process.env.JUMBO_PORT ?? null,
    last: getLiveWeight(),
  };
}