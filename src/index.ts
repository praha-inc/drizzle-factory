/* oxlint-disable @typescript-eslint/no-explicit-any */
import { createSequencer } from './helpers/create-sequencer';

import type { Column, InferInsertModel, QueryPromise, Table } from 'drizzle-orm';

type MaybePromise<T> = T | Promise<T>;

type _FixedArray<T, N extends number, R extends T[] = []> = R['length'] extends N ? R : _FixedArray<T, N, [...R, T]>;

type FixedArray<T, N extends number> = number extends N ? T[] : _FixedArray<T, N>;

type Override<T1, T2> = Omit<T1, keyof T2> & T2;

type OverrideArray<T1, T2 extends readonly unknown[]> = { -readonly [K in keyof T2]: Override<T1, T2[K]> };

// Both types are wrapped in a tuple because an unresolved name has an error type, which is `any` to this test, and
// a conditional type that tests an error type directly resolves to the error type instead of one of its branches.
type IsAny<T> = [0] extends [1 & T] ? true : false;

type ResolveValue<T> = {
  [K in keyof T]: T[K] extends () => Promise<infer R> ? R : T[K];
};

// A generated always as identity column is left out of the insert model, but the factory overrides the system value,
// so a value for it is inserted. A column generated from an expression never accepts a value and stays left out.
type IdentityKeys<TTable extends Table> = {
  [K in keyof TTable['_']['columns'] & string]: TTable['_']['columns'][K]['_']['identity'] extends 'always' ? K : never;
}[keyof TTable['_']['columns'] & string];

// The keys of the columns a factory inserts a value into: every column that is not generated from an expression.
// They are read from the columns, not from the insert model, whose keys TypeScript 5 does not always resolve.
// A column whose type does not say whether it is generated, as in a table typed as `PgTable`, counts as insertable.
type InsertableKeys<TTable extends Table> = {
  [K in keyof TTable['_']['columns'] & string]: undefined extends TTable['_']['columns'][K]['_']['generated'] ? K : never;
}[keyof TTable['_']['columns'] & string];

// The values a factory inserts. Most tables have no generated always as identity column, and their insert model is
// used as it is: a type that is not an intersection is cheaper for TypeScript to read the keys and the values of.
type InferInsert<TTable extends Table> = [IdentityKeys<TTable>] extends [never]
  ? Required<InferInsertModel<TTable>>
  : Required<InferInsertModel<TTable>> & { [K in IdentityKeys<TTable>]?: TTable['_']['columns'][K]['_']['data'] };

type ResolverParameters<Schema extends Record<string, Table>> = {
  sequence: number;
  use: <Factory extends DrizzleFactory<Schema, any, any, any, any>>(factory: Factory) => ReturnType<Factory>;
};

// A resolver returns, for each value, the value to insert or a function that returns it.
// The insert model is taken as a type parameter so that TypeScript resolves it once, not once for each mention of it.
// The values are not given a name of their own, so that an error message shows them, not the name.
type ResolverOf<Schema extends Record<string, Table>, Insert> = (parameters: ResolverParameters<Schema>) => {
  [K in keyof Insert]: Insert[K] | (() => MaybePromise<Insert[K]>);
};

// The value a resolver returns, or each of the values a seed returns.
type ResolvedValue<Resolver extends (parameters: never) => unknown>
  = Awaited<ReturnType<Resolver>> extends infer Value
    ? Value extends Array<infer Element> ? Element : Value
    : never;

// The keys of a value that are not allowed. A value without known keys, such as `any`, has no key to report.
// A key whose value is `any` is not reported either: a key that is half typed is a shorthand property of an unresolved
// name, whose type is `any`, and reporting it would make a call fail to resolve while the key is being typed.
// Most values have allowed keys only, so those are told apart first, without going through each of their keys.
type ExtraKeys<Value, Allowed> = Value extends unknown
  ? [keyof Value] extends [Allowed]
      ? never
      : string extends keyof Value
        ? never
        : { [K in keyof Value]-?: K extends Allowed ? never : IsAny<Value[K]> extends true ? never : K }[keyof Value]
  : never;

// A value is inferred as a type parameter, so its object is not checked for excess properties. Typing every key
// that is not allowed as `never` turns a value that would never be inserted, such as one for a column generated
// from an expression or for a key that is not a column, into a type error.
//
// The shape of this type is what keeps the completions of an editor working:
// - A value without a key to report resolves to `Valid`, which leaves the type expected of the value as it would be
//   without this check. Some editors, such as IntelliJ IDEA, do not ask TypeScript for the completions of a key:
//   they suggest the keys of the type TypeScript expects of the object, so that type has to stay a plain one.
// - The keys are mapped from the value itself, so that a key that is reported is not suggested back as a completion.
//   Only a key that some of the values of a union have and others lack needs a property of its own.
type Exact<Value, Allowed, Valid = unknown> = [ExtraKeys<Value, Allowed>] extends [never]
  ? Valid
  : { [K in keyof Value]: K extends ExtraKeys<Value, Allowed> ? never : unknown }
    & { [K in Exclude<ExtraKeys<Value, Allowed>, keyof Value>]?: never };

// A resolver without a key to report is expected to be what any resolver is, so that the type expected of the value
// it returns is the same as if the resolver were not checked. The condition wraps the whole function, not the value
// it returns, so that such a resolver is compared with the type it has already been compared with as its constraint,
// which TypeScript does not do twice. A seed is checked in the same way for the same reason.
type StrictResolver<
  Schema extends Record<string, Table>,
  Key extends keyof Schema,
  Resolver extends (parameters: never) => unknown,
> = [ExtraKeys<ReturnType<Resolver>, InsertableKeys<Schema[Key]>>] extends [never]
  ? DefineFactoryResolver<Schema, Key>
  : (parameters: ResolverParameters<Schema>) => Exact<ReturnType<Resolver>, InsertableKeys<Schema[Key]>>;

type StrictSeedValue<
  Schema extends Record<string, Table>,
  Key extends keyof Schema,
  Resolver extends (parameters: never) => unknown,
> = Exact<ResolvedValue<Resolver>, InsertableKeys<Schema[Key]>, never>;

type StrictSeedResolver<
  Schema extends Record<string, Table>,
  Key extends keyof Schema,
  Resolver extends (parameters: never) => unknown,
> = [StrictSeedValue<Schema, Key, Resolver>] extends [never]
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
type DatabaseSchema<Schema extends Record<string, Table>>
  = | { fullSchema: Schema }
    | { relations: { [K in keyof Schema]?: { table: Schema[K] } } };

export type Database<Schema extends Record<string, Table>> = {
  _: DatabaseSchema<Schema>;
  insert: (table: any) => InsertBuilder;
};

export type DatabaseOrFn<Schema extends Record<string, Table>> = Database<Schema> | (() => Database<Schema>);

export type DefineFactoryResolver<
  Schema extends Record<string, Table>,
  Key extends keyof Schema,
> = ResolverOf<Schema, InferInsert<Schema[Key]>>;

export type DefineFactorySeedResolver<
  Schema extends Record<string, Table>,
  Key extends keyof Schema,
> = (parameters: ResolverParameters<Schema>) => MaybePromise<Partial<InferInsert<Schema[Key]>> | Partial<InferInsert<Schema[Key]>>[]>;

// An editor completes a key against a value that is not inferred yet, which is `unknown`, and the key that is half
// typed is then an excess property of the insert model. Accepting any key for such a value keeps the call resolving
// to the same signature. The condition has to test the value itself, because TypeScript infers the value from its
// properties otherwise.
type Uninferred<Input> = Input extends object ? unknown : Record<string, unknown>;

// A function has no key to report, and TypeScript does not require a value that is intersected with the insert model
// to have a key in common with it, so a function would be accepted as a value unless it were rejected here.
type NotFunction<Input> = Input extends (...parameters: never) => unknown ? never : unknown;

// A table typed without its columns has no known key to check a value against.
type StrictInput<Input, Insert> = [keyof Insert] extends [never]
  ? unknown
  : Exact<Input, keyof Insert> & Uninferred<Input> & NotFunction<Input>;

// Each value is inferred on its own, so that a value an editor completes a key of does not take part in the inference
// and is suggested the keys of the insert model.
type StrictInputs<Inputs, Insert> = {
  [Index in keyof Inputs]: Inputs[Index] & Partial<Insert> & StrictInput<Inputs[Index], Insert>;
};

// The value or the values a call is reported against when no signature accepts them: what the signature that takes
// a value and the one that takes values expect, in one type.
type ReportedInput<Input, Insert> = Input & ([Input] extends [readonly unknown[]]
  ? StrictInputs<Input, Insert>
  : Partial<Insert> & StrictInput<Input, Insert>);

// The values are checked in the parameters, not in the constraints of the type parameters, because TypeScript does
// not report a key that is not allowed when the constraint of a type parameter tests the type parameter itself.
// The signatures that take values come before the one that takes a length, because TypeScript falls back on the
// first signature with a parameter when no signature matches, and an editor has nothing to suggest for a number.
//
// The last signature accepts nothing the signatures before it reject: it is there for its errors. When no signature
// matches, TypeScript reports the error of the last one, and the error of the signature that takes an array of a
// fixed length points at the first key of an object whichever key is wrong. The last signature takes an object and
// an array alike, so that the error points at the key or the value that is wrong. It takes more type parameters than
// a call may give as type arguments, so that a call with type arguments is still reported by the signature before it.
export type DrizzleFactoryCreateFunction<Insert, Base> = {
  (): Promise<Base>;
  <const Values extends readonly unknown[]>(values: StrictInputs<Values, Insert>): Promise<OverrideArray<Base, Values>>;
  <Input>(value: Input & Partial<Insert> & StrictInput<Input, Insert>): Promise<Override<Base, Input>>;
  <Length extends number>(length: Length): Promise<FixedArray<Base, Length>>;
  <Length extends number, Strict extends boolean = true, Value extends Partial<Insert> = Partial<Insert>>(
    values: Strict extends true
      ? FixedArray<Value & StrictInput<Value, Insert>, Length>
      : Array<Value & StrictInput<Value, Insert>>
  ): Promise<FixedArray<Base, Length>>;
  <Input, _Second, _Third, _Fourth>(
    value: ReportedInput<Input, Insert>
  ): Promise<[Input] extends [readonly unknown[]] ? OverrideArray<Base, Input> : Override<Base, Input>>;
};

export type DrizzleFactory<
  Schema extends Record<string, Table>,
  Key extends keyof Schema,
  Resolver extends DefineFactoryResolver<Schema, Key>,
  Traits extends Record<string, DefineFactoryResolver<Schema, Key>>,
  Seeds extends Record<string, DefineFactorySeedResolver<Schema, Key>>,
> = {
  (databaseOrFn: DatabaseOrFn<Schema>): {
    create: DrizzleFactoryCreateFunction<InferInsert<Schema[Key]>, ResolveValue<Awaited<ReturnType<Resolver>>>>;
    traits: {
      [K in keyof Traits]: {
        create: DrizzleFactoryCreateFunction<
          InferInsert<Schema[Key]>,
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
  Schema extends Record<string, Table>,
  Key extends keyof Schema,
  Resolver extends DefineFactoryResolver<Schema, Key>,
  Traits extends Record<string, DefineFactoryResolver<Schema, Key>>,
  Seeds extends Record<string, DefineFactorySeedResolver<Schema, Key>>,
> = {
  schema: Schema;
  table: Key;
  resolver: Resolver;
  traits?: Traits;
  seeds?: Seeds;
};

export const defineFactory = <
  Schema extends Record<string, Table>,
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
    const columns = Object.entries(schema[table]!) as Array<[string, Column]>;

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

    const insert = async <Value extends InferInsert<Schema[Key]>>(
      resolver: DefineFactoryResolver<Schema, Key>,
      values: Partial<InferInsert<Schema[Key]>>,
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
          const results: Array<InferInsert<Schema[Key]>> = [];
          for (let index = 0; index < value; index++) {
            results.push(await insert(resolver, {}));
          }
          return results;
        }

        if (Array.isArray(value)) {
          const results: Array<InferInsert<Schema[Key]>> = [];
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
