import * as migration_20261130_224640_baseline from './20261130_224640_baseline';
import * as migration_20261201_154146_meni from './20261201_154146_meni';

export const migrations = [
  {
    up: migration_20261130_224640_baseline.up,
    down: migration_20261130_224640_baseline.down,
    name: '20261130_224640_baseline',
  },
  {
    up: migration_20261201_154146_meni.up,
    down: migration_20261201_154146_meni.down,
    name: '20261201_154146_meni'
  },
];
