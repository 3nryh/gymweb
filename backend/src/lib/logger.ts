type Level = "debug" | "info" | "warn" | "error";

const levels: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const minLevel: Level = typeof process !== "undefined" && process.env.NODE_ENV === "production" ? "info" : "debug";

function serializeMeta(meta: unknown): unknown {
  if (meta instanceof Error) {
    const record = meta as unknown as Record<string, unknown>;
    return {
      name: meta.name,
      message: meta.message,
      stack: meta.stack,
      code: record.code,
      responseCode: record.responseCode,
      response: record.response,
      command: record.command,
    };
  }
  return meta;
}

function log(level: Level, message: string, meta?: unknown) {
  if (levels[level] < levels[minLevel]) return;
  const time = new Date().toISOString();

  if (typeof process !== "undefined" && process.env.NODE_ENV === "production") {
    console.log(JSON.stringify({ time, level, message, meta: serializeMeta(meta) }));
    return;
  }

  const line = `${time} ${level.toUpperCase().padEnd(5)} ${message}`;
  const out = level === "error" ? console.error : level === "warn" ? console.warn : console.log;
  if (meta === undefined) out(line);
  else out(line, meta);
}

export const logger = {
  debug: (message: string, meta?: unknown) => log("debug", message, meta),
  info: (message: string, meta?: unknown) => log("info", message, meta),
  warn: (message: string, meta?: unknown) => log("warn", message, meta),
  error: (message: string, meta?: unknown) => log("error", message, meta),
};
