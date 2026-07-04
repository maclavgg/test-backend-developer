import { describe, expect, it } from 'vitest';

import { InMemoryDispatcher } from '../../../../../src/shared/infrastructure/bus/InMemoryDispatcher.js';
import type { Command, CommandHandler, Query, QueryHandler } from '../../../../../src/shared/domain/bus/types.js';

class GreetCommand implements Command {
  constructor(public readonly name: string) {}
}

class GreetCommandHandler implements CommandHandler<GreetCommand, string> {
  async execute(command: GreetCommand): Promise<string> {
    return `hello ${command.name}`;
  }
}

class FarewellQuery implements Query {
  constructor(public readonly name: string) {}
}

class FarewellQueryHandler implements QueryHandler<FarewellQuery, string> {
  async execute(query: FarewellQuery): Promise<string> {
    return `bye ${query.name}`;
  }
}

describe('InMemoryDispatcher', () => {
  it('dispatches to the handler registered for the message class', async () => {
    const dispatcher = new InMemoryDispatcher();
    dispatcher.register(GreetCommand, new GreetCommandHandler());

    const result = await dispatcher.dispatch<string>(new GreetCommand('world'));

    expect(result).toBe('hello world');
  });

  it('throws when no handler is registered for the message class', async () => {
    const dispatcher = new InMemoryDispatcher();

    const act = () => dispatcher.dispatch(new GreetCommand('world'));

    await expect(act()).rejects.toThrow();
  });

  it('routes distinct message classes to their own distinct handlers', async () => {
    const dispatcher = new InMemoryDispatcher();
    dispatcher.register(GreetCommand, new GreetCommandHandler());
    dispatcher.register(FarewellQuery, new FarewellQueryHandler());

    const greetResult = await dispatcher.dispatch<string>(new GreetCommand('ana'));
    const farewellResult = await dispatcher.dispatch<string>(new FarewellQuery('ana'));

    expect(greetResult).toBe('hello ana');
    expect(farewellResult).toBe('bye ana');
  });
});
