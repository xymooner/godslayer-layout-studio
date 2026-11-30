// Store one small, already self-contained HTML file in a portable ZIP.
export function makeOfflineZip(htmlBytes) {
  const filename = Uint8Array.from('index.html', char => char.charCodeAt(0));
  let crc = 0xffffffff;
  for (const byte of htmlBytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
  }
  crc = (crc ^ 0xffffffff) >>> 0;

  const dataOffset = 30 + filename.length;
  const directoryOffset = dataOffset + htmlBytes.length;
  const directorySize = 46 + filename.length;
  const endOffset = directoryOffset + directorySize;
  const zip = new Uint8Array(endOffset + 22);
  const fields = new DataView(zip.buffer);
  const u16 = (offset, value) => fields.setUint16(offset, value, true);
  const u32 = (offset, value) => fields.setUint32(offset, value, true);

  // The shared portion of both headers uses STORE and a reproducible DOS date.
  function fileHeader(offset) {
    u16(offset, 10);
    u16(offset + 8, 0x21); // 1980-01-01
    u32(offset + 10, crc);
    u32(offset + 14, htmlBytes.length);
    u32(offset + 18, htmlBytes.length);
    u16(offset + 22, filename.length);
  }

  u32(0, 0x04034b50);
  fileHeader(4);
  zip.set(filename, 30);
  zip.set(htmlBytes, dataOffset);

  u32(directoryOffset, 0x02014b50);
  u16(directoryOffset + 4, 20);
  fileHeader(directoryOffset + 6);
  zip.set(filename, directoryOffset + 46);

  u32(endOffset, 0x06054b50);
  u16(endOffset + 8, 1);
  u16(endOffset + 10, 1);
  u32(endOffset + 12, directorySize);
  u32(endOffset + 16, directoryOffset);
  return zip;
}
