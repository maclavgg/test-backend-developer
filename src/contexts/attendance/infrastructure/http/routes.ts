import type { FastifyInstance } from 'fastify';

import type { Dispatcher } from '../../../../shared/domain/bus/types.js';
import type { IdentityPreHandler } from '../../../../shared/infrastructure/http/preHandlers/identityPreHandler.js';
import { CancelAttendanceCommand } from '../../application/CancelAttendanceCommand.js';
import { ListAttendeesQuery } from '../../application/ListAttendeesQuery.js';
import { SetAttendanceCommand } from '../../application/SetAttendanceCommand.js';
import type { SetAttendanceResult } from '../../application/SetAttendanceCommandHandler.js';
import {
  attendeesResponseSchema,
  eventIdParamsSchema,
  identityHeadersSchema,
  setAttendanceBodySchema,
  setAttendanceResponseSchema,
} from './schemas.js';

interface EventIdParams {
  eventId: string;
}

interface SetAttendanceBody {
  status: string;
}

// Thin controllers only: extract input (including req.userId, decorated by
// the identity pre-handler), dispatch, map created->status code. No business
// logic here (design §4.1); covered by Phase 5 integration tests rather than
// a dedicated unit test (documented exception, wiring is mechanical).
export function registerAttendanceRoutes(
  app: FastifyInstance,
  dispatcher: Dispatcher,
  identityPreHandler: IdentityPreHandler,
): void {
  app.put<{ Params: EventIdParams; Body: SetAttendanceBody }>(
    '/events/:eventId/attendance',
    {
      preHandler: identityPreHandler,
      schema: {
        params: eventIdParamsSchema,
        headers: identityHeadersSchema,
        body: setAttendanceBodySchema,
        response: setAttendanceResponseSchema,
      },
    },
    async (request, reply) => {
      const command = new SetAttendanceCommand(request.userId ?? '', request.params.eventId, request.body.status);
      const result = await dispatcher.dispatch<SetAttendanceResult>(command);
      reply.status(result.created ? 201 : 200);
      return { status: result.status };
    },
  );

  app.delete<{ Params: EventIdParams }>(
    '/events/:eventId/attendance',
    { preHandler: identityPreHandler, schema: { params: eventIdParamsSchema, headers: identityHeadersSchema } },
    async (request, reply) => {
      const command = new CancelAttendanceCommand(request.userId ?? '', request.params.eventId);
      await dispatcher.dispatch(command);
      reply.status(204);
    },
  );

  app.get<{ Params: EventIdParams }>(
    '/events/:eventId/attendees',
    { schema: { params: eventIdParamsSchema, response: attendeesResponseSchema } },
    async (request) => {
      return dispatcher.dispatch(new ListAttendeesQuery(request.params.eventId));
    },
  );
}
