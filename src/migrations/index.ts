import * as migration_20261130_224640_baseline from './20261130_224640_baseline';
import * as migration_20261201_154146_meni from './20261201_154146_meni';
import * as migration_20261201_221419_klubovi from './20261201_221419_klubovi';
import * as migration_20261204_224031_uloga_urednik_saveza from './20261204_224031_uloga_urednik_saveza';
import * as migration_20261211_232253_seo_i_analitika from './20261211_232253_seo_i_analitika';
import * as migration_20261212_124926_baner_aktivan from './20261212_124926_baner_aktivan';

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
    name: '20261204_224031_uloga_urednik_saveza',
  },
  {
    up: migration_20261211_232253_seo_i_analitika.up,
    down: migration_20261211_232253_seo_i_analitika.down,
    name: '20261211_232253_seo_i_analitika',
  },
  {
    up: migration_20261212_124926_baner_aktivan.up,
    down: migration_20261212_124926_baner_aktivan.down,
    name: '20261212_124926_baner_aktivan'
  },
];
