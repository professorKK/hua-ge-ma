// Preserve spaces. Escape field delimiters before joining the Wi-Fi QR payload.
const escapeField = (value) => value.replace(/[\\;,:"]/g, (ch) => '\\' + ch);
export function wifiText(ssid, password, security) {
  const name = escapeField(ssid);
  return security === 'nopass' ? `WIFI:T:nopass;S:${name};;` : `WIFI:T:WPA;S:${name};P:${escapeField(password)};;`;
}
