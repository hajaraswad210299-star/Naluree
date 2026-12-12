import QRCode from 'qrcode';
import { certificateDate, type Certificate } from '../../data/certificates';
import { icons } from '../../lib/assets';

export const paperSizes = { a4: [841.89, 595.28], letter: [792, 612] } as const;
export type Paper = keyof typeof paperSizes;
export type Format = 'pdf' | 'png';

async function certificateCanvas(certificate: Certificate, paper: Paper, verification: string | null) {
  const canvas = document.createElement('canvas');
  const [width, height] = paperSizes[paper].map((dimension) => Math.round(dimension * 2));
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is unavailable');
  const theme = getComputedStyle(document.documentElement);
  const color = (token: string) => theme.getPropertyValue(token).trim();
  const blue = color('--color-action-primary');
  const muted = color('--color-text-secondary');
  const ink = color('--color-text-primary');
  context.fillStyle = color('--color-bg-surface');
  context.fillRect(0, 0, width, height);
  context.strokeStyle = blue;
  context.lineWidth = 3;
  context.beginPath();
  context.roundRect(44, 44, width - 88, height - 88, 18);
  context.stroke();

  const logo = new Image();
  logo.src = icons.certDetailLogo;
  await Promise.all([logo.decode(), document.fonts.ready]);
  context.drawImage(logo, width / 2 - 46, height * 0.12, 92, 92);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const text = (value: string, x: number, y: number, size: number, fill: string, weight = 400, maxWidth = width - 150) => {
    context.font = `${weight} ${size}px Inter, sans-serif`;
    context.fillStyle = fill;
    context.fillText(value, x, y * height, maxWidth);
  };

  text('CERTIFICATE OF COMPLETION', width / 2, 0.26, 26, muted);
  text('This certifies that', width / 2, 0.34, 26, muted);
  text(certificate.recipient, width / 2, 0.44, 64, ink, 600);
  text('has successfully completed', width / 2, 0.54, 26, muted);
  text(certificate.course.title, width / 2, 0.63, 44, blue, 600);
  const facts = [
    [certificateDate(certificate.issued), 'Date issued'],
    [certificate.course.instructor, 'Lead instructor'],
    [certificate.id, 'Certificate ID'],
  ];
  facts.forEach(([value, label], index) => {
    const x = width * (0.25 + index * 0.25);
    text(value, x, 0.76, 30, ink, 500, width * 0.23);
    text(label, x, 0.81, 24, muted);
  });
  if (verification) {
    const qr = await QRCode.toCanvas(verification, { width: 112, margin: 1 });
    context.drawImage(qr, width - 174, height - 174);
  }
  return canvas;
}

export async function downloadCertificate(certificate: Certificate, format: Format, paper: Paper, verification: string | null) {
  const canvas = await certificateCanvas(certificate, paper, verification);
  let file: Blob;
  if (format === 'pdf') {
    const { PDFDocument } = await import('pdf-lib');
    const document = await PDFDocument.create();
    const [width, height] = paperSizes[paper];
    const page = document.addPage([width, height]);
    const image = await document.embedPng(canvas.toDataURL());
    page.drawImage(image, { x: 0, y: 0, width, height });
    file = new Blob([new Uint8Array(await document.save())], { type: 'application/pdf' });
  } else {
    file = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Image export failed')), 'image/png');
    });
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${certificate.id}.${format}`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

