import { SITE_NAME } from '@/config/site.ts';

const WATERMARK_TEXT = SITE_NAME;

/** Télécharge une data URL sans laisser de lien dans le DOM. */
export function downloadDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/** Estimation de poids à partir de la charge utile base64 d'une data URL. */
export function estimateDataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  const payload = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  return Math.floor((payload.length * 3) / 4);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

/** Ajoute un filigrane discret aux exports génériques, jamais aux stickers. */
export async function applyWatermark(
  dataUrl: string,
  format: 'png' | 'jpeg' | 'webp',
  quality: number
): Promise<string> {
  const image = new Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('Image impossible à décorer.'));
    image.src = dataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) return dataUrl;
  context.drawImage(image, 0, 0);
  const size = Math.max(12, Math.round(canvas.width / 60));
  context.font = `600 ${size}px Inter, Arial, sans-serif`;
  context.textAlign = 'right';
  context.textBaseline = 'bottom';
  context.shadowColor = 'rgba(0, 0, 0, 0.65)';
  context.shadowBlur = Math.max(2, Math.round(size / 3));
  context.fillStyle = 'rgba(255, 255, 255, 0.9)';
  context.fillText(WATERMARK_TEXT, canvas.width - size, canvas.height - Math.round(size / 2));
  return canvas.toDataURL(`image/${format}`, Math.max(0.1, Math.min(1, quality)));
}

/** Nom d'export stable : slug du titre, date et heure, extension validée. */
export function downloadFileName(title: string, extension: string): string {
  const slug =
    title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'design';
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  return `${slug}-${stamp}.${extension}`;
}
