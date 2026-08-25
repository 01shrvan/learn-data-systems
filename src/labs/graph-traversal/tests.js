// A small social and employment graph, with a deliberate cycle so that a
// traversal without a visited set will hang rather than merely return the
// wrong answer.
const people = [
  { id: 'ada', labels: ['Person'], name: 'Ada' },
  { id: 'bob', labels: ['Person'], name: 'Bob' },
  { id: 'cy', labels: ['Person'], name: 'Cy' },
  { id: 'dee', labels: ['Person'], name: 'Dee' },
  { id: 'eve', labels: ['Person'], name: 'Eve' },
  { id: 'zed', labels: ['Person'], name: 'Zed' },
];

const companies = [
  { id: 'acme', labels: ['Company'], name: 'Acme' },
  { id: 'initech', labels: ['Company'], name: 'Initech' },
];

const edges = [
  // KNOWS: ada - bob - cy - dee, plus a cycle back from dee to ada.
  { from: 'ada', to: 'bob', type: 'KNOWS', props: {} },
  { from: 'bob', to: 'cy', type: 'KNOWS', props: {} },
  { from: 'cy', to: 'dee', type: 'KNOWS', props: {} },
  { from: 'dee', to: 'ada', type: 'KNOWS', props: {} },
  { from: 'eve', to: 'bob', type: 'KNOWS', props: {} },
  // zed knows nobody.

  // WORKED_AT, with overlapping and non-overlapping tenures.
  { from: 'ada', to: 'acme', type: 'WORKED_AT', props: { from: 2019, to: 2022 } },
  { from: 'bob', to: 'acme', type: 'WORKED_AT', props: { from: 2021, to: null } },
  { from: 'cy', to: 'acme', type: 'WORKED_AT', props: { from: 2015, to: 2018 } },
  { from: 'dee', to: 'initech', type: 'WORKED_AT', props: { from: 2020, to: 2023 } },
  { from: 'ada', to: 'initech', type: 'WORKED_AT', props: { from: 2022, to: null } },
];

const graph = makeGraph([...people, ...companies], edges);

test('reachable finds direct neighbours at depth 1', () => {
  const found = reachable(graph, 'ada', 'KNOWS', 1);
  assert.deepEqual([...found.keys()].sort(), ['bob', 'dee']);
}, {
  hint: 'Treat KNOWS as undirected: dee -> ada is an incoming edge, but ada still knows dee.',
});

test('reachable excludes the start vertex', () => {
  const found = reachable(graph, 'ada', 'KNOWS', 3);
  assert.equal(found.has('ada'), false);
});

test('reachable records the shortest depth, not the first one tried', () => {
  const found = reachable(graph, 'ada', 'KNOWS', 3);
  assert.equal(found.get('bob'), 1);
  assert.equal(found.get('dee'), 1);
  assert.equal(found.get('cy'), 2);
}, {
  hint: 'Explore breadth-first. Depth-first can reach cy the long way round and record 3.',
});

test('reachable respects the depth limit', () => {
  const found = reachable(graph, 'eve', 'KNOWS', 1);
  assert.deepEqual([...found.keys()], ['bob']);
});

test('reachable terminates on a cyclic graph', () => {
  // ada -> bob -> cy -> dee -> ada. Without a visited set this never returns
  // and the lab times out rather than failing.
  const found = reachable(graph, 'ada', 'KNOWS', 10);
  assert.equal(found.has('zed'), false);
  assert.equal(found.size, 4);
}, {
  hint: 'Mark a vertex as seen when you enqueue it, and never enqueue it twice.',
});

test('reachable returns an empty map for an isolated vertex', () => {
  const found = reachable(graph, 'zed', 'KNOWS', 5);
  assert.equal(found.size, 0);
});

test('shortestPath returns both endpoints', () => {
  const path = shortestPath(graph, 'ada', 'bob', 'KNOWS');
  assert.deepEqual(path, ['ada', 'bob']);
});

test('shortestPath finds the shorter of two routes', () => {
  // ada -> bob -> cy is two hops; ada -> dee -> cy is also two. Either is
  // acceptable, but three hops is not.
  const path = shortestPath(graph, 'ada', 'cy', 'KNOWS');
  assert.equal(path.length, 3, `expected a 2-hop path, got ${JSON.stringify(path)}`);
  assert.equal(path[0], 'ada');
  assert.equal(path[path.length - 1], 'cy');
});

test('shortestPath returns a single-element path for the same vertex', () => {
  assert.deepEqual(shortestPath(graph, 'ada', 'ada', 'KNOWS'), ['ada']);
});

test('shortestPath returns null when unreachable', () => {
  assert.equal(shortestPath(graph, 'ada', 'zed', 'KNOWS'), null);
}, {
  hint: 'Return null rather than an empty array, so callers can tell "no path" from "path of length 0".',
});

test('colleagues finds overlapping tenures across every shared company', () => {
  // ada at acme 2019-2022 overlaps bob from 2021; ada at initech from 2022
  // overlaps dee 2020-2023. Both count, and the result is sorted by person id.
  const found = colleagues(graph, 'ada');
  assert.deepEqual(found, [
    { person: 'bob', company: 'acme' },
    { person: 'dee', company: 'initech' },
  ]);
}, {
  hint: 'Check every company the person worked at, not just the first. cy was also at acme but left in 2018, before ada arrived — that pair must not appear.',
});

test('colleagues treats a null end date as still employed', () => {
  const found = colleagues(graph, 'bob');
  assert.deepEqual(found, [{ person: 'ada', company: 'acme' }]);
}, {
  hint: 'A null `to` means the range has no end. Treat it as Infinity rather than as 0 or null.',
});

test('colleagues excludes the person themselves', () => {
  const found = colleagues(graph, 'ada');
  assert.equal(found.some((row) => row.person === 'ada'), false);
});

test('colleagues returns nothing when tenures do not overlap', () => {
  // cy left acme in 2018; ada arrived 2019, bob 2021.
  assert.deepEqual(colleagues(graph, 'cy'), []);
});

test('degreesOfSeparation is 0 for the same person', () => {
  assert.equal(degreesOfSeparation(graph, 'ada', 'ada'), 0);
});

test('degreesOfSeparation counts hops, not vertices', () => {
  assert.equal(degreesOfSeparation(graph, 'ada', 'cy'), 2);
}, {
  hint: 'A path of three vertices is two hops. Subtract one from the path length.',
});

test('degreesOfSeparation is -1 when there is no connection', () => {
  assert.equal(degreesOfSeparation(graph, 'ada', 'zed'), -1);
});
