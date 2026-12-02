// The wall of 13.jpg shows the same composition in several tiles, and 28 full-size mockup canvases would
// hold hundreds of megabytes. So each composition (a scene with a brand) is rendered once by the studio's own
// stage, copied at tile size into a small image, and every tile showing it reads that image. The full-size
// stage is then unmounted. Module state on purpose: the images outlive a brand change and a remount.

/** Width of a kept image, in pixels: a tile is at most about 480 device pixels wide. */
export const SNAPSHOT_WIDTH = 640;
/** The tile's ratio (A4 landscape), kept for the crop. */
export const SNAPSHOT_RATIO = 297 / 210;

const images = new Map<string, string>();
const listeners = new Set<() => void>();

export function snapshotOf(key: string): string | null {
  return images.get(key) ?? null;
}

export function subscribeSnapshots(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The part of a `width` by `height` picture that covers the tile, centred (object-fit: cover). */
export function coverCrop(
  width: number,
  height: number,
  ratio: number,
): { readonly x: number; readonly y: number; readonly width: number; readonly height: number } {
  if (width <= 0 || height <= 0 || ratio <= 0) return { x: 0, y: 0, width: 0, height: 0 };
  if (width / height > ratio) {
    const cropped = height * ratio;
    return { x: (width - cropped) / 2, y: 0, width: cropped, height };
  }
  const cropped = width / ratio;
  return { x: 0, y: (height - cropped) / 2, width, height: cropped };
}

/** Copies the drawn stage into a small image under `key`, then tells every tile. Settles false on failure. */
export function keepSnapshot(key: string, source: HTMLCanvasElement): Promise<boolean> {
  if (images.has(key)) return Promise.resolve(true);
  const crop = coverCrop(source.width, source.height, SNAPSHOT_RATIO);
  if (crop.width === 0) return Promise.resolve(false);
  const small = document.createElement('canvas');
  small.width = SNAPSHOT_WIDTH;
  small.height = Math.round(SNAPSHOT_WIDTH / SNAPSHOT_RATIO);
  const context = small.getContext('2d');
  if (context === null) return Promise.resolve(false);
  context.imageSmoothingQuality = 'high';
  context.drawImage(
    source,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    small.width,
    small.height,
  );
  return new Promise((resolve) => {
    small.toBlob(
      (blob) => {
        if (blob === null) {
          resolve(false);
          return;
        }
        images.set(key, URL.createObjectURL(blob));
        for (const listener of listeners) listener();
        resolve(true);
      },
      'image/webp',
      0.86,
    );
  });
}
