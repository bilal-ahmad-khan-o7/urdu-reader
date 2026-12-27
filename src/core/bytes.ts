/** The contents of a data: address. (fetch() would be stopped by our own security policy.) */
export function bytesOf(address: string): Uint8Array<ArrayBuffer> {
  const text = atob(address.slice(address.indexOf(',') + 1)), bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return bytes;
}
export const bitmapOf = (address: string): Promise<ImageBitmap> => createImageBitmap(new Blob([bytesOf(address)]));
