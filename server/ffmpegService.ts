import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { promisify } from 'node:util';
import path from 'node:path';
import { safeResolveInside } from './security.ts';

const execFileAsync = promisify(execFile);

function findSystemFontForFfmpeg(): string | null {
  const candidates = [
    'C:/Windows/Fonts/seguisb.ttf',
    'C:/Windows/Fonts/arial.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    '/System/Library/Fonts/Helvetica.ttc',
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) {
      return c.replace(':', '\\:');
    }
  }
  return null;
}

export interface RenderOptions {
  inputPath: string;
  outputDir: string;
  outputFilename: string;
  verticalCrop: boolean;
  trimStartSec: number;
  maxDurationSec: number;
  captionText?: string;
}

function sanitizeCaptionForDrawtext(raw: string): string {
  // Strip any chars that could break FFmpeg filter graph syntax
  return raw
    .replace(/[^a-zA-Z0-9 .,!?$%+\-/]/g, '')
    .trim()
    .slice(0, 64);
}

export async function renderVideoWithFfmpeg(opts: RenderOptions): Promise<string> {
  const safeOut = safeResolveInside(opts.outputDir, opts.outputFilename);
  const args: string[] = ['-y'];

  if (opts.trimStartSec > 0) {
    args.push('-ss', String(Math.min(3600, Math.max(0, opts.trimStartSec))));
  }

  args.push('-i', path.resolve(opts.inputPath));

  if (opts.maxDurationSec > 0) {
    args.push('-t', String(Math.min(180, Math.max(2, opts.maxDurationSec))));
  }

  const filters: string[] = [];
  if (opts.verticalCrop) {
    // Scale & center-crop cleanly to 720x1280 9:16 social video (fast, even dimensions)
    filters.push('scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,setsar=1');
  } else {
    filters.push('scale=trunc(iw/2)*2:trunc(ih/2)*2');
  }

  const safeCaption = opts.captionText ? sanitizeCaptionForDrawtext(opts.captionText) : '';
  const fontFile = findSystemFontForFfmpeg();
  if (safeCaption.length > 0 && fontFile) {
    filters.push(
      `drawtext=fontfile='${fontFile}':text='${safeCaption}':fontcolor=white:fontsize=34:box=1:boxcolor=black@0.65:boxborderw=14:x=(w-text_w)/2:y=h*0.78`
    );
  }

  args.push(
    '-map',
    '0:v:0',
    '-map',
    '0:a?',
    '-vf',
    filters.join(','),
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '23',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-movflags',
    '+faststart',
    safeOut
  );

  await execFileAsync('ffmpeg', args, { timeout: 60_000, maxBuffer: 4 * 1024 * 1024 });
  return safeOut;
}
