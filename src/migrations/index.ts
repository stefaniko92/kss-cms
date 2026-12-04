import * as migration_20261130_224640_baseline from './20261130_224640_baseline';
import * as migration_20261201_154146_meni from './20261201_154146_meni';
import * as migration_20261201_221419_klubovi from './20261201_221419_klubovi';
import * as migration_20261204_224031_uloga_urednik_saveza from './20261204_224031_uloga_urednik_saveza';

export const migrations = [
  {
    up: migration_20261130_224640_baseline.up,
    down: migration_20261130_224640_baseline.down,
    name: '20261130_224640_baseline',
  },
  {
    up: migration_20261201_154146_meni.up,
    down: migration_20261201_154146_meni.down,
    name: '20261201_154146_meni',
  },
  {
    up: migration_20261201_221419_klubovi.up,
    down: migration_20261201_221419_klubovi.down,
    name: '20261201_221419_klubovi',
  },
  {
    up: migration_20261204_224031_uloga_urednik_saveza.up,
    down: migration_20261204_224031_uloga_urednik_saveza.down,
    name: '20261204_224031_uloga_urednik_saveza'
  },
];
