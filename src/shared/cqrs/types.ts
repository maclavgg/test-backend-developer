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
