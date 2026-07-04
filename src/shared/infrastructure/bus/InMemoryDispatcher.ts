import type { Command, CommandHandler, Dispatcher, Query, QueryHandler } from '../../domain/bus/types.js';

type Handler = CommandHandler<any, any> | QueryHandler<any, any>;
type Ctor<T> = new (...args: any[]) => T;

/**
 * Hand-rolled CQRS bus. A single Map keyed by the message CLASS (not a
 * string) routes both commands and queries to their handler. No middlewares:
 * cross-cutting concerns (logging, errors) live at the HTTP boundary, not here.
 * Adapter for the `Dispatcher` port (shared/domain/bus): synchronous,
 * in-process. Swapping it for an async/queue-backed implementation would not
 * touch domain or application code (ADR 0004).
 */
export class InMemoryDispatcher implements Dispatcher {
  private readonly handlers = new Map<Function, Handler>();

  register<T extends Command | Query>(type: Ctor<T>, handler: Handler): void {
    this.handlers.set(type, handler);
  }

  async dispatch<R>(message: Command | Query): Promise<R> {
    const handler = this.handlers.get(message.constructor);
    if (!handler) {
      throw new Error(`No handler for ${message.constructor.name}`);
    }
    return handler.execute(message as any) as Promise<R>;
  }
}
