import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCALE, GARAGE_LEVEL, bend, elevation, fireplace, inside, rooms, stairs, stops, walls, wing, world } from '../src/plan.js';

test('every room stop is inside its floor and looks toward that room', () => {
  for (const room of stops) {
    assert.ok(inside(room.at, room.shape), room.name);
    assert.ok(inside(room.look, room.shape), room.name + ' look point');
  }
});
test('all wall openings fit and the bedroom wing has no exterior jog', () => {
  for (const wall of walls) {
    const len=Math.hypot(wall.b[0]-wall.a[0],wall.b[1]-wall.a[1]);
    let previous=0;
    for (const opening of wall.holes) {
      assert.ok(opening.from>=previous && opening.to>opening.from && opening.to<=len+.01);
      previous=opening.to;
    }
  }
  for(const id of ['living','primary','guest','bath']) {
    const room=rooms.find(r=>r.id===id);
    assert.equal(Math.max(...room.shape.map(p=>p[0])),1186);
  }
});
test('diagonal bend and split-level garage follow the sketch', () => {
  assert.ok(Math.abs((fireplace.x+fireplace.width/2-bend[0])/SCALE-.3048)<.001);
  assert.equal(elevation(wing(-466,92)),GARAGE_LEVEL);
  assert.equal(elevation(wing(-376,62)),0);
  assert.ok(elevation(wing(-410,62))>GARAGE_LEVEL);
  assert.ok(elevation(wing(-410,62))<0);
});
test('stair opening and both hallway runs have equal plan width', () => {
  const hall=rooms.find(r=>r.id==='hall').shape;
  const stair=stairs.basement;
  assert.equal(hall[3][0]-hall[0][0],stair[1][0]-stair[0][0]);
  assert.equal(hall[2][1]-hall[1][1],stair[1][0]-stair[0][0]);
  assert.ok(world(hall[0]).every(Number.isFinite));
});
