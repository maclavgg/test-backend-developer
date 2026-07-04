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

type Handler = CommandHandler<any, any> | QueryHandler<any, any>;
type Ctor<T> = new (...args: any[]) => T;

// Port (design §3.2 / ADR 0004): the bus is itself a hexagonal port. The
// in-memory, synchronous implementation lives in shared/infrastructure/bus
// as an adapter; a future async/queue-backed adapter would satisfy this same
// contract without touching domain or application code.
export interface Dispatcher {
  register<T extends Command | Query>(type: Ctor<T>, handler: Handler): void;
  dispatch<R>(message: Command | Query): Promise<R>;
}
