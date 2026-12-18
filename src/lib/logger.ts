type LogLevel = 'info' | 'warn' | 'error';

function emit(level: LogLevel, event: string, meta?: Record<string, unknown>): void {
  const payload = {
    level,
    event,
    ts: new Date().toISOString(),
    ...(meta ?? {}),
  };

  const line = JSON.stringify(payload);
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

export function logInfo(event: string, meta?: Record<string, unknown>): void {
  emit('info', event, meta);
}

export function logWarn(event: string, meta?: Record<string, unknown>): void {
  emit('warn', event, meta);
}

export function logError(event: string, meta?: Record<string, unknown>): void {
  emit('error', event, meta);
}
