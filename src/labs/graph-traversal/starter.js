/**
 * Lab: traversing a property graph
 *
 * You are given a tiny property graph and asked the questions a relational
 * schema struggles with: reachability at unknown depth, shortest paths, and
 * "who else was here at the same time as me".
 *
 * The graph is built for you by makeGraph() below. Implement the four
 * functions underneath it.
 */

/**
 * Builds an adjacency structure from a list of edges.
 * Each edge is { from, to, type, props }.
 *
 * Returns an object with:
 *   out(id, type)  -> array of edges leaving id with that type
 *   in(id, type)   -> array of edges entering id with that type
 *   vertex(id)     -> the vertex object
 */
function makeGraph(vertices, edges) {
  const byId = new Map(vertices.map((v) => [v.id, v]));
  const outgoing = new Map();
  const incoming = new Map();

  for (const edge of edges) {
    if (!outgoing.has(edge.from)) outgoing.set(edge.from, []);
    if (!incoming.has(edge.to)) incoming.set(edge.to, []);
    outgoing.get(edge.from).push(edge);
    incoming.get(edge.to).push(edge);
  }

  const pick = (map, id, type) => {
    const all = map.get(id) ?? [];
    return type ? all.filter((edge) => edge.type === type) : all;
  };

  return {
    vertex: (id) => byId.get(id),
    out: (id, type) => pick(outgoing, id, type),
    in: (id, type) => pick(incoming, id, type),
  };
}

/**
 * Every vertex reachable from `startId` by following edges of `type`, treating
 * them as undirected, in at most `maxDepth` hops.
 *
 * Return a Map of vertexId -> shortest depth. Do NOT include the start vertex.
 * A cyclic graph must not make this loop forever.
 *
 * @returns {Map<string, number>}
 */
function reachable(graph, startId, type, maxDepth) {
  // TODO
}

/**
 * The shortest path between two vertices following `type` edges in either
 * direction. Return an array of vertex ids including both ends, or null when
 * no path exists.
 *
 * @returns {string[] | null}
 */
function shortestPath(graph, fromId, toId, type) {
  // TODO
}

/**
 * Colleagues: people who worked at the same company as `personId` with an
 * overlapping date range.
 *
 * WORKED_AT edges carry props { from, to }, where `to` may be null meaning
 * "still there". Two ranges overlap when each starts before the other ends.
 *
 * Return an array of { person, company } id pairs, sorted by person id.
 * Never include the person themselves.
 */
function colleagues(graph, personId) {
  // TODO
}

/**
 * Degrees of separation between two people over KNOWS edges, or -1 when
 * unreachable. A person is 0 from themselves.
 */
function degreesOfSeparation(graph, aId, bId) {
  // TODO
}
