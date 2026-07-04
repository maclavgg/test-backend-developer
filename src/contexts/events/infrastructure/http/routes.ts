import type { FastifyInstance } from 'fastify';

import type { Dispatcher } from '../../../../shared/domain/bus/types.js';
import { GetEventDetailQuery } from '../../application/GetEventDetailQuery.js';
import { ListEventsQuery } from '../../application/ListEventsQuery.js';
import { eventDetailResponseSchema, eventParamsSchema, eventSummaryResponseSchema } from './schemas.js';

interface EventParams {
  eventId: string;
}

// Thin controllers only: extract input, dispatch, let the schema serialize.
// No business logic here (design §4.1); covered by Phase 5 integration tests
// rather than a dedicated unit test (documented exception, wiring is mechanical).
export function registerEventRoutes(app: FastifyInstance, dispatcher: Dispatcher): void {
  app.get('/events', { schema: { response: eventSummaryResponseSchema } }, async () => {
    return dispatcher.dispatch(new ListEventsQuery());
  });

  app.get<{ Params: EventParams }>(
    '/events/:eventId',
    { schema: { params: eventParamsSchema, response: eventDetailResponseSchema } },
    async (request) => {
      return dispatcher.dispatch(new GetEventDetailQuery(request.params.eventId));
    },
  );
}
