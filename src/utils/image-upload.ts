/** Decode image-picker base64 data without reading native content:// or file:// URIs. */
export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const normalized = base64.replace(/^data:[^,]*;base64,/, "").replace(/\s/g, "");
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const outputLength = Math.floor((normalized.length * 3) / 4) -
    (normalized.endsWith("==") ? 2 : normalized.endsWith("=") ? 1 : 0);
  const bytes = new Uint8Array(outputLength);
  let outputIndex = 0;
  for (let index = 0; index < normalized.length; index += 4) {
    const a = alphabet.indexOf(normalized[index] ?? "");
    const b = alphabet.indexOf(normalized[index + 1] ?? "");
    const c = alphabet.indexOf(normalized[index + 2] ?? "");
    const d = alphabet.indexOf(normalized[index + 3] ?? "");
    if (a < 0 || b < 0 || (c < 0 && normalized[index + 2] !== "=") ||
      (d < 0 && normalized[index + 3] !== "=")) {
      throw new Error("The selected image data is invalid. Please choose it again.");
    }
    const value = (a << 18) | (b << 12) | ((c < 0 ? 0 : c) << 6) | (d < 0 ? 0 : d);
    if (outputIndex < outputLength) bytes[outputIndex++] = (value >> 16) & 0xff;
    if (outputIndex < outputLength) bytes[outputIndex++] = (value >> 8) & 0xff;
    if (outputIndex < outputLength) bytes[outputIndex++] = value & 0xff;
  }
  return bytes.buffer;
}
