import type { LogoPick } from '../schema';

/** The white and black files derived from /demo/logos/<id>.svg, shipped under /demo/logos/mono. */
export const monoLogosOf = (id: string): { readonly black: string; readonly white: string } => ({
  black: `/demo/logos/mono/${id}-black.svg`,
  white: `/demo/logos/mono/${id}-white.svg`,
});

const pick = (
  id: string,
  name: string,
  sourceFile: string,
  sector: string,
  markType: LogoPick['markType'],
  palette: readonly string[],
): LogoPick => ({
  id,
  name,
  sourceFile,
  logo: `/demo/logos/${id}.svg`,
  monoLogos: monoLogosOf(id),
  sector,
  markType,
  palette: [...palette],
});

// Real marks picked from the reference library and user projects for their drawing (simple, legible in one to three
// colours, easy to vectorise and to print on a mock-up). Palettes are the colours found in each SVG file.
export const LOGO_SELECTION: readonly LogoPick[] = [
  pick('people-power', 'People Power', 'people-power.svg', 'Facilitation', 'abstract', [
    '#E3405F',
    '#000043',
    '#05B89B',
    '#DCB900',
    '#775DE2',
    '#781B61',
    '#079100',
    '#DB2E03',
    '#053243',
  ]),
  pick('snowpack', 'Snowpack', 'snowpack.svg', 'Outils de développement', 'pictorial', ['#000000']),
  pick('buck', 'Buck', 'buck.svg', 'Outils de développement', 'pictorial', ['#4A69A5']),
  pick('buffer', 'Buffer', 'buffer.svg', 'Marketing', 'abstract', ['#000000']),
  pick('basecamp', 'Basecamp', 'basecamp.svg', 'Collaboration', 'pictorial', [
    '#B6DEFF',
    '#66CC66',
    '#17AD49',
  ]),
  pick('dreamhost', 'DreamHost', 'dreamhost.svg', 'Hébergement', 'pictorial', [
    '#1F3244',
    '#3E95BE',
  ]),
  pick('adyen', 'Adyen', 'adyen.svg', 'Paiement', 'wordmark', ['#32AA52']),
  pick('shogun', 'Shogun', 'shogun.svg', 'E-commerce', 'wordmark', ['#5D50C6']),
  pick('prott', 'Prott', 'prott.svg', 'Design', 'wordmark', ['#3E3E3E']),
  pick('getyourguide', 'GetYourGuide', 'getyourguide.svg', 'Voyages', 'wordmark', ['#FF5533']),
  pick('corda', 'Corda', 'corda.svg', 'Finance', 'wordmark', ['#E0081C']),
  pick('marvel', 'Marvel', 'marvel.svg', 'Design', 'wordmark', ['#20B6FF']),
  pick('handlebars', 'Handlebars', 'handlebars.svg', 'Logiciel', 'pictorial', ['#423426']),
  pick('patreon', 'Patreon', 'patreon.svg', 'Créateurs', 'letterform', ['#FF424D']),
  pick('manjaro', 'Manjaro', 'manjaro.svg', 'Systèmes', 'letterform', ['#35BF5C']),
];
