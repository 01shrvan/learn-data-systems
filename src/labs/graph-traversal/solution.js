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

/** Neighbours in either direction, since these relationships are symmetric. */
function neighbours(graph, id, type) {
  return [
    ...graph.out(id, type).map((edge) => edge.to),
    ...graph.in(id, type).map((edge) => edge.from),
  ];
}

function reachable(graph, startId, type, maxDepth) {
  // Breadth-first, so the first time a vertex is seen is by a shortest path.
  const seen = new Map([[startId, 0]]);
  let frontier = [startId];

  for (let depth = 1; depth <= maxDepth && frontier.length > 0; depth += 1) {
    const next = [];
    for (const id of frontier) {
      for (const neighbour of neighbours(graph, id, type)) {
        if (seen.has(neighbour)) continue;
        seen.set(neighbour, depth);
        next.push(neighbour);
      }
    }
    frontier = next;
  }

  seen.delete(startId);
  return seen;
}

function shortestPath(graph, fromId, toId, type) {
  if (fromId === toId) return [fromId];

  const cameFrom = new Map([[fromId, null]]);
  let frontier = [fromId];

  while (frontier.length > 0) {
    const next = [];
    for (const id of frontier) {
      for (const neighbour of neighbours(graph, id, type)) {
        if (cameFrom.has(neighbour)) continue;
        cameFrom.set(neighbour, id);

        if (neighbour === toId) {
          const path = [];
          for (let step = neighbour; step !== null; step = cameFrom.get(step)) path.push(step);
          return path.reverse();
        }
        next.push(neighbour);
      }
    }
    frontier = next;
  }

  return null;
}

/** Half-open ranges overlap when each starts strictly before the other ends. */
function overlaps(a, b) {
  const aEnd = a.to ?? Infinity;
  const bEnd = b.to ?? Infinity;
  return a.from < bEnd && b.from < aEnd;
}

function colleagues(graph, personId) {
  const found = [];

  for (const mine of graph.out(personId, 'WORKED_AT')) {
    for (const theirs of graph.in(mine.to, 'WORKED_AT')) {
      if (theirs.from === personId) continue;
      if (!overlaps(mine.props, theirs.props)) continue;
      found.push({ person: theirs.from, company: mine.to });
    }
  }

  return found.sort((a, b) => a.person.localeCompare(b.person));
}

function degreesOfSeparation(graph, aId, bId) {
  if (aId === bId) return 0;
  const path = shortestPath(graph, aId, bId, 'KNOWS');
  return path ? path.length - 1 : -1;
}
