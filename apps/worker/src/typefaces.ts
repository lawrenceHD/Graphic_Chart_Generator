import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import { readTypefaces, type Face, type TypefacesError } from '@app/logo-kit';
import { err, type Result } from '@app/kernel';

const FILE = new URL('../assets/typefaces.bin.gz', import.meta.url);

/** The letters of the free typefaces, to compare with those of a logo (ADR-053). */
export async function loadTypefaces(
  file: URL = FILE,
): Promise<Result<readonly Face[], TypefacesError>> {
  let bytes: Uint8Array;
  try {
    bytes = await promisify(gunzip)(await readFile(file));
  } catch {
    return err('TYPEFACES_UNREADABLE');
  }
  return readTypefaces(bytes);
}
