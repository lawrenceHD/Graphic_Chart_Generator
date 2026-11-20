'use client';

import { colorOrigin, type BrandDocument, type ColorToken, type Command } from '@app/document';
import { Check, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { contrastRatio, hexToOklch, inkOn, withHue, withLightness } from '../../../brand/color';
import { COLOR_ROLES, type ColorRole } from '../brand-view';
import { CommitRange, HexField } from './fields';

const EASE = [0.16, 1, 0.3, 1] as const;

// What the charter says about a colour (ADR-048): read on the logo, calculated by Charta, or set by the user.
// The proposed badge is dashed so that the difference does not rest on colour alone.
function OriginBadge({ token }: { readonly token: ColorToken }) {
  const t = useTranslations('workspace.colorOrigin');
  const origin = colorOrigin(token);
  const share = token.share === undefined ? null : Math.max(1, Math.round(token.share * 100));
  const text =
    origin === 'measured' && share !== null
      ? t('measuredShare', { share })
      : t(origin === 'measured' ? 'measured' : origin === 'proposed' ? 'proposed' : 'user');
  return (
    <span
      className={`mt-1 inline-block rounded-full border px-2 py-px text-[11px] leading-4 text-ink-2 ${origin === 'proposed' ? 'border-dashed border-line-strong' : 'border-line'}`}
    >
      {text}
    </span>
  );
}

// A proposed colour can be kept (it then becomes the user's own) but not removed: the guideline has four
// fixed colour roles and no command empties one, so the panel says why instead of offering a dead button.
function ProposedNotice({
  role,
  onKeep,
}: {
  readonly role: ColorRole;
  readonly onKeep: () => void;
}) {
  const t = useTranslations('workspace.colorOrigin');
  const neutral = role === 'neutralLight' || role === 'neutralDark';
  return (
    <div className="rounded-md border border-dashed border-line-strong p-2.5">
      <p className="m-0 text-xs leading-relaxed text-ink-2">{t('proposedHelp')}</p>
      <p className="m-0 mt-1.5 text-xs leading-relaxed text-ink-3">
        {t(neutral ? 'locked.neutral' : 'locked.role')}
      </p>
      <button
        type="button"
        onClick={onKeep}
        className="mt-2 h-8 rounded-md border border-line-strong px-3 text-xs font-medium text-ink hover:bg-elevated"
      >
        {t('keep')}
      </button>
    </div>
  );
}

export function PaletteEditor({
  document,
  onPreview,
  onRun,
}: {
  readonly document: BrandDocument;
  readonly onPreview: (command: Command | null) => void;
  readonly onRun: (command: Command) => void;
}) {
  const t = useTranslations('workspace');
  const [open, setOpen] = useState<ColorRole | null>('primary');
  const colors = document.tokens.colors;
  const found = [
    ...new Set([
      ...COLOR_ROLES.map((role) => colors[role].hex),
      ...colors.extra.map((entry) => entry.hex),
    ]),
  ];
  // Keeping a proposed colour rewrites it as the user's own: same value, origin 'user'.
  const keep = (role: ColorRole, hex: string): Command => ({
    type: 'SetColorToken',
    token: role,
    hex,
    source: 'user',
    expect: hex,
  });
  const command = (role: ColorRole, hex: string): Command => ({
    type: 'SetColorToken',
    token: role,
    hex,
    source: 'user',
  });
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {COLOR_ROLES.map((role) => {
        const hex = colors[role].hex;
        const { L, C, h } = hexToOklch(hex);
        const expanded = open === role;
        const onLight = contrastRatio(hex, colors.neutralLight.hex);
        return (
          <li key={role} className="overflow-hidden rounded-lg border border-line bg-canvas">
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => {
                setOpen(expanded ? null : role);
              }}
              className="flex w-full items-center gap-3 p-2 text-left"
            >
              <motion.span
                className="size-9 shrink-0 rounded-md border border-line"
                initial={false}
                animate={{ backgroundColor: hex }}
                transition={{ duration: 0.25 }}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-ink">{t(`roles.${role}`)}</span>
                <span className="tabular block font-mono text-xs text-ink-3">
                  {hex}
                  {role === 'neutralLight' ? null : ` · ${onLight.toFixed(1)}:1`}
                </span>
                <OriginBadge token={colors[role]} />
              </span>
              <ChevronDown
                aria-hidden="true"
                className={`size-4 text-ink-3 transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`}
              />
            </button>
            <AnimatePresence initial={false}>
              {expanded ? (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.32, ease: EASE }}
                >
                  <div className="flex flex-col gap-3 px-3 pt-1 pb-3">
                    {colorOrigin(colors[role]) === 'proposed' ? (
                      <ProposedNotice
                        role={role}
                        onKeep={() => {
                          onRun(keep(role, hex));
                        }}
                      />
                    ) : null}
                    <HexField
                      value={hex}
                      label={role}
                      onCommit={(next) => {
                        onRun(command(role, next));
                      }}
                    />
                    <CommitRange
                      label={t('inspector.hue')}
                      value={Math.round(h ?? 0)}
                      min={0}
                      max={359}
                      disabled={C < 0.02}
                      format={(value) => `${String(value)}°`}
                      onPreview={(value) => {
                        onPreview(command(role, withHue(hex, value)));
                      }}
                      onCancel={() => {
                        onPreview(null);
                      }}
                      onCommit={(value) => {
                        onRun(command(role, withHue(hex, value)));
                      }}
                    />
                    <CommitRange
                      label={t('inspector.lightness')}
                      value={Math.round(L * 100)}
                      min={5}
                      max={98}
                      format={(value) => `${String(value)} %`}
                      onPreview={(value) => {
                        onPreview(command(role, withLightness(hex, value / 100)));
                      }}
                      onCancel={() => {
                        onPreview(null);
                      }}
                      onCommit={(value) => {
                        onRun(command(role, withLightness(hex, value / 100)));
                      }}
                    />
                    <div>
                      <p className="m-0 mb-1.5 text-xs text-ink-2">{t('inspector.found')}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {found.map((candidate) => (
                          <button
                            key={candidate}
                            type="button"
                            aria-label={t('inspector.use', { hex: candidate })}
                            title={candidate}
                            onClick={() => {
                              if (candidate !== hex) onRun(command(role, candidate));
                            }}
                            className="grid size-8 place-items-center rounded-md border border-line"
                            style={{ background: candidate }}
                          >
                            {candidate === hex ? (
                              <Check
                                aria-hidden="true"
                                className="size-4"
                                style={{ color: inkOn(candidate) }}
                              />
                            ) : null}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}
