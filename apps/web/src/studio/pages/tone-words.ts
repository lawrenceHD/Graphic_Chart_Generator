import type { SheetLanguage } from './sheet-words';

// What each tone axis means once writing: a rule for its low end, its middle and its high end, so that the
// tone page guides a writer even when the brand has given no example. Same axes as `tone.axes`.

type Axis = 'formal-casual' | 'serious-playful' | 'classic-avantgarde' | 'sober-expressive';
type Levels = readonly [low: string, middle: string, high: string];

const RULES: Readonly<Record<SheetLanguage, Readonly<Record<Axis, Levels>>>> = {
  fr: {
    'formal-casual': [
      'Vouvoyer. Écrire des phrases complètes, sans abréviation ni expression orale.',
      'Vouvoyer, avec des mots de tous les jours. Une idée par phrase.',
      'Écrire comme on parle : phrases courtes, tutoiement possible, contractions admises.',
    ],
    'serious-playful': [
      'Pas d’humour ni de point d’exclamation. Les faits d’abord, puis ce qu’ils changent.',
      'Un sourire de temps en temps, jamais dans un message d’erreur ni sur un prix.',
      'Jouer avec les mots dans les titres, puis dire clairement ce qu’il faut faire.',
    ],
    'classic-avantgarde': [
      'Préférer les mots établis. Pas d’anglicisme ni de terme à la mode.',
      'Un vocabulaire actuel, compris de tous, sans jargon.',
      'Oser des titres très courts et des tournures inattendues, tant que le sens reste clair.',
    ],
    'sober-expressive': [
      'Aller droit au but. Un adjectif de trop se supprime.',
      'Une image ou une émotion par texte, le reste en information.',
      'Des verbes forts et des images concrètes. Faire voir avant d’expliquer.',
    ],
  },
  en: {
    'formal-casual': [
      'Write full sentences, with no contractions and no spoken turns of phrase.',
      'Use everyday words. One idea per sentence.',
      'Write as you speak: short sentences, contractions welcome.',
    ],
    'serious-playful': [
      'No humour, no exclamation marks. Facts first, then what they change.',
      'A smile now and then, never in an error message or next to a price.',
      'Play with words in headings, then say plainly what to do.',
    ],
    'classic-avantgarde': [
      'Prefer established words. No buzzwords.',
      'Current vocabulary that everyone understands, without jargon.',
      'Dare very short headings and unexpected phrasing, as long as the meaning stays clear.',
    ],
    'sober-expressive': [
      'Get to the point. Delete the extra adjective.',
      'One image or emotion per text, the rest is information.',
      'Strong verbs and concrete images. Show before you explain.',
    ],
  },
};

const LOW = 40;
const HIGH = 60;

export function toneRule(axis: Axis, value: number, language: SheetLanguage): string {
  const [low, middle, high] = RULES[language][axis];
  if (value < LOW) return low;
  return value > HIGH ? high : middle;
}
