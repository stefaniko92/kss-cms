import * as migration_20261130_224640_baseline from './20261130_224640_baseline';

export const migrations = [
  {
    up: migration_20261130_224640_baseline.up,
    down: migration_20261130_224640_baseline.down,
    name: '20261130_224640_baseline'
  },
];
