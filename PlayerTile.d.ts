import { AdditionalDataRegistry } from '@civ-clone/core-data-object/AdditionalDataRegistry';
import {
  DataObject,
  IDataObject,
} from '@civ-clone/core-data-object/DataObject';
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
export declare class PlayerTile extends DataObject implements IPlayerTile {
  static readonly transient: string[];
  private _additionalDataRegistry;
  private _player;
  private _tile;
  constructor(
    tile: Tile,
    player: Player,
    additionalDataRegistry?: AdditionalDataRegistry
  );
  addKey(...keys: (string | number | Symbol)[]): void;
  isCoast(): boolean;
  isLand(): boolean;
  isWater(): boolean;
  player(): Player;
  /**
   * Ready the additional data after generic hydration.
   *
   * A save carries each tile's keys. One made before 0.1.16 has the
   * additional data's names again for every time the tile was seen, thousands
   * of times late in a game, so the repeats are dropped here
   * (civ-clone/web-renderer#2513).
   */
  onHydrated(): void;
  /**
   * A method for each piece of additional data there is of a `Tile`, and its
   * name among the keys, once however often this is called: it is each time
   * the tile is seen.
   *
   * The methods are the class's, not the tile's, as a late game has tens of
   * thousands of these. Not enumerable, so `stateKeys()` never sees them.
   */
  private setAdditionalData;
  terrain(): Terrain;
  tile(): Tile;
  update(): void;
  x(): number;
  y(): number;
  yields(): Yield[];
}
export default PlayerTile;
