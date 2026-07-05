import type { FastifyBaseLogger, FastifyInstance } from 'fastify';
import { describe, expect, it, vi } from 'vitest';

import { buildAppFromRepositories, type Repositories } from '../../src/composition-root.js';
import type { Event } from '../../src/contexts/events/domain/Event.js';
import type { EventId } from '../../src/shared/domain/events/EventId.js';
import type { EventRepository } from '../../src/contexts/events/domain/EventRepository.js';
import { InMemoryAttendanceRepository } from '../../src/contexts/attendance/infrastructure/InMemoryAttendanceRepository.js';
import { InMemoryUserRepository } from '../../src/shared/infrastructure/identity/InMemoryUserRepository.js';

// A repository stub that always fails with an unmapped error, so the error
// handler's 500/unmapped branch is exercised on demand (design §4.4).
class ThrowingEventRepository implements EventRepository {
  async findAll(): Promise<Event[]> {
    throw new Error('database is on fire');
  }

  async findById(_id: EventId): Promise<Event | null> {
    throw new Error('database is on fire');
  }

  async exists(_id: EventId): Promise<boolean> {
    throw new Error('database is on fire');
  }
}

interface SpyLogger extends FastifyBaseLogger {
  error: ReturnType<typeof vi.fn>;
}

// Fastify accepts a custom `loggerInstance` conforming to FastifyBaseLogger
// (issue #1): this lets the test observe what `request.log.error` receives
// without depending on pino's real output stream. `child` returns the same
// instance so the spy set on the parent also captures per-request logging.
function createSpyLogger(): SpyLogger {
  const logger: SpyLogger = {
    level: 'info',
    fatal: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    info: vi.fn(),
    debug: vi.fn(),
    trace: vi.fn(),
    silent: vi.fn(),
    child: () => logger,
  };
  return logger;
}

function buildTestApp(loggerInstance: SpyLogger): FastifyInstance {
  const repositories: Repositories = {
    events: new ThrowingEventRepository(),
    attendance: new InMemoryAttendanceRepository(),
    users: new InMemoryUserRepository(),
  };
  return buildAppFromRepositories(repositories, { loggerInstance });
}

describe('unmapped 500 errors reach the configured logger', () => {
  it('logs the error via request.log.error when an unmapped error is thrown', async () => {
    const spyLogger = createSpyLogger();
    const app = buildTestApp(spyLogger);

    const response = await app.inject({ method: 'GET', url: '/events' });

    expect(response.statusCode).toBe(500);
    expect(spyLogger.error).toHaveBeenCalledTimes(1);
    expect(spyLogger.error.mock.calls[0]?.[0]).toBeInstanceOf(Error);
  });
});
