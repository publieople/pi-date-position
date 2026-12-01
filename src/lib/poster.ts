import { formatCn, formatDot, toDateKey, todayParts } from './date';
import { formatNumber } from './format';
import type { DateParts, Reading } from './types';
import type { Theme } from './theme';

export interface PosterInput {
  date: DateParts;
  reading: Reading;
  digits: string | null;
  start: number | null;
  url: string;
  theme: Theme;
  generatedAt?: DateParts;
}

export interface PosterPalette {
  paper: string;
  ink: string;
  muted: string;
  vermilion: string;
  line: string;
  ribbonBg: string;
  ribbonText: string;
  ribbonTarget: string;
}

export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1440;
const SERIF = '"Fraunces Variable", Georgia, "Times New Roman", serif';
const MONO = '"IBM Plex Mono", "SFMono-Regular", Consolas, monospace';
const SANS = '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif';

export function posterPalette(theme: Theme): PosterPalette {
  if (theme === 'dark') {
    return {
      paper: '#0f1115',
      ink: '#ede7da',
      muted: '#9aa0aa',
      vermilion: '#e0654c',
      line: 'rgba(237, 231, 218, 0.18)',
      ribbonBg: '#191d24',
      ribbonText: '#ede7da',
      ribbonTarget: '#f07a60',
    };
  }
  return {
    paper: '#f4f0e6',
    ink: '#14161c',
    muted: '#5a5e68',
    vermilion: '#c4442c',
    line: 'rgba(20, 22, 28, 0.14)',
    ribbonBg: '#14161c',
    ribbonText: '#f4f0e6',
    ribbonTarget: '#e0654c',
  };
}

export function slicePosterRibbon(
  position: number,
  digits: string,
  start: number,
  maxLength: number = 30,
): { ribbonStart: number; ribbon: string } | null {
  if (!digits.length || position < start || position >= start + digits.length) {
    return null;
  }
  const end = start + digits.length - 1;
  let ribbonStart = Math.max(start, position - 8);
  if (ribbonStart + maxLength - 1 > end) {
    ribbonStart = Math.max(start, end - maxLength + 1);
  }
  const offset = ribbonStart - start;
  const ribbon = digits.slice(offset, offset + maxLength);
  if (!ribbon.length) {
    return null;
  }
  return { ribbonStart: ribbonStart, ribbon: ribbon };
}

function font(weight: string, size: number, family: string): string {
  return weight + ' ' + size + 'px ' + family;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function truncate(value: string, max: number): string {
  return value.length <= max ? value : value.slice(0, max - 1) + '…';
}

export async function loadPosterFonts(): Promise<void> {
  if (!document.fonts) {
    return;
  }
  await Promise.all([
    document.fonts.load(font('600', 160, SERIF)),
    document.fonts.load(font('italic 500', 30, SERIF)),
    document.fonts.load(font('500', 30, MONO)),
  ]);
  await document.fonts.ready;
}

function drawRibbon(
  ctx: CanvasRenderingContext2D,
  reading: Reading,
  digits: string | null,
  start: number | null,
  palette: PosterPalette,
) {
  const position = reading.position;
  if (position === null) {
    return;
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = palette.muted;
  ctx.font = font('500', 15, MONO);
  ctx.fillText('IN CONTEXT', 80, 764);

  const sliced = digits !== null && start !== null ? slicePosterRibbon(position, digits, start, 30) : null;
  if (!sliced) {
    ctx.fillStyle = palette.ink;
    ctx.font = font('500', 42, MONO);
    ctx.fillText(reading.encoded, 80, 830);
    ctx.fillStyle = palette.muted;
    ctx.font = font('500', 18, SANS);
    ctx.fillText('数字带在离线时也能生成；联网后可在网页上复核。', 80, 870);
    return;
  }

  const { ribbonStart, ribbon } = sliced;
  ctx.fillStyle = palette.ribbonBg;
  roundedRect(ctx, 80, 780, 920, 196, 8);
  ctx.fill();

  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 1;
  roundedRect(ctx, 80.5, 780.5, 919, 195, 8);
  ctx.stroke();

  ctx.font = font('500', 30, MONO);
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 10; column += 1) {
      const index = row * 10 + column;
      const digit = ribbon[index];
      if (!digit) {
        continue;
      }
      const absolute = ribbonStart + index;
      const isTarget = absolute >= position && absolute < position + reading.encoded.length;
      ctx.fillStyle = isTarget ? palette.ribbonTarget : palette.ribbonText;
      const x = 108 + column * 86;
      const y = 832 + row * 48;
      ctx.fillText(digit, x, y);
      if (isTarget) {
        ctx.fillStyle = palette.ribbonTarget;
        ctx.fillRect(x, y + 8, 32, 3);
      }
    }
  }

  const ribbonEnd = ribbonStart + ribbon.length - 1;
  ctx.fillStyle = palette.muted;
  ctx.font = font('500', 14, MONO);
  ctx.textAlign = 'left';
  ctx.fillText('π · ' + formatNumber(ribbonStart) + ' — ' + formatNumber(ribbonEnd), 80, 1014);
}

function drawPoster(ctx: CanvasRenderingContext2D, input: PosterInput) {
  const { date, reading, theme } = input;
  const generatedAt = input.generatedAt ?? todayParts();
  const palette = posterPalette(theme);

  ctx.clearRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);
  ctx.fillStyle = palette.paper;
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);
  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, 984, 1344);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = palette.ink;
  ctx.font = font('600', 44, SERIF);
  ctx.fillText('π 日签', 80, 132);
  ctx.fillStyle = palette.muted;
  ctx.font = font('500', 15, MONO);
  ctx.fillText('THE PI ALMANAC', 80, 164);

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.ink;
  ctx.font = font('italic 500', 32, SERIF);
  ctx.fillText(formatDot(date), 1000, 132);
  ctx.fillStyle = palette.muted;
  ctx.font = font('500', 13, MONO);
  ctx.fillText('A DAILY READING', 1000, 160);

  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(80, 190);
  ctx.lineTo(1000, 190);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = palette.vermilion;
  ctx.font = font('500', 15, MONO);
  ctx.fillText("TODAY'S READING", 80, 244);

  ctx.fillStyle = palette.ink;
  ctx.font = font('600', 44, SANS);
  ctx.fillText(formatCn(date), 80, 304);

  const position = reading.position;
  if (position === null) {
    ctx.fillStyle = palette.ink;
    ctx.font = font('600', 128, SERIF);
    ctx.fillText('未出现', 80, 506);
    ctx.fillStyle = palette.muted;
    ctx.font = font('500', 22, SANS);
    ctx.fillText('在前 10 亿位内，这串数字没有出现。', 80, 558);
  } else {
    const positionText = formatNumber(position);
    let size = 160;
    ctx.font = font('600', size, SERIF);
    while (ctx.measureText(positionText).width > 760 && size > 88) {
      size -= 4;
      ctx.font = font('600', size, SERIF);
    }
    const width = ctx.measureText(positionText).width;
    ctx.fillStyle = palette.muted;
    ctx.font = font('500', 28, SANS);
    ctx.fillText('第', 80, 518);
    const leadWidth = ctx.measureText('第').width;
    const numberX = 80 + leadWidth + 18;
    ctx.fillStyle = palette.ink;
    ctx.font = font('600', size, SERIF);
    ctx.fillText(positionText, numberX, 518);
    ctx.fillStyle = palette.muted;
    ctx.font = font('500', 28, SANS);
    ctx.fillText('位', numberX + width + 22, 518);
    ctx.fillStyle = palette.muted;
    ctx.font = font('500', 22, SANS);
    ctx.fillText('首次出现在 π 的小数点后', 80, 564);
  }

  ctx.fillStyle = palette.vermilion;
  ctx.fillRect(80, 602, 10, 10);
  ctx.fillStyle = palette.ink;
  ctx.font = font('500', 23, MONO);
  ctx.fillText(reading.label + ' · ' + reading.encoded, 104, 614);

  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(80, 646);
  ctx.lineTo(1000, 646);
  ctx.stroke();

  const stats = [
    { label: '前 10 亿位内', value: reading.count === null ? '未出现' : formatNumber(reading.count) + ' 次' },
    { label: '扫描深度', value: '10 亿位' },
    { label: '取数口径', value: '完整落点' },
  ];
  stats.forEach((stat, index) => {
    const x = 80 + index * 310;
    ctx.fillStyle = palette.muted;
    ctx.font = font('500', 13, MONO);
    ctx.fillText(stat.label, x, 692);
    ctx.fillStyle = palette.ink;
    ctx.font = font('600', 24, SANS);
    ctx.fillText(stat.value, x, 722);
  });

  drawRibbon(ctx, reading, input.digits, input.start, palette);

  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = palette.ink;
  ctx.font = font('600', 360, SERIF);
  ctx.textAlign = 'right';
  ctx.fillText('π', 1020, 1320);
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.fillStyle = palette.muted;
  ctx.font = font('500', 16, MONO);
  ctx.fillText(truncate(input.url, 56), 80, 1296);
  ctx.font = font('500', 14, SANS);
  ctx.fillText('10 亿位离线答案表 · 纯静态 · 生成于 ' + formatDot(generatedAt), 80, 1326);

  ctx.fillStyle = palette.vermilion;
  ctx.fillRect(80, 1350, 42, 3);
  ctx.fillStyle = palette.muted;
  ctx.font = font('500', 12, MONO);
  ctx.fillText('A SMALL RITUAL, EVERY DAY', 136, 1356);
}

export async function renderPosterBlob(input: PosterInput): Promise<Blob> {
  await loadPosterFonts();
  const canvas = document.createElement('canvas');
  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('浏览器无法创建海报画布');
  }
  drawPoster(ctx, input);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((next) => resolve(next), 'image/png');
  });
  if (!blob) {
    throw new Error('海报生成失败');
  }
  return blob;
}

export async function downloadPoster(input: PosterInput): Promise<void> {
  const blob = await renderPosterBlob(input);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'pi-almanac-' + toDateKey(input.date) + '.png';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}
