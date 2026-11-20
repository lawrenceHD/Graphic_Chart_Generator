import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { HeadingScope, PageHeading } from './heading';

const html = (node: ReactNode): string => renderToStaticMarkup(<>{node}</>);

describe('PageHeading', () => {
  it('is a real heading of its level in the studio, the default scope', () => {
    expect(html(<PageHeading level={1}>Charte</PageHeading>)).toBe('<h1>Charte</h1>');
    expect(html(<PageHeading level={2}>Logo</PageHeading>)).toBe('<h2>Logo</h2>');
  });

  it('keeps its class and style, so the page looks the same in either scope', () => {
    const heading = (
      <PageHeading level={2} className="m-0" style={{ fontWeight: 700 }}>
        Logo
      </PageHeading>
    );
    expect(html(heading)).toBe('<h2 class="m-0" style="font-weight:700">Logo</h2>');
    expect(html(<HeadingScope value="none">{heading}</HeadingScope>)).toBe(
      '<p class="m-0" style="font-weight:700">Logo</p>',
    );
  });

  it('emits no heading inside a "none" scope, at any depth (02-seo §3: one h1 per page)', () => {
    const tree = (
      <HeadingScope value="none">
        <div>
          <PageHeading level={1}>Charte</PageHeading>
          <PageHeading level={2}>Logo</PageHeading>
        </div>
      </HeadingScope>
    );
    expect(html(tree)).not.toMatch(/<h[1-6]/u);
  });

  it('an inner "h1" scope gives the headings back', () => {
    const tree = (
      <HeadingScope value="none">
        <HeadingScope value="h1">
          <PageHeading level={1}>Charte</PageHeading>
        </HeadingScope>
      </HeadingScope>
    );
    expect(html(tree)).toBe('<h1>Charte</h1>');
  });
});
