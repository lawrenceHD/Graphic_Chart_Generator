import { getCopilotHandlers } from '../../../../../../server/copilot-context';
import type { RouteParams } from '../../../../../../server/route-exports';

export function POST(request: Request, context: { params: RouteParams }): Promise<Response> {
  return getCopilotHandlers().ask(request, context);
}
