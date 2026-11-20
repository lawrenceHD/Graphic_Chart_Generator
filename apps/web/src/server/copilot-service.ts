import { runCopilot, type CopilotDeps, type CopilotDocumentSummary } from '@app/ai';
import { documents, eq, type createDatabase } from '@app/db';
import { migrate, type BrandDocument, type Command } from '@app/document';
import { err, ok, type Result } from '@app/kernel';

// Server side of the copilot (07_AI_COPILOT.md §4): reads the current document, summarises it, asks Gemini
// for commands through @app/ai and returns them unapplied; the client runs them through POST /commands,
// so every change is an ordinary, undoable revision.
type Orm = ReturnType<typeof createDatabase>['orm'];

export type CopilotServiceError =
  | { readonly code: 'PROJECT_NOT_FOUND' }
  | { readonly code: 'DOCUMENT_NOT_READY' }
  | { readonly code: 'CORRUPTED_DOCUMENT' }
  | { readonly code: 'COPILOT_UNAVAILABLE'; readonly reason: string };

export interface CopilotTurn {
  readonly reply: string;
  readonly commands: readonly Command[];
  readonly rejected: number;
  readonly usage: {
    readonly calls: number;
    readonly inputTokens: number;
    readonly outputTokens: number;
  };
}

// Data keys that hold identifiers, links or markup: never offered to SetPageField.
const NOT_TEXT = /(^id$|Id$|url|Url|href|src|svg|scene|asset|hex|color|colour)/u;
const MAX_TEXT_FIELD = 600;

/** What the model needs to target a command: roles and hex, pairing, pages in order with their text fields. */
export function summarizeDocument(document: BrandDocument): CopilotDocumentSummary {
  const { colors } = document.tokens;
  const pages = [...document.pages].sort((a, b) =>
    a.position < b.position ? -1 : a.position > b.position ? 1 : 0,
  );
  return {
    brandName: document.brand.name,
    colors: [
      { role: 'primary', hex: colors.primary.hex },
      { role: 'accent', hex: colors.accent.hex },
      { role: 'neutralLight', hex: colors.neutralLight.hex },
      { role: 'neutralDark', hex: colors.neutralDark.hex },
    ],
    typography: { pairingId: document.tokens.typography.pairingId },
    pages: pages.map((page) => ({
      id: page.id,
      type: page.type,
      title: page.title,
      textFields: Object.entries(page.data)
        .filter(
          ([key, value]) =>
            typeof value === 'string' && value.length <= MAX_TEXT_FIELD && !NOT_TEXT.test(key),
        )
        .map(([key]) => key),
      ...(page.overrides.format === 'landscape' || page.overrides.format === 'portrait'
        ? { format: page.overrides.format }
        : {}),
    })),
  };
}

export async function readDocument(
  orm: Orm,
  projectId: string,
): Promise<Result<BrandDocument, CopilotServiceError>> {
  const [row] = await orm
    .select({ body: documents.body })
    .from(documents)
    .where(eq(documents.projectId, projectId));
  // guardProject has already checked the project; a missing row means the analysis has not written it.
  if (!row) return err({ code: 'DOCUMENT_NOT_READY' });
  const document = migrate(row.body);
  return document.ok ? ok(document.value) : err({ code: 'CORRUPTED_DOCUMENT' });
}

export async function copilotTurn(
  orm: Orm,
  ai: CopilotDeps | null,
  request: {
    readonly projectId: string;
    readonly message: string;
    readonly selectedPageId?: string;
  },
): Promise<Result<CopilotTurn, CopilotServiceError>> {
  if (ai === null) return err({ code: 'COPILOT_UNAVAILABLE', reason: 'AI_NOT_CONFIGURED' });
  const document = await readDocument(orm, request.projectId);
  if (!document.ok) return document;
  const answer = await runCopilot(ai, {
    message: request.message,
    document: summarizeDocument(document.value),
    ...(request.selectedPageId === undefined ? {} : { selectedPageId: request.selectedPageId }),
  });
  // Quota, outage, rejected request or unusable answer: one code; the client falls back to its own parser.
  if (!answer.ok) return err({ code: 'COPILOT_UNAVAILABLE', reason: answer.error.code });
  return ok(answer.value);
}
