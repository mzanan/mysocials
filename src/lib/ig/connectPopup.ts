export const IG_CONNECT_MESSAGE = 'ig-connect'
export const IG_CONNECT_ACK = 'ig-connect-ack'
export const IG_CONNECT_CHANNEL = 'ig-connect'
export const IG_POPUP_COOKIE = 'ig_oauth_popup'
export const IG_CONNECT_PATH = '/api/import/instagram/connect'

const ACK_WAIT_MS = 1500
const CLOSE_WAIT_MS = 300
const CLOSE_HINT = 'You can close this window.'
const ATTEMPT_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export const IG_CONNECT_STATUSES = ['connected', 'declined', 'personal', 'error'] as const
export type IgConnectStatus = (typeof IG_CONNECT_STATUSES)[number]

export function isIgConnectStatus(value: unknown): value is IgConnectStatus {
  return typeof value === 'string' && (IG_CONNECT_STATUSES as readonly string[]).includes(value)
}

export function centeredPopupFeatures(
  width: number,
  height: number,
  win: { screenX: number; screenY: number; outerWidth: number; outerHeight: number },
): string {
  const left = Math.round(win.screenX + (win.outerWidth - width) / 2)
  const top = Math.round(win.screenY + (win.outerHeight - height) / 2)
  return `popup=yes,width=${width},height=${height},left=${left},top=${top}`
}

export function isPopupAttempt(value: unknown): value is string {
  return typeof value === 'string' && ATTEMPT_PATTERN.test(value)
}

export function igConnectAck(attempt: string) {
  return { type: IG_CONNECT_ACK, attempt }
}

export function readIgConnectResult(data: unknown, attempt: string): IgConnectStatus | null {
  if (typeof data !== 'object' || data === null) return null
  const message = data as { type?: unknown; status?: unknown; attempt?: unknown }
  if (message.type !== IG_CONNECT_MESSAGE || message.attempt !== attempt) return null
  return isIgConnectStatus(message.status) ? message.status : null
}

export function popupResultHtml(
  status: IgConnectStatus,
  dashboardPath: string,
  attempt: string,
): string {
  const config = JSON.stringify({
    channel: IG_CONNECT_CHANNEL,
    result: { type: IG_CONNECT_MESSAGE, status, attempt },
    ack: igConnectAck(attempt),
    fallback: `${dashboardPath}?ig=${status}`,
    ackWaitMs: ACK_WAIT_MS,
    closeWaitMs: CLOSE_WAIT_MS,
    closeHint: CLOSE_HINT,
  })
  const script = `(function(){var c=${config};if(!('BroadcastChannel' in window)){window.location.replace(c.fallback);return;}var ch=new BroadcastChannel(c.channel);var acked=false;ch.onmessage=function(e){if(!e.data||e.data.type!==c.ack.type||e.data.attempt!==c.ack.attempt)return;acked=true;ch.close();window.close();setTimeout(function(){document.body.textContent=c.closeHint;},c.closeWaitMs);};ch.postMessage(c.result);setTimeout(function(){if(acked)return;ch.close();window.location.replace(c.fallback);},c.ackWaitMs);})();`
  return `<!doctype html><html><head><meta charset="utf-8"><title>Instagram</title><style>body{font-family:system-ui,sans-serif;padding:2rem;text-align:center}</style></head><body><script>${script}</script></body></html>`
}
