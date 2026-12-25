/** Copy text; resolves to false when the browser refuses. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Permission denied: try the old way below.
  }
  // navigator.clipboard does not exist over plain HTTP, e.g. a phone opening the dev server on the LAN.
  const area = document.createElement('textarea')
  area.value = text
  area.readOnly = true
  area.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'
  document.body.append(area)
  area.focus()
  area.select()
  const ok = document.execCommand('copy')
  area.remove()
  return ok
}
