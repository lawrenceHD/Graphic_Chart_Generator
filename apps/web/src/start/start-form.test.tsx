// @vitest-environment jsdom
import { cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { frMessages, renderFr } from '../studio/intl-test-utils';
import { takeInputs } from '../studio/pending-logo';
import { StartForm } from './start-form';

const PROJECT = '0190a0b0-0000-7000-8000-00000000000b';
const PNG = new File(
  [Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
  'la-meza.png',
);
const t = frMessages.start;

beforeEach(() => {
  // jsdom has no object URLs.
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: () => 'blob:logo' });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: () => undefined });
});
afterEach(cleanup);

function setup(answers: Response[], light = false) {
  const urls: string[] = [];
  const fetcher = (url: string): Promise<Response> => {
    urls.push(url);
    return Promise.resolve(answers.shift() ?? new Response(null, { status: 500 }));
  };
  const navigate = vi.fn();
  renderFr(
    <StartForm
      getTurnstileToken={() => Promise.resolve('token')}
      navigate={navigate}
      fetcher={fetcher}
      measureTone={() => Promise.resolve(light)}
    />,
  );
  return { urls, navigate };
}

describe('StartForm ("Démarrer", US-01 then US-02)', () => {
  it('asks for the name and the logo before creating anything', async () => {
    const { urls } = setup([]);
    await userEvent.click(screen.getByRole('button', { name: t.submit }));
    expect((await screen.findByRole('alert')).textContent).toBe(t.needName);
    await userEvent.type(screen.getByLabelText(t.name), 'La Mèza');
    await userEvent.click(screen.getByRole('button', { name: t.submit }));
    expect((await screen.findByRole('alert')).textContent).toBe(t.needLogo);
    expect(urls).toHaveLength(0);
  });

  it('creates the project with its brief, hands the logo over and opens the studio', async () => {
    const { urls, navigate } = setup([
      Response.json({ project: { id: PROJECT } }, { status: 201 }),
    ]);
    await userEvent.type(screen.getByLabelText(t.name), 'La Mèza');
    await userEvent.upload(screen.getByLabelText(frMessages.dropzone.choose), PNG);
    await screen.findByText('la-meza.png');
    expect(screen.getByText('La Mèza')).toBeDefined(); // the cover follows the name
    await userEvent.type(screen.getByLabelText(t.brief), 'Une table, des inconnus.');
    await userEvent.click(screen.getByRole('button', { name: t.submit }));
    await waitFor(() => {
      expect(navigate).toHaveBeenCalledWith(`/studio/${PROJECT}`);
    });
    expect(urls).toEqual(['/api/v1/projects']);
    expect(takeInputs(PROJECT)?.logos[0]).toMatchObject({ file: PNG, primary: true });
  });

  it('proposes the file name as the brand name, until the person types their own', async () => {
    setup([]);
    const named = new File(
      [Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
      'atelier-horizon.png',
    );
    await userEvent.upload(screen.getByLabelText(frMessages.dropzone.choose), named);
    await screen.findByText('atelier-horizon.png');
    expect(screen.getByLabelText<HTMLInputElement>(t.name).value).toBe('Atelier horizon');
    await userEvent.clear(screen.getByLabelText(t.name));
    await userEvent.type(screen.getByLabelText(t.name), 'Horizon');
    expect(screen.getByLabelText<HTMLInputElement>(t.name).value).toBe('Horizon');
  });

  it('speaks plain words, without internal jargon or the name of the AI provider', () => {
    setup([]);
    const copy = [t.brief, t.briefHint, t.logo, t.logoHint].join(' ');
    expect(copy).not.toMatch(/Univers|Gemini/u);
  });

  it('presents a light logo on a dark cover', async () => {
    setup([], true);
    await userEvent.upload(screen.getByLabelText(frMessages.dropzone.choose), PNG);
    await waitFor(() => {
      expect(screen.getByTestId('cover-preview').dataset.tone).toBe('dark');
    });
    expect(screen.getByText(t.darkBackground)).toBeDefined();
  });

  it('explains the free-plan quota and links to the pricing page', async () => {
    setup([Response.json({ code: 'QUOTA_PROJECTS' }, { status: 403 })]);
    await userEvent.type(screen.getByLabelText(t.name), 'A');
    await userEvent.upload(screen.getByLabelText(frMessages.dropzone.choose), PNG);
    await screen.findByText('la-meza.png');
    await userEvent.click(screen.getByRole('button', { name: t.submit }));
    expect((await screen.findByRole('alert')).textContent).toContain(t.quota);
    expect(screen.getByRole('link', { name: t.quotaLink }).getAttribute('href')).toBe('/tarifs');
  });

  it('explains a refusal and lets the person try again', async () => {
    const { navigate } = setup([Response.json({ code: 'RATE_LIMITED' }, { status: 429 })]);
    await userEvent.type(screen.getByLabelText(t.name), 'A');
    await userEvent.upload(screen.getByLabelText(frMessages.dropzone.choose), PNG);
    await screen.findByText('la-meza.png');
    await userEvent.click(screen.getByRole('button', { name: t.submit }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(t.rateLimited);
    expect(t.rateLimited).toMatch(/1 heure/u);
    expect(screen.getByRole('link', { name: t.signUp }).getAttribute('href')).toBe('/inscription');
    expect(screen.getByRole('link', { name: t.signIn }).getAttribute('href')).toBe('/connexion');
    expect(navigate).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: t.submit })).toHaveProperty('disabled', false);
  });
});
