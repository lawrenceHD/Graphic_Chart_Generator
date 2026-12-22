// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { listExamples } from '../../example-source';
import { NodePipeline } from './node-pipeline';
import { MESSAGES, renderIn, stubEnvironment } from './test-env';

afterEach(cleanup);

const examples = listExamples();
const [first, second] = examples;

describe('NodePipeline', () => {
  it.each(['fr', 'en'] as const)('renders the editor of the first example in %s', (locale) => {
    stubEnvironment(false);
    const { container } = renderIn(locale, <NodePipeline />);
    const copy = MESSAGES[locale].homeClose.pipeline;
    expect(container.querySelector('section#pipeline')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(copy.title);
    expect(screen.getByAltText(copy.logoAlt.replace('{brand}', first?.name ?? ''))).toBeTruthy();
    expect(container.querySelector('.pipe-code pre')?.textContent).toContain('--color-primary');
  });

  it('shows the real colours and faces of the brand in the settings node', () => {
    stubEnvironment(false);
    const { container } = renderIn('fr', <NodePipeline />);
    const settings = container.querySelector('[data-node="settings"]')?.textContent ?? '';
    for (const color of first?.colors.slice(0, 3) ?? []) expect(settings).toContain(color.hex);
    expect(settings).toContain(first?.fonts.display ?? '');
  });

  it('switches brand from a tab', () => {
    stubEnvironment(false);
    renderIn('fr', <NodePipeline />);
    const tab = screen.getByRole('button', { name: `Afficher l’exemple ${second?.name ?? ''}` });
    fireEvent.click(tab);
    expect(tab.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByAltText(`Logo de ${second?.name ?? ''}`)).toBeTruthy();
  });

  it('switches the token file to DTCG', () => {
    stubEnvironment(false);
    const { container } = renderIn('fr', <NodePipeline />);
    fireEvent.click(screen.getByRole('button', { name: 'DTCG pour Figma' }));
    expect(container.querySelector('.pipe-code pre')?.textContent).toContain('"$value"');
  });

  it('keeps walking under reduced motion (fades only): the strip can still be paused', () => {
    stubEnvironment(true);
    renderIn('fr', <NodePipeline />);
    const toggle = screen.getByRole('button', { name: /pause/i });
    expect(toggle).toHaveProperty('disabled', false);
  });

  it('freezes only when the page pause is on: the strip cannot play', () => {
    stubEnvironment(false);
    document.documentElement.dataset.motionPaused = '';
    try {
      renderIn('fr', <NodePipeline />);
      expect(screen.getByRole('button', { name: 'Lire la frise des pages' })).toHaveProperty(
        'disabled',
        true,
      );
    } finally {
      delete document.documentElement.dataset.motionPaused;
    }
  });
});
