"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlayerTile = void 0;
const AdditionalDataRegistry_1 = require("@civ-clone/core-data-object/AdditionalDataRegistry");
const DataObject_1 = require("@civ-clone/core-data-object/DataObject");
const Tile_1 = require("@civ-clone/core-world/Tile");
/**
 * What each registry has to say of a `Tile`, by name, as it was when a tile
 * last looked: what the methods below read.
 */
const additionalDataOf = new WeakMap();
class PlayerTile extends DataObject_1.DataObject {
    constructor(tile, player, additionalDataRegistry = AdditionalDataRegistry_1.instance) {
        super();
        this._additionalDataRegistry = additionalDataRegistry;
        this._player = player;
        this._tile = tile;
        this.addKey('isCoast', 'isLand', 'isWater', 'terrain', 'x', 'y', 'yields');
        this.setAdditionalData();
    }
    addKey(...keys) {
        super.addKey(...keys);
    }
    isCoast() {
        return this._tile.isCoast();
    }
    isLand() {
        return this._tile.isLand();
    }
    isWater() {
        return this._tile.isWater();
    }
    player() {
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
    onHydrated() {
        const keys = this.keys(), once = [...new Set(keys)];
        if (once.length < keys.length) {
            // A new list, as one that is emptied can keep the room it had.
            this._keys = once;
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
    setAdditionalData() {
        const known = new Map();
        this._additionalDataRegistry
            .getByType(Tile_1.default)
            .forEach((additionalData) => {
            const key = additionalData.key();
            known.set(key, additionalData);
            if (!(key in PlayerTile.prototype)) {
                Object.defineProperty(PlayerTile.prototype, key, {
                    configurable: true,
                    value() {
                        var _a, _b;
                        return (_b = (_a = additionalDataOf
                            .get(this._additionalDataRegistry)) === null || _a === void 0 ? void 0 : _a.get(key)) === null || _b === void 0 ? void 0 : _b.data(this._tile);
                    },
                });
            }
            if (!this.keys().includes(key)) {
                this.addKey(key);
            }
        });
        additionalDataOf.set(this._additionalDataRegistry, known);
    }
    terrain() {
        return this._tile.terrain();
    }
    tile() {
        return this._tile;
    }
    update() {
        this._tile.clearYieldCache(this._player);
        this.setAdditionalData();
    }
    x() {
        return this._tile.x();
    }
    y() {
        return this._tile.y();
    }
    yields() {
        return this._tile.yields(this._player);
    }
}
exports.PlayerTile = PlayerTile;
PlayerTile.transient = ['_additionalDataRegistry'];
exports.default = PlayerTile;
//# sourceMappingURL=PlayerTile.js.map