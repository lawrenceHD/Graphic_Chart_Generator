// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderFr } from '../../intl-test-utils';
import { LeftRail } from './left-rail';

function rail() {
  renderFr(<LeftRail copilot={<p>conversation</p>} pages={<p>liste des pages</p>} />);
  return {
    copilot: screen.getByRole('tab', { name: 'Copilote' }),
    pages: screen.getByRole('tab', { name: 'Pages' }),
  };
}

describe('left rail tabs (APG tabs pattern)', () => {
  afterEach(cleanup);

  it('opens on the copilot, with each tab tied to its panel', () => {
    const { copilot, pages } = rail();
    expect(screen.getByRole('tablist', { name: 'Colonne de gauche' })).toBeTruthy();
    expect(copilot.getAttribute('aria-selected')).toBe('true');
    expect(pages.getAttribute('aria-selected')).toBe('false');
    expect(copilot.tabIndex).toBe(0);
    expect(pages.tabIndex).toBe(-1);
    const panel = screen.getByRole('tabpanel');
    expect(panel.id).toBe(copilot.getAttribute('aria-controls'));
    expect(panel.getAttribute('aria-labelledby')).toBe(copilot.id);
    expect(panel.textContent).toBe('conversation');
  });

  it('switches on click and keeps the hidden panel mounted', () => {
    const { pages } = rail();
    fireEvent.click(pages);
    expect(pages.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').textContent).toBe('liste des pages');
    expect(screen.getByText('conversation', { selector: 'p' }).closest('[hidden]')).not.toBeNull();
  });

  it('moves with the arrows, wraps around, and reaches the ends with Home and End', () => {
    const { copilot, pages } = rail();
    copilot.focus();
    fireEvent.keyDown(copilot, { key: 'ArrowRight' });
    expect(pages.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(pages);
    fireEvent.keyDown(pages, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(copilot);
    fireEvent.keyDown(copilot, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(pages);
    fireEvent.keyDown(pages, { key: 'Home' });
    expect(copilot.getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(copilot, { key: 'End' });
    expect(pages.getAttribute('aria-selected')).toBe('true');
    expect(pages.tabIndex).toBe(0);
    expect(copilot.tabIndex).toBe(-1);
  });

  it('ignores the other keys', () => {
    const { copilot } = rail();
    fireEvent.keyDown(copilot, { key: 'ArrowDown' });
    expect(copilot.getAttribute('aria-selected')).toBe('true');
  });
});
