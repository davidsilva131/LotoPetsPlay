/* eslint-disable no-console */
import sharp from 'sharp';
import { readdir, rename, mkdir, stat } from 'fs/promises';
import { join } from 'path';

const ANIMALS_DIR = join(process.cwd(), 'public/assets/animals');
const ORIGINALS_DIR = join(ANIMALS_DIR, 'originals');
const QUALITY = 30;

async function optimize() {
  await mkdir(ORIGINALS_DIR, { recursive: true });

  const files = (await readdir(ANIMALS_DIR)).filter((f) => f.endsWith('.png'));
  let totalBefore = 0;
  let totalAfter = 0;

  for (const file of files) {
    const inputPath = join(ANIMALS_DIR, file);
    const outputPath = join(ANIMALS_DIR, file.replace('.png', '.webp'));
    const originalPath = join(ORIGINALS_DIR, file);

    const inputSize = (await stat(inputPath)).size;

    await sharp(inputPath).webp({ quality: QUALITY }).toFile(outputPath);

    const outputSize = (await stat(outputPath)).size;
    await rename(inputPath, originalPath);

    totalBefore += inputSize;
    totalAfter += outputSize;

    const reduction = ((1 - outputSize / inputSize) * 100).toFixed(1);
    console.log(
      `${file}: ${(inputSize / 1024).toFixed(0)}KB -> ${(outputSize / 1024).toFixed(1)}KB (${reduction}% menor)`,
    );
  }

  console.log('\n--- RESUMEN ---');
  console.log(`Imagenes procesadas: ${files.length}`);
  console.log(`Total antes: ${(totalBefore / 1024 / 1024).toFixed(2)} MB`);
  console.log(
    `Total despues: ${(totalAfter / 1024).toFixed(1)} KB (${(totalAfter / 1024 / 1024).toFixed(2)} MB)`,
  );
  console.log(`Ahorro total: ${((1 - totalAfter / totalBefore) * 100).toFixed(1)}%`);
}

optimize().catch(console.error);
