import type { DemoExample } from '../schema';
import { DREAMHOST } from './dreamhost';
import { GETYOURGUIDE } from './getyourguide';
import { LA_MEZA } from './la-meza';
import { PEOPLE_POWER } from './people-power';
import { SHOGUN } from './shogun';

// The first example is the default one. Adding a brand is adding a file here and listing it: nothing else changes.
// Every logo here is a real mark (the owner's own, or one from the reference library): no logo drawn by the project.
export const EXAMPLE_DATA: readonly DemoExample[] = [
  PEOPLE_POWER,
  DREAMHOST,
  GETYOURGUIDE,
  SHOGUN,
  LA_MEZA,
];

export const EXAMPLES = EXAMPLE_DATA;
const [firstExample] = EXAMPLE_DATA;
if (!firstExample) throw new Error('No examples available');
export const DEFAULT_EXAMPLE_ID = firstExample.id;

export const getExample = (id: string): DemoExample | undefined =>
  EXAMPLE_DATA.find((item) => item.id === id);
