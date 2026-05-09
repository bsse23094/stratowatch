// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Logger
// Simple console logger with timestamps
// ═══════════════════════════════════════════════════════════

const COLORS = {
  reset: '\x1b[0m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  dim: '\x1b[2m',
};

function ts(): string {
  return new Date().toISOString().slice(11, 23);
}

export const logger = {
  info: (msg: string, ...args: unknown[]) =>
    console.log(`${COLORS.dim}[${ts()}]${COLORS.reset} ${COLORS.cyan}INFO${COLORS.reset}  ${msg}`, ...args),
  warn: (msg: string, ...args: unknown[]) =>
    console.log(`${COLORS.dim}[${ts()}]${COLORS.reset} ${COLORS.yellow}WARN${COLORS.reset}  ${msg}`, ...args),
  error: (msg: string, ...args: unknown[]) =>
    console.log(`${COLORS.dim}[${ts()}]${COLORS.reset} ${COLORS.red}ERROR${COLORS.reset} ${msg}`, ...args),
  ok: (msg: string, ...args: unknown[]) =>
    console.log(`${COLORS.dim}[${ts()}]${COLORS.reset} ${COLORS.green}OK${COLORS.reset}    ${msg}`, ...args),
};
