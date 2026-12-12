export function downloadBlob(blob: Blob, filename: string) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function downloadJsonZip(filename: string, data: unknown) {
  downloadTextZip(filename, { 'naluree-data.json': JSON.stringify(data, null, 2) });
}

export function downloadTextZip(filename: string, files: Record<string, string>) {
  const encoder = new TextEncoder();
  const entries = Object.entries(files).map(([filename, text]) => {
    const name = encoder.encode(filename);
    const body = encoder.encode(text);
    let checksum = 0xffffffff;
    for (const byte of body) {
      checksum ^= byte;
      for (let bit = 0; bit < 8; bit++) checksum = (checksum >>> 1) ^ (checksum & 1 ? 0xedb88320 : 0);
    }
    return { name, body, checksum: (checksum ^ 0xffffffff) >>> 0 };
  });
  const central = entries.reduce((length, { name, body }) => length + 30 + name.length + body.length, 0);
  const end = entries.reduce((length, { name }) => length + 46 + name.length, central);
  const archive = new Uint8Array(end + 22);
  const view = new DataView(archive.buffer);
  const short = (offset: number, value: number) => view.setUint16(offset, value, true);
  const long = (offset: number, value: number) => view.setUint32(offset, value, true);
  let local = 0;
  let directory = central;
  for (const { name, body, checksum } of entries) {
    long(local, 0x04034b50);
    short(local + 4, 20);
    long(local + 14, checksum);
    long(local + 18, body.length);
    long(local + 22, body.length);
    short(local + 26, name.length);
    archive.set(name, local + 30);
    archive.set(body, local + 30 + name.length);
    long(directory, 0x02014b50);
    short(directory + 4, 20);
    short(directory + 6, 20);
    long(directory + 16, checksum);
    long(directory + 20, body.length);
    long(directory + 24, body.length);
    short(directory + 28, name.length);
    long(directory + 42, local);
    archive.set(name, directory + 46);
    local += 30 + name.length + body.length;
    directory += 46 + name.length;
  }
  long(end, 0x06054b50);
  short(end + 8, entries.length);
  short(end + 10, entries.length);
  long(end + 12, end - central);
  long(end + 16, central);
  downloadBlob(new Blob([archive], { type: 'application/zip' }), filename);
}

export async function downloadReceiptPdf(id: string, lines: string[]) {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  const page = document.addPage([595, 842]);
  page.drawText('Naluree Academy | Demo receipt', { x: 48, y: 782, size: 22, font: bold, color: rgb(0.14, 0.38, 0.92) });
  lines.forEach((line, index) => page.drawText(line.replace(/[^\u0020-\u007e\u00a0-\u00ff\u2014]/g, '?'), {
    x: 48, y: 730 - index * 29, size: 12, font, maxWidth: 495,
  }));
  const bytes = await document.save();
  downloadBlob(new Blob([Uint8Array.from(bytes)], { type: 'application/pdf' }), `${id}.pdf`);
}
