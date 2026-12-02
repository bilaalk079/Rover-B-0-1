export type DriveMode = 'manual' | 'automatic';
export type DriveCommand = 'forward' | 'backward' | 'left' | 'right';
export type RoverCommand = DriveCommand | 'stop';

export const ROVER_NETWORK_NAME = 'B-ROVER-0';
export const ROVER_HOST = '192.168.4.1';
const ROVER_BASE_URL = `http://${ROVER_HOST}`;
const REQUEST_TIMEOUT_MS = 900;

async function fetchRover(path: string, timeoutMs: number, init?: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(`${ROVER_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

export async function checkRoverConnection(timeoutMs: number) {
  const response = await fetchRover('/check-connection', timeoutMs);
  if (!response.ok) {
    throw new Error(`Rover returned HTTP ${response.status}.`);
  }

  const payload: unknown = await response.json();
  if (!isConnectionResponse(payload)) {
    throw new Error('The rover returned an unexpected connection response.');
  }
}

export async function sendRoverCommand(command: RoverCommand) {
  const response = await fetchRover('/api/data', REQUEST_TIMEOUT_MS, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `plain=${encodeURIComponent(command)}`,
  });
  const responseBody = await response.text();
  if (!response.ok) {
    throw new RoverHttpError(response.status, responseBody);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(responseBody);
  } catch {
    throw new Error('The rover returned an invalid JSON command response.');
  }
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('status' in payload) ||
    payload.status !== 'success'
  ) {
    throw new Error('The rover did not confirm the command.');
  }
}

export async function sendDriveMode(mode: DriveMode) {
  const endpoint =
    mode === 'manual' ? '/switch-to-manual' : '/switch-to-automatic';
  const response = await fetchRover(endpoint, REQUEST_TIMEOUT_MS);
  const responseBody = await response.text();
  if (!response.ok) {
    throw new RoverHttpError(response.status, responseBody);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(responseBody);
  } catch {
    throw new Error('The rover returned an invalid JSON mode response.');
  }

  const expectedStatus =
    mode === 'manual'
      ? 'switched to manual mode successfully'
      : 'switched back to automatic mode successfully';
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('status' in payload) ||
    payload.status !== expectedStatus
  ) {
    throw new Error(`The rover did not confirm switching to ${mode} mode.`);
  }
}

export class RoverHttpError extends Error {
  constructor(status: number, responseBody: string) {
    const detail = responseBody ? `: ${responseBody}` : '';
    super(`HTTP ${status}${detail}`);
    this.name = 'RoverHttpError';
  }
}

function isConnectionResponse(
  payload: unknown,
): payload is { success: 'Rover connected successfully' } {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    'success' in payload &&
    payload.success === 'Rover connected successfully'
  );
}

export function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Unknown network error.';
}
