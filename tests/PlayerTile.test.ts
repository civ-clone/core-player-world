import AdditionalData from '@civ-clone/core-data-object/AdditionalData';
import AdditionalDataRegistry from '@civ-clone/core-data-object/AdditionalDataRegistry';
import Generator from '@civ-clone/core-world-generator/Generator';
import Player from '@civ-clone/core-player/Player';
import PlayerTile from '../PlayerTile';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';
import { expect } from 'chai';

type Said = { [key: string]: unknown };

// A registry that says `what` of any tile, by name.
const saying = (what: {
  [key: string]: (tile: Tile) => unknown;
}): AdditionalDataRegistry => {
  const registry = new AdditionalDataRegistry();

  registry.register(
    ...Object.entries(what).map(
      ([key, said]) => new AdditionalData(Tile, key, said)
    )
  );

  return registry;
};

const ruleRegistry = new RuleRegistry(),
  world = new World(new Generator(4, 6), ruleRegistry),
  player = new Player(ruleRegistry),
  tileAt = (x: number, y: number): Tile =>
    new Tile(x, y, new Terrain(), world, ruleRegistry),
  sent = (tile: PlayerTile, registry: AdditionalDataRegistry): Said => {
    const { hierarchy, objects } = tile.toPlainObject(
      undefined,
      registry
    ) as unknown as {
      hierarchy: { '#ref': string };
      objects: { [id: string]: Said };
    };

    return objects[hierarchy['#ref']];
  },
  call = (tile: PlayerTile, key: string): unknown =>
    (tile as unknown as { [key: string]: () => unknown })[key]();

describe('PlayerTile', (): void => {
  it('should have each name once, however often it is seen (civ-clone/web-renderer#2513)', (): void => {
    const registry = saying({ hut: () => null, camps: () => [] }),
      tile = new PlayerTile(tileAt(1, 1), player, registry),
      keys = [...tile.keys()];

    expect(keys).to.include.members(['hut', 'camps']);

    for (let i = 0; i < 10; i++) {
      tile.update();
    }

    expect(tile.keys()).to.deep.equal(keys);
  });

  it('should say what there is of its own tile, as it is then', (): void => {
    const camps = new Map<Tile, number>(),
      registry = saying({ campCount: (tile) => camps.get(tile) ?? 0 }),
      [one, two] = [tileAt(1, 1), tileAt(2, 1)],
      [first, second] = [one, two].map(
        (tile) => new PlayerTile(tile, player, registry)
      );

    camps.set(two, 3);

    expect(call(first, 'campCount')).to.equal(0);
    expect(call(second, 'campCount')).to.equal(3);
    expect(sent(second, registry).campCount).to.equal(3);
  });

  it('should read the registry it was given, and not another with the same name', (): void => {
    const [one, two] = ['one', 'two'].map((said) =>
        saying({ whose: () => said })
      ),
      tile = tileAt(1, 1),
      first = new PlayerTile(tile, player, one),
      second = new PlayerTile(tile, player, two);

    expect(call(first, 'whose')).to.equal('one');
    expect(call(second, 'whose')).to.equal('two');
  });

  it('should have what is added to the registry later once it is seen again', (): void => {
    const registry = saying({ early: () => 1 }),
      tile = new PlayerTile(tileAt(1, 1), player, registry);

    registry.register(new AdditionalData(Tile, 'late', () => 2));

    expect(tile.keys()).not.to.include('late');

    tile.update();

    expect(tile.keys()).to.include('late');
    expect(call(tile, 'late')).to.equal(2);
  });

  it('should keep no function of its own, nor save one', (): void => {
    const tile = new PlayerTile(
      tileAt(1, 1),
      player,
      saying({ shared: () => 1 })
    );

    expect(Object.getOwnPropertyNames(tile)).not.to.include('shared');
    expect(tile.stateKeys()).to.deep.equal(['_player', '_tile']);
  });

  it('should drop the repeats from a save that has them, and keep the order', (): void => {
    const registry = saying({ hut: () => 'a hut', camps: () => [] }),
      tile = new PlayerTile(tileAt(1, 1), player, registry),
      keys = [...tile.keys()];

    (tile as unknown as { _keys: string[] })._keys = [
      ...(keys as string[]),
      'hut',
      'camps',
      'hut',
      'camps',
    ];
    tile.onHydrated();

    expect(tile.keys()).to.deep.equal(keys);
    expect(sent(tile, registry).hut).to.equal('a hut');
  });
});
