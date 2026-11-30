/** Compatible with browsers that support Web Crypto before randomUUID was added. */
export function randomRecordId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}
