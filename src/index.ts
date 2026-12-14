/* oxlint-disable @typescript-eslint/no-explicit-any */
import { createSequencer } from './helpers/create-sequencer';

import type { Column, InferInsertModel, QueryPromise, Table } from 'drizzle-orm';

type MaybePromise<T> = T | Promise<T>;

type _FixedArray<T, N extends number, R extends T[] = []> = R['length'] extends N ? R : _FixedArray<T, N, [...R, T]>;

type FixedArray<T, N extends number> = number extends N ? T[] : _FixedArray<T, N>;

type Override<T1, T2> = Omit<T1, keyof T2> & T2;

type OverrideArray<T1, T2 extends readonly unknown[]> = { -readonly [K in keyof T2]: Override<T1, T2[K]> };

// Both sides are wrapped in a tuple: an unresolved name has an error type, and a conditional type that tests an
// error type directly resolves to the error type instead of one of its branches.
type IsAny<T> = [0] extends [1 & T] ? true : false;

type ResolveValue<T> = {
  [K in keyof T]: T[K] extends () => Promise<infer R> ? R : T[K];
};

type IdentityKeys<TTable extends Table> = {
  [K in keyof TTable['_']['columns'] & string]: TTable['_']['columns'][K]['_']['identity'] extends 'always' ? K : never;
}[keyof TTable['_']['columns'] & string];

// The columns that are not generated from an expression. They are read from the columns, not from the insert model,
// whose keys TypeScript 5 does not always resolve.
type InsertableKeys<TTable extends Table> = {
  // `undefined extends` counts a column in when its type does not say whether it is generated, as in `PgTable`.
  [K in keyof TTable['_']['columns'] & string]: undefined extends TTable['_']['columns'][K]['_']['generated'] ? K : never;
}[keyof TTable['_']['columns'] & string];

type InferInsert<TTable extends Table> = [IdentityKeys<TTable>] extends [never]
  // Most tables take this branch: a type that is not an intersection is cheaper for TypeScript to read.
  ? Required<InferInsertModel<TTable>>
  // The insert model leaves a generated always as identity column out, but the factory overrides the system value,
  // so a value for it is inserted.
  : Required<InferInsertModel<TTable>> & { [K in IdentityKeys<TTable>]?: TTable['_']['columns'][K]['_']['data'] };

// A schema may hold more than tables, such as views. Only its tables can be given to a factory.
type TableKeys<Schema> = { [K in keyof Schema]: Schema[K] extends Table ? K : never }[keyof Schema];

type TableOf<Schema, Key extends keyof Schema> = Extract<Schema[Key], Table>;

type ResolverParameters<Schema extends Record<string, unknown>> = {
  sequence: number;
  use: <Factory extends DrizzleFactory<Schema, any, any, any, any>>(factory: Factory) => ReturnType<Factory>;
};

// The insert model is a type parameter so that TypeScript resolves it once, not once for each mention of it.
// The returned object is not given a name of its own, so that an error message shows its columns, not the name.
type ResolverOf<Schema extends Record<string, unknown>, Insert> = (parameters: ResolverParameters<Schema>) => {
  [K in keyof Insert]: Insert[K] | (() => MaybePromise<Insert[K]>);
};

type ResolvedValue<Resolver extends (parameters: never) => unknown>
  = Awaited<ReturnType<Resolver>> extends infer Value
    ? Value extends Array<infer Element> ? Element : Value
    : never;

type ExtraKeys<Value, Allowed> = Value extends unknown
  // Most values have allowed keys only, and are told apart here without going through each of their keys.
  ? [keyof Value] extends [Allowed]
      ? never
      // A value without known keys, such as `any`, has no key to report.
      : string extends keyof Value
        ? never
        // A key whose value is `any` is not reported: a key that is half typed is a shorthand property of an
        // unresolved name, whose type is `any`, and reporting it would make a call fail to resolve while it is typed.
        : { [K in keyof Value]-?: K extends Allowed ? never : IsAny<Value[K]> extends true ? never : K }[keyof Value]
  : never;

// A value inferred as a type parameter is not checked for excess properties, so a key that is not allowed is typed
// as `never` to turn a value that would never be inserted into a type error.
type Exact<Value, Allowed, Valid = unknown> = [ExtraKeys<Value, Allowed>] extends [never]
  // Leaves the type expected of the value as it is without this check. Some editors, such as IntelliJ IDEA, suggest
  // the keys of that type instead of asking TypeScript for completions, so it has to stay a plain type.
  ? Valid
  // Mapped from the value itself, so that a key that is reported is not suggested back as a completion.
  : { [K in keyof Value]: K extends ExtraKeys<Value, Allowed> ? never : unknown }
    // A key that only some of the values of a union have is not a key of the union, and needs a property of its own.
    & { [K in Exclude<ExtraKeys<Value, Allowed>, keyof Value>]?: never };

type StrictResolver<
  Schema extends Record<string, unknown>,
  Key extends keyof Schema,
  Resolver extends (parameters: never) => unknown,
> = [ExtraKeys<ReturnType<Resolver>, InsertableKeys<TableOf<Schema, Key>>>] extends [never]
  // The type the resolver has already been compared with as its constraint: TypeScript does not compare them twice,
  // and the type expected of the value the resolver returns stays as it is without this check.
  ? DefineFactoryResolver<Schema, Key>
  : (parameters: ResolverParameters<Schema>) => Exact<ReturnType<Resolver>, InsertableKeys<TableOf<Schema, Key>>>;

type StrictSeedValue<
  Schema extends Record<string, unknown>,
  Key extends keyof Schema,
  Resolver extends (parameters: never) => unknown,
> = Exact<ResolvedValue<Resolver>, InsertableKeys<TableOf<Schema, Key>>, never>;

type StrictSeedResolver<
  Schema extends Record<string, unknown>,
  Key extends keyof Schema,
  Resolver extends (parameters: never) => unknown,
> = [StrictSeedValue<Schema, Key, Resolver>] extends [never]
  // For the same reasons as in `StrictResolver`.
  ? DefineFactorySeedResolver<Schema, Key>
  : (parameters: ResolverParameters<Schema>) => MaybePromise<
    StrictSeedValue<Schema, Key, Resolver> | Array<StrictSeedValue<Schema, Key, Resolver>>
    >;

type InsertBuilder = {
  values: (values: any) => QueryPromise<unknown>;
  overridingSystemValue?: () => InsertBuilder;
};

// drizzle-orm v0 exposes the schema passed to `drizzle()` as `fullSchema`, while v1 exposes only the relations.
// The relations are optional so that a v1 database created without relations is also accepted.
type DatabaseSchema<Schema extends Record<string, unknown>>
  = | { fullSchema: Schema }
    | { relations: { [K in keyof Schema]?: { table: Schema[K] } } };

export type Database<Schema extends Record<string, unknown>> = {
  _: DatabaseSchema<Schema>;
  insert: (table: any) => InsertBuilder;
};

export type DatabaseOrFn<Schema extends Record<string, unknown>> = Database<Schema> | (() => Database<Schema>);

export type DefineFactoryResolver<
  Schema extends Record<string, unknown>,
  Key extends keyof Schema,
> = ResolverOf<Schema, InferInsert<TableOf<Schema, Key>>>;

export type DefineFactorySeedResolver<
  Schema extends Record<string, unknown>,
  Key extends keyof Schema,
> = (parameters: ResolverParameters<Schema>) => MaybePromise<Partial<InferInsert<TableOf<Schema, Key>>> | Partial<InferInsert<TableOf<Schema, Key>>>[]>;

// An editor completes a key against a value that is not inferred yet, which is `unknown`, and the key that is half
// typed is then an excess property of the insert model. Accepting any key for such a value keeps the call resolving
// to the same signature. The condition tests the value itself, because TypeScript infers the value from its
// properties otherwise.
type Uninferred<Input> = Input extends object ? unknown : Record<string, unknown>;

// A function has no key to report, and TypeScript does not require a value that is intersected with the insert model
// to have a key in common with it, so a function would be accepted as a value unless it were rejected here.
type NotFunction<Input> = Input extends (...parameters: never) => unknown ? never : unknown;

type StrictInput<Input, Insert> = [keyof Insert] extends [never]
  // A table typed without its columns has no known key to check a value against.
  ? unknown
  : Exact<Input, keyof Insert> & Uninferred<Input> & NotFunction<Input>;

// Each value is inferred on its own, so that a value an editor completes a key of does not take part in the inference
// and is suggested the keys of the insert model.
type StrictInputs<Inputs, Insert> = {
  [Index in keyof Inputs]: Inputs[Index] & Partial<Insert> & StrictInput<Inputs[Index], Insert>;
};

// The value is inferred from `Input &`, because TypeScript does not reliably infer a type parameter from a condition
// that tests it.
type ReportedInput<Input, Insert> = Input & ([Input] extends [readonly unknown[]]
  ? StrictInputs<Input, Insert>
  : Partial<Insert> & StrictInput<Input, Insert>);

export type DrizzleFactoryCreateFunction<Insert, Base> = {
  (): Promise<Base>;
  // The values are checked in the parameter, not in the constraint of the type parameter, because TypeScript does not
  // report a key that is not allowed when the constraint of a type parameter tests the type parameter itself.
  <const Values extends readonly unknown[]>(values: StrictInputs<Values, Insert>): Promise<OverrideArray<Base, Values>>;
  <Input>(value: Input & Partial<Insert> & StrictInput<Input, Insert>): Promise<Override<Base, Input>>;
  // Comes after the signatures that take values: when no signature matches, TypeScript falls back on the first one
  // with a parameter, and an editor has nothing to suggest for a number.
  <Length extends number>(length: Length): Promise<FixedArray<Base, Length>>;
  <Length extends number, Strict extends boolean = true, Value extends Partial<Insert> = Partial<Insert>>(
    values: Strict extends true
      ? FixedArray<Value & StrictInput<Value, Insert>, Length>
      : Array<Value & StrictInput<Value, Insert>>
  ): Promise<FixedArray<Base, Length>>;
  // Accepts nothing the signatures above reject: it is there for its error. When no signature matches, TypeScript
  // reports the error of the last one, and the error of the signature above points at the first key of an object
  // whichever key is wrong. The unused type parameters are more than a call may give as type arguments, so that a
  // call with type arguments is still reported by the signature above.
  <Input, _Second, _Third, _Fourth>(
    value: ReportedInput<Input, Insert>
  ): Promise<[Input] extends [readonly unknown[]] ? OverrideArray<Base, Input> : Override<Base, Input>>;
};

export type DrizzleFactory<
  Schema extends Record<string, unknown>,
  Key extends keyof Schema,
  Resolver extends DefineFactoryResolver<Schema, Key>,
  Traits extends Record<string, DefineFactoryResolver<Schema, Key>>,
  Seeds extends Record<string, DefineFactorySeedResolver<Schema, Key>>,
> = {
  (databaseOrFn: DatabaseOrFn<Schema>): {
    create: DrizzleFactoryCreateFunction<InferInsert<TableOf<Schema, Key>>, ResolveValue<Awaited<ReturnType<Resolver>>>>;
    traits: {
      [K in keyof Traits]: {
        create: DrizzleFactoryCreateFunction<
          InferInsert<TableOf<Schema, Key>>,
          ResolveValue<Awaited<ReturnType<Traits[K]>>>
        >;
      };
    };
    seeds: {
      [K in keyof Seeds]: {
        create: () => Promise<
          Awaited<ReturnType<Seeds[K]>> extends Array<any>
            ? OverrideArray<ResolveValue<Awaited<ReturnType<Resolver>>>, Awaited<ReturnType<Seeds[K]>>>
            : Override<ResolveValue<Awaited<ReturnType<Resolver>>>, Awaited<ReturnType<Seeds[K]>>>
        >;
      };
    };
  };
  resetSequence: () => void;
};

export type DefineFactoryOptions<
  Schema extends Record<string, unknown>,
  Key extends keyof Schema,
  Resolver extends DefineFactoryResolver<Schema, Key>,
  Traits extends Record<string, DefineFactoryResolver<Schema, Key>>,
  Seeds extends Record<string, DefineFactorySeedResolver<Schema, Key>>,
> = {
  schema: Schema;
  // Checked here, not in the constraint of `Key`: TypeScript does not reject a view given as `table` when the keys of
  // tables are the constraint of `Key`. A key that is not a table is reported against the keys of the tables, so that
  // the error names them.
  table: Key extends TableKeys<Schema> ? Key : TableKeys<Schema>;
  resolver: Resolver;
  traits?: Traits;
  seeds?: Seeds;
};

export const defineFactory = <
  Schema extends Record<string, unknown>,
  Key extends keyof Schema,
  Resolver extends DefineFactoryResolver<Schema, Key> & StrictResolver<Schema, Key, Resolver>,
  Traits extends Record<string, DefineFactoryResolver<Schema, Key>> & { [K in keyof Traits]: StrictResolver<Schema, Key, Traits[K]> },
  Seeds extends Record<string, DefineFactorySeedResolver<Schema, Key>> & { [K in keyof Seeds]: StrictSeedResolver<Schema, Key, Seeds[K]> },
>({
  schema,
  table,
  resolver,
  traits,
  seeds,
}: DefineFactoryOptions<Schema, Key, Resolver, Traits, Seeds>): DrizzleFactory<Schema, Key, Resolver, Traits, Seeds> => {
  const sequencer = createSequencer();
  const factory: DrizzleFactory<Schema, Key, Resolver, Traits, Seeds> = (databaseOrFn) => {
    const columns = Object.entries(schema[table] as TableOf<Schema, Key>) as Array<[string, Column]>;

    // `OVERRIDING SYSTEM VALUE` only applies to identity columns.
    const hasSystemValueColumn = columns.some(([, column]) => column.generatedIdentity?.type === 'always');

    // Columns generated from an expression never accept a value, and drizzle-orm v1 stops omitting them from the
    // insert once the system value is overridden. The types reject a value for them, and one that gets past the
    // types is neither resolved nor inserted. The condition mirrors the one drizzle-orm uses to omit a column.
    const generatedKeys = new Set(
      columns
        .filter(([, column]) => column.generated !== undefined && column.generated.type !== 'byDefault')
        .map(([key]) => key),
    );

    const insert = async <Value extends InferInsert<TableOf<Schema, Key>>>(
      resolver: DefineFactoryResolver<Schema, Key>,
      values: Partial<InferInsert<TableOf<Schema, Key>>>,
    ): Promise<Value> => {
      const built = resolver({
        sequence: sequencer(),
        // oxlint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        use: (factory) => factory(databaseOrFn),
      });

      const specifiedValues = Object.fromEntries(
        Object.entries(values).filter(([key]) => !generatedKeys.has(key)),
      );
      const insertValues = {
        ...specifiedValues,
        ...Object.fromEntries(
          await Promise.all(
            Object.entries(built)
              .filter(([key]) => !generatedKeys.has(key) && !Object.hasOwn(specifiedValues, key))
              .map(async ([key, value]) => {
                // oxlint-disable-next-line @typescript-eslint/no-unsafe-return,@typescript-eslint/no-unsafe-call
                return [key, typeof value === 'function' ? await value() : value];
              }),
          ),
        ),
      } as Value;

      const database = typeof databaseOrFn === 'function' ? databaseOrFn() : databaseOrFn;
      const builder = database.insert(schema[table]);
      if (hasSystemValueColumn && 'overridingSystemValue' in builder) builder.overridingSystemValue();
      return builder.values(insertValues).then(() => insertValues);
    };

    const defineCreateFunction = (
      resolver: DefineFactoryResolver<Schema, Key>,
    ) => {
      return async (value: unknown) => {
        if (!value) {
          return await insert(resolver, {});
        }

        if (typeof value === 'number') {
          const results: Array<InferInsert<TableOf<Schema, Key>>> = [];
          for (let index = 0; index < value; index++) {
            results.push(await insert(resolver, {}));
          }
          return results;
        }

        if (Array.isArray(value)) {
          const results: Array<InferInsert<TableOf<Schema, Key>>> = [];
          for (const item of value) {
            // oxlint-disable-next-line @typescript-eslint/no-unsafe-argument
            results.push(await insert(resolver, item));
          }
          return results;
        }

        return await insert(resolver, value);
      };
    };

    const defineSeedFunction = (
      seedResolver: DefineFactorySeedResolver<Schema, Key>,
    ) => {
      const create = defineCreateFunction(resolver);
      return async () => {
        const seed = await seedResolver({
          sequence: sequencer.current(),
          // oxlint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-expect-error
          use: (factory) => factory(databaseOrFn),
        });
        return Array.isArray(seed) ? create(seed) : create(seed);
      };
    };

    return {
      // oxlint-disable-next-line @typescript-eslint/no-unsafe-assignment
      create: defineCreateFunction(resolver) as any,
      // oxlint-disable-next-line @typescript-eslint/no-unsafe-assignment
      traits: Object.fromEntries(
        Object.entries(traits || {}).map(([key, traitResolver]) => [
          key,
          {
            create: defineCreateFunction(traitResolver),
          },
        ]),
      ) as any,
      // oxlint-disable-next-line @typescript-eslint/no-unsafe-assignment
      seeds: Object.fromEntries(
        Object.entries(seeds || {}).map(([key, seedResolver]) => [
          key,
          {
            create: defineSeedFunction(seedResolver),
          },
        ]),
      ) as any,
    };
  };

  factory.resetSequence = sequencer.reset;
  return factory;
};

export type ComposedDrizzleFactory<
  Factories extends { [Key in keyof Factories]: DrizzleFactory<any, Key, any, any, any> },
  Schema extends Parameters<Factories[keyof Factories]>[0] extends DatabaseOrFn<infer S> ? S : never,
> = {
  (DatabaseOrFn: DatabaseOrFn<Schema>): {
    [Key in keyof Factories]: ReturnType<Factories[Key]>;
  };
  resetSequence: () => void;
};

export const composeFactory = <
  Factories extends { [Key in keyof Factories]: DrizzleFactory<any, Key, any, any, any> },
  Schema extends Parameters<Factories[keyof Factories]>[0] extends DatabaseOrFn<infer S> ? S : never,
>(factories: Factories): ComposedDrizzleFactory<Factories, Schema> => {
  const factory: ComposedDrizzleFactory<Factories, Schema> = (databaseOrFn) => {
    const result: Record<string, unknown> = {};
    for (const key in factories) {
      result[key] = factories[key](databaseOrFn);
    }
    return result as ReturnType<ComposedDrizzleFactory<Factories, Schema>>;
  };

  factory.resetSequence = () => {
    for (const key in factories) {
      factories[key].resetSequence();
    }
  };

  return factory;
};
