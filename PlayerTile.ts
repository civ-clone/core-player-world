import {
  AdditionalDataRegistry,
  instance as additionalDataRegistryInstance,
} from '@civ-clone/core-data-object/AdditionalDataRegistry';
import {
  DataObject,
  IDataObject,
} from '@civ-clone/core-data-object/DataObject';
import AdditionalData from '@civ-clone/core-data-object/AdditionalData';
import Player from '@civ-clone/core-player/Player';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
import Yield from '@civ-clone/core-yield/Yield';

export interface IPlayerTile extends IDataObject {
  isCoast(): boolean;
  onHydrated(): void;
  isLand(): boolean;
  isWater(): boolean;
  terrain(): Terrain;
  tile(): Tile;
  update(): void;
  x(): number;
  y(): number;
  yields(): Yield[];
}

/**
 * What each registry has to say of a `Tile`, by name, as it was when a tile
 * last looked: what the methods below read.
 */
const additionalDataOf: WeakMap<
  AdditionalDataRegistry,
  Map<string, AdditionalData>
> = new WeakMap();

export class PlayerTile extends DataObject implements IPlayerTile {
  static readonly transient = ['_additionalDataRegistry'];
  private _additionalDataRegistry: AdditionalDataRegistry;
  private _player: Player;
  private _tile: Tile;

  constructor(
    tile: Tile,
    player: Player,
    additionalDataRegistry: AdditionalDataRegistry = additionalDataRegistryInstance
  ) {
    super();

    this._additionalDataRegistry = additionalDataRegistry;
    this._player = player;
    this._tile = tile;

    this.addKey('isCoast', 'isLand', 'isWater', 'terrain', 'x', 'y', 'yields');

    this.setAdditionalData();
  }

  addKey(...keys: (string | number | Symbol)[]) {
    super.addKey(...(keys as (keyof this)[]));
  }

  isCoast(): boolean {
    return this._tile.isCoast();
  }

  isLand(): boolean {
    return this._tile.isLand();
  }

  isWater(): boolean {
    return this._tile.isWater();
  }

  player(): Player {
    return this._player;
  }

  /**
   * Ready the additional data after generic hydration.
   *
   * A save carries each tile's keys. One made before 0.1.16 has the
   * additional data's names again for every time the tile was seen, thousands
   * of times late in a game, so the repeats are dropped here
   * (civ-clone/web-renderer#2513).
   */
  onHydrated(): void {
    const keys = this.keys() as string[],
      once = [...new Set(keys)];

    if (once.length < keys.length) {
      // A new list, as one that is emptied can keep the room it had.
      (this as unknown as { _keys: string[] })._keys = once;
    }

    this.setAdditionalData();
  }

  /**
   * A method for each piece of additional data there is of a `Tile`, and its
   * name among the keys, once however often this is called: it is each time
   * the tile is seen.
   *
   * The methods are the class's, not the tile's, as a late game has tens of
   * thousands of these. Not enumerable, so `stateKeys()` never sees them.
   */
  private setAdditionalData(): void {
    const known = new Map<string, AdditionalData>();

    this._additionalDataRegistry
      .getByType(Tile)
      .forEach((additionalData: AdditionalData): void => {
        const key = additionalData.key();

        known.set(key, additionalData);

        if (!(key in PlayerTile.prototype)) {
          Object.defineProperty(PlayerTile.prototype, key, {
            configurable: true,
            value(this: PlayerTile): any {
              return additionalDataOf
                .get(this._additionalDataRegistry)
                ?.get(key)
                ?.data(this._tile);
            },
          });
        }

        if (!(this.keys() as string[]).includes(key)) {
          this.addKey(key);
        }
      });

    additionalDataOf.set(this._additionalDataRegistry, known);
  }

  terrain(): Terrain {
    return this._tile.terrain();
  }

  tile(): Tile {
    return this._tile;
  }

  update(): void {
    this._tile.clearYieldCache(this._player);

    this.setAdditionalData();
  }

  x(): number {
    return this._tile.x();
  }

  y(): number {
    return this._tile.y();
  }

  yields(): Yield[] {
    return this._tile.yields(this._player);
  }
}

export default PlayerTile;
