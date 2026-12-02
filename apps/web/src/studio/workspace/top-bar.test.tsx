// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderFr } from '../intl-test-utils';
import { TopBar } from './top-bar';

afterEach(cleanup);

const bar = (inspectorOpen: boolean, onInspector: () => void) => (
  <TopBar
    name="La Meza"
    sector={null}
    logo={null}
    phase="ready"
    done={4}
    canUndo={false}
    canRedo={false}
    onUndo={vi.fn()}
    onRedo={vi.fn()}
    onExport={vi.fn()}
    inspectorOpen={inspectorOpen}
    onInspector={onInspector}
  />
);

describe('TopBar inspector toggle', () => {
  it('says whether the inspector is open and toggles it', () => {
    const onInspector = vi.fn();
    renderFr(bar(false, onInspector));
    const button = screen.getByRole('button', { name: 'Inspecteur' });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(button);
    expect(onInspector).toHaveBeenCalledOnce();
  });

  it('shows the pressed state when the inspector is open', () => {
    renderFr(bar(true, vi.fn()));
    expect(screen.getByRole('button', { name: 'Inspecteur' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
  });
});
