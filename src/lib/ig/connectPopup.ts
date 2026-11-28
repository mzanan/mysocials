export const IG_CONNECT_MESSAGE = 'ig-connect'
export const IG_POPUP_COOKIE = 'ig_oauth_popup'
export const IG_CONNECT_PATH = '/api/import/instagram/connect'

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

export function popupResultHtml(status: IgConnectStatus, dashboardPath: string): string {
  const payload = JSON.stringify({ type: IG_CONNECT_MESSAGE, status })
  const fallback = JSON.stringify(`${dashboardPath}?ig=${status}`)
  return `<!doctype html><html><head><meta charset="utf-8"><title>Instagram</title></head><body><script>(function(){var p=${payload};var f=${fallback};if(window.opener&&!window.opener.closed){window.opener.postMessage(p,window.location.origin);window.close();}else{window.location.replace(f);}})();</script></body></html>`
}
