# @praha/drizzle-factory

## 1.6.0

### Minor Changes

- [#449](https://github.com/praha-inc/drizzle-factory/pull/449) [`e153afc`](https://github.com/praha-inc/drizzle-factory/commit/e153afc775239d3324b1a20b7e555f1b9675946f) Thanks [@Karibash](https://github.com/Karibash)! - Accept a schema that contains views, and ignore them: only a table can be given as `table`

## 1.5.0

### Minor Changes

- [#413](https://github.com/praha-inc/drizzle-factory/pull/413) [`4d8e261`](https://github.com/praha-inc/drizzle-factory/commit/4d8e261c133e0ba97c46f893b060aa0d7cb770ae) Thanks [@Karibash](https://github.com/Karibash)! - Support Drizzle ORM v1 RC

- [#415](https://github.com/praha-inc/drizzle-factory/pull/415) [`a830ec4`](https://github.com/praha-inc/drizzle-factory/commit/a830ec42729e2cbc12e65a2555ffb29d0d0967b8) Thanks [@Karibash](https://github.com/Karibash)! - Reject values for generated columns and keys that are not columns at the type level, and accept values for identity columns
  
  Strengthen the type inference of the values passed to `create`, so that an editor completes their keys while they are being typed, including in the elements of an array

### Patch Changes

- [#415](https://github.com/praha-inc/drizzle-factory/pull/415) [`d9b252c`](https://github.com/praha-inc/drizzle-factory/commit/d9b252cf2b40c1d1ea53288920a32b60434cb128) Thanks [@Karibash](https://github.com/Karibash)! - Override the system value only for identity columns, and stop inserting values into generated columns

- [#426](https://github.com/praha-inc/drizzle-factory/pull/426) [`f45fea7`](https://github.com/praha-inc/drizzle-factory/commit/f45fea7d9ea6720f63fdb03bd5c8a8bf194bfd71) Thanks [@Karibash](https://github.com/Karibash)! - Exclude type test files from the build output

- [#411](https://github.com/praha-inc/drizzle-factory/pull/411) [`8b1145e`](https://github.com/praha-inc/drizzle-factory/commit/8b1145e530d87af585d31fa8858a443b622d8fad) Thanks [@Karibash](https://github.com/Karibash)! - Remove unused type definition files

## 1.4.2

### Patch Changes

- [#206](https://github.com/praha-inc/drizzle-factory/pull/206) [`2e25eef`](https://github.com/praha-inc/drizzle-factory/commit/2e25eef106245b6c587ff37cd8487f364bc646d8) Thanks [@Karibash](https://github.com/Karibash)! - Move the type definitions to index.ts

## 1.4.1

### Patch Changes

- [#170](https://github.com/praha-inc/drizzle-factory/pull/170) [`ad27636`](https://github.com/praha-inc/drizzle-factory/commit/ad276363b87da0010cc8792a77d9f9b79fb158f9) Thanks [@Karibash](https://github.com/Karibash)! - Add file extensions to import paths in TypeScript declaration files

## 1.4.0

### Minor Changes

- [#166](https://github.com/praha-inc/drizzle-factory/pull/166) [`ecb7cb2`](https://github.com/praha-inc/drizzle-factory/commit/ecb7cb2a2a3aca482153c50a77064c6ed9461dd1) Thanks [@Karibash](https://github.com/Karibash)! - Add seed feature

### Patch Changes

- [#164](https://github.com/praha-inc/drizzle-factory/pull/164) [`e01f3fc`](https://github.com/praha-inc/drizzle-factory/commit/e01f3fc6239c97775a60ddffbbee96c98f04d535) Thanks [@Karibash](https://github.com/Karibash)! - Fix issue where trait option type inference was not working

- [#167](https://github.com/praha-inc/drizzle-factory/pull/167) [`7defe8c`](https://github.com/praha-inc/drizzle-factory/commit/7defe8c32b048b96a0a04500818b47f115c95760) Thanks [@Karibash](https://github.com/Karibash)! - Change seeds API to use .create() method for consistency

- [#169](https://github.com/praha-inc/drizzle-factory/pull/169) [`732cb1b`](https://github.com/praha-inc/drizzle-factory/commit/732cb1b99935221474ba4cb5a2245538083782c1) Thanks [@Karibash](https://github.com/Karibash)! - Fix issue where using const assertions in resolver breaks the types of traits and seeds

## 1.3.1

### Patch Changes

- [#161](https://github.com/praha-inc/drizzle-factory/pull/161) [`b6a4d6a`](https://github.com/praha-inc/drizzle-factory/commit/b6a4d6a318840c833e7d8c0d17bb331d6b756cee) Thanks [@Karibash](https://github.com/Karibash)! - Make the function call when a database is needed

## 1.3.0

### Minor Changes

- [#159](https://github.com/praha-inc/drizzle-factory/pull/159) [`fe2d8a2`](https://github.com/praha-inc/drizzle-factory/commit/fe2d8a266a773067d8c597d1937e32e765eebff1) Thanks [@Karibash](https://github.com/Karibash)! - Add support for function-based database parameter in composeFactory

## 1.2.1

### Patch Changes

- [#144](https://github.com/praha-inc/drizzle-factory/pull/144) [`26d0da3`](https://github.com/praha-inc/drizzle-factory/commit/26d0da3e3622839668d669d1b14ecfe97ee84f24) Thanks [@Karibash](https://github.com/Karibash)! - Fix the bug causing type errors in composeFactory

## 1.2.0

### Minor Changes

- [#134](https://github.com/praha-inc/drizzle-factory/pull/134) [`d49d579`](https://github.com/praha-inc/drizzle-factory/commit/d49d579369df2890a9eee5c290b55f9f902f5e16) Thanks [@Karibash](https://github.com/Karibash)! - Add overridingSystemValue support for database inserts

## 1.1.2

### Patch Changes

- [#97](https://github.com/praha-inc/drizzle-factory/pull/97) [`8d4d4b6`](https://github.com/praha-inc/drizzle-factory/commit/8d4d4b6514e9d7e128646782ede8fe3d6972285d) Thanks [@Karibash](https://github.com/Karibash)! - Fix sideEffects was not boolean

## 1.1.1

### Patch Changes

- [#91](https://github.com/praha-inc/drizzle-factory/pull/91) [`22d9186`](https://github.com/praha-inc/drizzle-factory/commit/22d9186f4fc626de89b3798d6d2001b8fd808ccc) Thanks [@Karibash](https://github.com/Karibash)! - Make it explicitly stated that there are no side effects

## 1.1.0

### Minor Changes

- [#84](https://github.com/praha-inc/drizzle-factory/pull/84) [`1a0629e`](https://github.com/praha-inc/drizzle-factory/commit/1a0629eb29f2c34932e3048b9015afeb0a937159) Thanks [@Karibash](https://github.com/Karibash)! - Improve type inference for factory return values

- [#82](https://github.com/praha-inc/drizzle-factory/pull/82) [`a9113db`](https://github.com/praha-inc/drizzle-factory/commit/a9113db9bf1eff7e590b12c2287a8feb3d28aac5) Thanks [@Karibash](https://github.com/Karibash)! - Make it possible to reset the sequence number

## 1.0.3

### Patch Changes

- [#75](https://github.com/praha-inc/drizzle-factory/pull/75) [`a6b00f9`](https://github.com/praha-inc/drizzle-factory/commit/a6b00f961aa2474596dd8908e6b0c593249e18a6) Thanks [@kmymso](https://github.com/kmymso)! - Fix type error caused by duplicate column name

## 1.0.2

### Patch Changes

- [#24](https://github.com/praha-inc/drizzle-factory/pull/24) [`8dc9fd0`](https://github.com/praha-inc/drizzle-factory/commit/8dc9fd0b66e877e5fa7097b41849d93e8a9dc0e9) Thanks [@kmymso](https://github.com/kmymso)! - Allow any 0.x version of drizzle-orm in peerDependencies

## 1.0.1

### Patch Changes

- [#6](https://github.com/praha-inc/drizzle-factory/pull/6) [`870df17`](https://github.com/praha-inc/drizzle-factory/commit/870df177401a524c11f029fc0ab90c4d3d7fd507) Thanks [@Karibash](https://github.com/Karibash)! - Fix a bug that schema type inference may not work in composeFactory function

## 1.0.0

### Major Changes

- [`d6e8a01`](https://github.com/praha-inc/drizzle-factory/commit/d6e8a013021b3238856de5373f0ab0c4e62803dd) Thanks [@Karibash](https://github.com/Karibash)! - First release
