/**
 * Copies text to clipboard, falling back cleanly when accessed over
 * non-HTTPS LAN URLs (e.g. http://192.168.x.x:5174) where navigator.clipboard is unavailable.
 */
export async function copyTextSafe(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
}
