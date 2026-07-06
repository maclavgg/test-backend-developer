// Marker interfaces. They carry no members: the type itself is the contract
// that lets the Dispatcher and handlers agree on "this is a command/query".
export interface Command {}
export interface Query {}

export interface CommandHandler<C extends Command, R = void> {
  execute(command: C): Promise<R>;
}

export interface QueryHandler<Q extends Query, R> {
  execute(query: Q): Promise<R>;
}

type Ctor<T> = new (...args: any[]) => T;

// Port (ADR 0004): the bus is itself a hexagonal port. The in-memory,
// synchronous implementation lives in shared/infrastructure/bus as an
// adapter; a future async/queue-backed adapter would satisfy this same
// contract without touching domain or application code.
export interface Dispatcher {
  // Ties the handler's message type to the registered constructor's type as
  // far as TS generics allow: passing a SetAttendanceCommand ctor together
  // with a handler for a different command/query is a compile error. See
  // ADR 0004 for the internal type-erasure tradeoff this still has at
  // dispatch time.
  register<C extends Command | Query, R>(
    type: Ctor<C>,
    handler: CommandHandler<C & Command, R> | QueryHandler<C & Query, R>,
  ): void;
  dispatch<R>(message: Command | Query): Promise<R>;
}
