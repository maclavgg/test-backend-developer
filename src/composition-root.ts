import type Database from 'better-sqlite3';
import Fastify, { type FastifyBaseLogger, type FastifyInstance, type FastifyServerOptions } from 'fastify';

import { seedIfEmpty } from '../db/seed.js';
import { CancelAttendanceCommand } from './contexts/attendance/application/CancelAttendanceCommand.js';
import { CancelAttendanceCommandHandler } from './contexts/attendance/application/CancelAttendanceCommandHandler.js';
import { ListAttendeesQuery } from './contexts/attendance/application/ListAttendeesQuery.js';
import { ListAttendeesQueryHandler } from './contexts/attendance/application/ListAttendeesQueryHandler.js';
import { SetAttendanceCommand } from './contexts/attendance/application/SetAttendanceCommand.js';
import { SetAttendanceCommandHandler } from './contexts/attendance/application/SetAttendanceCommandHandler.js';
import type { AttendanceRepository } from './contexts/attendance/domain/AttendanceRepository.js';
import type { EventExistenceChecker } from './contexts/attendance/domain/EventExistenceChecker.js';
import { registerAttendanceRoutes } from './contexts/attendance/infrastructure/http/routes.js';
import { InMemoryAttendanceRepository } from './contexts/attendance/infrastructure/InMemoryAttendanceRepository.js';
import { SqliteAttendanceRepository } from './contexts/attendance/infrastructure/SqliteAttendanceRepository.js';
import { GetEventDetailQuery } from './contexts/events/application/GetEventDetailQuery.js';
import { GetEventDetailQueryHandler } from './contexts/events/application/GetEventDetailQueryHandler.js';
import { ListEventsQuery } from './contexts/events/application/ListEventsQuery.js';
import { ListEventsQueryHandler } from './contexts/events/application/ListEventsQueryHandler.js';
import type { EventRepository } from './contexts/events/domain/EventRepository.js';
import { registerEventRoutes } from './contexts/events/infrastructure/http/routes.js';
import { InMemoryEventRepository } from './contexts/events/infrastructure/InMemoryEventRepository.js';
import { SqliteEventRepository } from './contexts/events/infrastructure/SqliteEventRepository.js';
import type { Dispatcher } from './shared/domain/bus/types.js';
import type { UserRepository } from './shared/domain/identity/UserRepository.js';
import { InMemoryDispatcher } from './shared/infrastructure/bus/InMemoryDispatcher.js';
import { registerErrorHandler } from './shared/infrastructure/http/errorHandler.js';
import { createIdentityPreHandler } from './shared/infrastructure/http/preHandlers/identityPreHandler.js';
import { InMemoryUserRepository } from './shared/infrastructure/identity/InMemoryUserRepository.js';
import { SqliteUserRepository } from './shared/infrastructure/identity/SqliteUserRepository.js';
import { createConnection } from './shared/infrastructure/persistence/sqlite/connection.js';

export interface Config {
  nodeEnv: 'test' | 'development' | 'production';
  dbPath: string;
  // Logger wiring (issue #1): defaults to a real pino logger for dev/prod so
  // `request.log.error` in the error handler actually logs somewhere, and to
  // disabled for 'test' to keep test output clean. Either can be overridden
  // explicitly, and `loggerInstance` lets a test inject a spy/fake logger to
  // assert on what got logged.
  logger?: FastifyServerOptions['logger'];
  loggerInstance?: FastifyBaseLogger;
}

type LoggerOptions = Pick<FastifyServerOptions, 'logger' | 'loggerInstance'>;

function resolveLoggerOptions(config: Config): LoggerOptions {
  if (config.loggerInstance !== undefined) {
    return { loggerInstance: config.loggerInstance };
  }
  if (config.logger !== undefined) {
    return { logger: config.logger };
  }
  return { logger: config.nodeEnv !== 'test' };
}

export interface Repositories {
  events: EventRepository;
  attendance: AttendanceRepository;
  users: UserRepository;
  // Only set when the sqlite adapter is in use, so buildAppFromRepositories
  // can register the matching onClose hook; absent for the in-memory adapters.
  db?: Database.Database;
}

// The composition root is the only place that knows concrete adapters: test
// -> in-memory, dev/prod -> sqlite. Integration tests can still exercise the
// real sqlite adapter by injecting a non-'test' config with dbPath=':memory:',
// without touching NODE_ENV.
export function buildRepositories(config: Config): Repositories {
  if (config.nodeEnv === 'test') {
    return {
      events: new InMemoryEventRepository(),
      attendance: new InMemoryAttendanceRepository(),
      users: new InMemoryUserRepository(),
    };
  }

  const db = createConnection(config.dbPath);
  seedIfEmpty(db);
  return {
    events: new SqliteEventRepository(db),
    attendance: new SqliteAttendanceRepository(db),
    users: new SqliteUserRepository(db),
    db,
  };
}

function buildDispatcher(repositories: Repositories, warn: (message: string) => void): Dispatcher {
  const dispatcher = new InMemoryDispatcher();

  // The only place allowed to know both contexts: a tiny inline adapter
  // satisfying attendance's EventExistenceChecker port by delegating to the
  // events context's own repository, so attendance never imports events'
  // EventRepository directly.
  const eventExistenceChecker: EventExistenceChecker = {
    exists: (id) => repositories.events.exists(id),
  };

  dispatcher.register(ListEventsQuery, new ListEventsQueryHandler(repositories.events));
  dispatcher.register(GetEventDetailQuery, new GetEventDetailQueryHandler(repositories.events));
  dispatcher.register(
    SetAttendanceCommand,
    new SetAttendanceCommandHandler(eventExistenceChecker, repositories.attendance, repositories.users),
  );
  dispatcher.register(
    CancelAttendanceCommand,
    new CancelAttendanceCommandHandler(eventExistenceChecker, repositories.attendance, repositories.users),
  );
  dispatcher.register(
    ListAttendeesQuery,
    new ListAttendeesQueryHandler(eventExistenceChecker, repositories.attendance, repositories.users, warn),
  );

  return dispatcher;
}

// Manual wiring, no DI container (ADR 0001): this function IS the visible
// dependency graph. Order: repositories -> Fastify app -> dispatcher (needs
// app.log for the warn seam) -> pre-handler -> routes + error handler. Split
// into buildRepositories + buildAppFromRepositories so integration tests can
// wire the same app graph around hand-picked repositories (e.g. pre-seeded
// in-memory adapters for the cross-adapter determinism check), without
// duplicating this wiring.
export function buildApp(config: Config): FastifyInstance {
  const repositories = buildRepositories(config);
  return buildAppFromRepositories(repositories, resolveLoggerOptions(config));
}

export function buildAppFromRepositories(
  repositories: Repositories,
  loggerOptions: LoggerOptions = { logger: false },
): FastifyInstance {
  const app = Fastify(loggerOptions);

  // Closure instead of a bound method reference: `app` is only fully wired
  // once this function returns, but by the time a request actually triggers
  // a warning, the closure already sees the real, ready-to-use logger.
  const dispatcher = buildDispatcher(repositories, (message) => app.log.warn(message));
  const identityPreHandler = createIdentityPreHandler(repositories.users);

  registerErrorHandler(app);
  registerEventRoutes(app, dispatcher);
  registerAttendanceRoutes(app, dispatcher, identityPreHandler);

  // Only the sqlite adapter owns a connection that needs releasing; the
  // in-memory adapters have nothing to close.
  if (repositories.db !== undefined) {
    const db = repositories.db;
    app.addHook('onClose', () => {
      db.close();
    });
  }

  return app;
}
