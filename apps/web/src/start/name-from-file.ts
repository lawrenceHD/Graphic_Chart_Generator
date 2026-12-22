// The logo file is the only thing the form knows about the brand when it is dropped: its name often is the
// brand's name. Words that describe the file (logo, colour, kind) or a camera/screenshot name are not.
const NAME_MAX = 120;
const GENERIC = new Set([
  'logo',
  'logos',
  'final',
  'finale',
  'blanc',
  'noir',
  'white',
  'black',
  'icone',
  'icon',
  'horizontal',
  'vertical',
  'principal',
  'main',
  'copie',
  'copy',
  'capture',
  'ecran',
  'screenshot',
  'img',
  'image',
  'untitled',
  'sans',
  'titre',
  'd',
]);

const fold = (word: string): string => word.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** A brand name drawn from a logo's file name, or '' when the name says nothing about the brand. */
export function suggestNameFromFile(fileName: string): string {
  const stem = fileName.replace(/\.[^.]+$/u, '');
  const kept = stem
    .split(/[\s_.\-’']+/u)
    .filter((word) => word !== '' && !GENERIC.has(fold(word)) && !/^\d+$/u.test(word));
  if (kept.length === 0) return '';
  const text = kept.join(' ');
  return (text.charAt(0).toUpperCase() + text.slice(1)).slice(0, NAME_MAX);
}
