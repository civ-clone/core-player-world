import Generator from '@civ-clone/core-world-generator/Generator';
import HexOddRTopology from '@civ-clone/core-world/HexOddRTopology';
import Player from '@civ-clone/core-player/Player';
import PlayerWorld from '../PlayerWorld';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import StaggeredIsoTopology from '@civ-clone/core-world/StaggeredIsoTopology';
import World from '@civ-clone/core-world/World';
import { expect } from 'chai';

// What the client is sent: `toPlainObject()` gives a map of every object by id,
// beside a reference to the one asked for.
const sent = (playerWorld: PlayerWorld): { [key: string]: unknown } => {
  const { hierarchy, objects } = playerWorld.toPlainObject() as unknown as {
    hierarchy: { '#ref': string };
    objects: { [id: string]: { [key: string]: unknown } };
  };

  return objects[hierarchy['#ref']];
};

const playerWorldOn = (generator: Generator): PlayerWorld => {
  const ruleRegistry = new RuleRegistry();

  return new PlayerWorld(
    new Player(ruleRegistry),
    new World(generator, ruleRegistry),
    ruleRegistry
  );
};

describe('PlayerWorld', (): void => {
  it("should send the id of the world's topology to the client, square by default", (): void => {
    const playerWorld = playerWorldOn(new Generator(4, 6)),
      plainObject = sent(playerWorld);

    expect(playerWorld.keys()).to.include('topologyId');
    expect(playerWorld.topologyId()).to.equal('square');
    expect(plainObject.topologyId).to.equal('square');
    expect(plainObject.height).to.equal(4);
    expect(plainObject.width).to.equal(6);
  });

  (
    [
      ['hex-odd-r', HexOddRTopology],
      ['staggered-iso', StaggeredIsoTopology],
    ] as const
  ).forEach(([id, Topology]): void => {
    it(`should send '${id}' for a world on a ${Topology.name}`, (): void => {
      const playerWorld = playerWorldOn(
          new Generator(4, 6, { topology: new Topology(6, 4) })
        ),
        plainObject = sent(playerWorld);

      expect(playerWorld.topologyId()).to.equal(id);
      expect(plainObject.topologyId).to.equal(id);
    });
  });

  it('should send the key after loading a save made before it was added', (): void => {
    const playerWorld = playerWorldOn(new Generator(4, 6));

    // What a save written before this key restores: the keys are saved beside
    // the state, and `onHydrated` runs after them.
    (playerWorld as unknown as { _keys: string[] })._keys = [
      'id',
      'height',
      'tiles',
      'width',
    ];
    expect(sent(playerWorld)).not.to.have.property('topologyId');

    playerWorld.onHydrated();

    expect(sent(playerWorld).topologyId).to.equal('square');

    playerWorld.onHydrated();

    expect(
      playerWorld.keys().filter((key) => key === 'topologyId')
    ).to.have.length(1);
  });

  it('should send that the world wraps both ways, by default', (): void => {
    const playerWorld = playerWorldOn(new Generator(4, 6)),
      plainObject = sent(playerWorld);

    expect(playerWorld.keys()).to.include('wrapsX');
    expect(playerWorld.keys()).to.include('wrapsY');
    expect(playerWorld.wrapsX()).to.equal(true);
    expect(playerWorld.wrapsY()).to.equal(true);
    expect(plainObject.wrapsX).to.equal(true);
    expect(plainObject.wrapsY).to.equal(true);
  });

  (
    [
      [false, true],
      [true, false],
      [false, false],
    ] as const
  ).forEach(([wrapsX, wrapsY]): void => {
    it(`should send the edges of a world that ${
      wrapsX ? 'wraps' : 'does not wrap'
    } east to west and ${
      wrapsY ? 'wraps' : 'does not wrap'
    } north to south`, (): void => {
      const playerWorld = playerWorldOn(new Generator(4, 6)),
        world = (playerWorld as unknown as { _world: World })._world;

      // As a `World` with edges answers, from core-world 0.1.28.
      Object.assign(world, {
        wrapsX: (): boolean => wrapsX,
        wrapsY: (): boolean => wrapsY,
      });

      expect(playerWorld.wrapsX()).to.equal(wrapsX);
      expect(playerWorld.wrapsY()).to.equal(wrapsY);
      expect(sent(playerWorld).wrapsX).to.equal(wrapsX);
      expect(sent(playerWorld).wrapsY).to.equal(wrapsY);
    });
  });

  it('should send that a world from a copy of core-world without edges wraps both ways', (): void => {
    const playerWorld = playerWorldOn(new Generator(4, 6)),
      world = (playerWorld as unknown as { _world: World })._world;

    Object.assign(world, { wrapsX: undefined, wrapsY: undefined });

    expect(sent(playerWorld).wrapsX).to.equal(true);
    expect(sent(playerWorld).wrapsY).to.equal(true);
  });

  // Needs a core-world whose worlds can have edges (0.1.28): with an older one
  // installed there is no such world to send.
  (typeof (World.prototype as unknown as { wrapsX?: unknown }).wrapsX ===
    'function'
    ? it
    : it.skip)(
    'should send the edges of a real world that has them',
    (): void => {
      const playerWorld = playerWorldOn(
          new Generator(5, 6, {
            topology: new (HexOddRTopology as unknown as new (
              width: number,
              height: number,
              wrapY: boolean,
              wrapX: boolean
            ) => HexOddRTopology)(6, 5, false, false),
          })
        ),
        plainObject = sent(playerWorld);

      expect(plainObject.topologyId).to.equal('hex-odd-r');
      expect(plainObject.wrapsX).to.equal(false);
      expect(plainObject.wrapsY).to.equal(false);
    }
  );

  it('should send the edges after loading a save made before they were recorded', (): void => {
    const playerWorld = playerWorldOn(new Generator(4, 6));

    (playerWorld as unknown as { _keys: string[] })._keys = [
      'id',
      'height',
      'tiles',
      'topologyId',
      'width',
    ];
    expect(sent(playerWorld)).not.to.have.property('wrapsX');
    expect(sent(playerWorld)).not.to.have.property('wrapsY');

    playerWorld.onHydrated();

    expect(sent(playerWorld).wrapsX).to.equal(true);
    expect(sent(playerWorld).wrapsY).to.equal(true);

    playerWorld.onHydrated();

    expect(
      playerWorld
        .keys()
        .filter((key) => ['topologyId', 'wrapsX', 'wrapsY'].includes(key))
    ).to.eql(['topologyId', 'wrapsX', 'wrapsY']);
  });
});
