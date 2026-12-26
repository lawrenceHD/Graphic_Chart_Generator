import { monoLogosOf } from './logo-selection';
import type { DemoExample } from '../schema';

// Facilitation & team cohesion, shown as a demonstration. The mark is the owner's file (a JPEG of 600 px),
// drawn by the product itself: vectorizeRaster of logo-kit (ADR-052), its nine colours included.
export const PEOPLE_POWER: DemoExample = {
  id: 'people-power',
  projectId: '00000000-0000-4000-8000-000000000002',
  name: 'People Power',
  sector: 'Facilitation & Cohésion',
  language: 'fr',
  briefText:
    "Ateliers d'intelligence collective, facilitation et cohésion d'équipe. Faire émerger les solutions du groupe plutôt que les imposer de l'extérieur.",
  logo: '/demo/logos/people-power.svg',
  monoLogos: monoLogosOf('people-power'),
  logoProvenance:
    "Fichier fourni par le propriétaire (JPEG), redessiné par l'application, affiché en démonstration",
  colors: {
    primary: { hex: '#E3405F', source: 'extracted' },
    accent: { hex: '#775DE2', source: 'extracted' },
    neutralLight: { hex: '#FFF5F7', source: 'derived' },
    neutralDark: { hex: '#000043', source: 'extracted' },
    extra: [
      { hex: '#05B89B', source: 'extracted' },
      { hex: '#DCB900', source: 'extracted' },
    ],
  },
  pairingId: 'friendly-soft',
  archetype: 'creator',
  mission:
    'Faire émerger la puissance du collectif à travers des méthodes de facilitation éprouvées.',
  vision:
    'Des organisations où chaque voix compte et où la créativité partagée résout les défis complexes.',
  values: [
    {
      label: 'Collectif',
      description: "L'intelligence du groupe dépasse toujours celle de l'individu isolé.",
    },
    {
      label: 'Bienveillance',
      description: 'Un cadre sécurisant où chacun ose exprimer ses idées.',
    },
    {
      label: 'Action',
      description: 'Des ateliers qui débouchent sur des engagements concrets et mesurables.',
    },
    {
      label: 'Créativité',
      description: 'Sortir des sentiers battus pour réinventer les façons de travailler.',
    },
  ],
  tone: {
    axes: [
      { id: 'formal-casual', value: 65 },
      { id: 'serious-playful', value: 60 },
      { id: 'classic-avantgarde', value: 45 },
      { id: 'sober-expressive', value: 70 },
    ],
    examples: [
      'Ensemble, libérons les énergies de votre équipe.',
      'Quand les idées se croisent, les solutions émergent.',
      'La cohésion ne se décrète pas, elle se construit.',
    ],
  },
};
