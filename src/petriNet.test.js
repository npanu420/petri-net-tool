import { compileNet, covers, enabled, fire, OMEGA } from './petriNet'
import { explore, firingSequence } from './components/analysis/reachability/kernel'
import { liveness, placeBounds, reversibility, unfairPairs } from './components/analysis/behavior'
import { parseNetFile } from './components/simulation/netFile'
import { applyReduction, reductions } from './components/analysis/reductions'

function makeNet(initial, rules, capacities = []) {
    const places = initial.map((tokens, i) => ({
        id: 'p' + i,
        data: { tokens: String(tokens), capacity: capacities[i] },
    }))
    const transitions = rules.map((_, i) => ({ id: 't' + i, data: { label: 't' + i } }))
    const arcs = rules.flatMap(([inputs, outputs], t) => [
        ...inputs.map(([p, weight = 1]) => ({ source: 'p' + p, target: 't' + t, label: String(weight) })),
        ...outputs.map(([p, weight = 1]) => ({ source: 't' + t, target: 'p' + p, label: String(weight) })),
    ])
    return compileNet(places, transitions, arcs)
}

test('weighted firing respects the preset even when an output arc returns tokens', () => {
    const net = makeNet([1, 0], [[[[0, 2]], [[0, 1], [1, 3]]]])
    expect(enabled(net.initial, net.rules[0])).toBe(false)
    const enough = [BigInt(2), BigInt(0)]
    expect(enabled(enough, net.rules[0])).toBe(true)
    expect(fire(enough, net.rules[0])).toEqual([BigInt(1), BigInt(3)])
    expect(fire([OMEGA, BigInt(0)], net.rules[0])).toEqual([OMEGA, BigInt(3)])
})

test('the traffic-light cycle retains the edge back to the initial marking', () => {
    const net = makeNet([1, 0, 0], [
        [[[0]], [[1]]], [[[1]], [[2]]], [[[2]], [[0]]],
    ])
    const exact = explore(net)
    expect(exact.status).toBe('complete')
    expect(exact.nodes).toHaveLength(3)
    expect(exact.edges).toHaveLength(3)
    expect(exact.tree[3].repeated).toBe(0)
    expect(firingSequence(exact.tree, 3)).toEqual(['t0', 't1', 't2'])
    expect(liveness(net, exact).map(item => item.level)).toEqual([4, 4, 4])
    expect(reversibility(exact)).toEqual([])
    expect(unfairPairs(net, exact)).toEqual([])
})

test('repeated firings retain self-loops and parallel labeled edges', () => {
    const net = makeNet([1], [[[[0]], [[0]]], [[[0]], [[0]]]])
    const exact = explore(net)
    expect(exact.nodes).toHaveLength(1)
    expect(exact.edges.map(edge => [edge.source, edge.target, edge.transition]))
        .toEqual([[0, 0, 't0'], [0, 0, 't1']])
    expect(unfairPairs(net, exact)).toHaveLength(2)
})

test('the coverability tree introduces ω exclusively on growing places', () => {
    const net = makeNet([0, 1, 0], [
        [[[1]], [[0, 2], [1]]], [[[1]], [[2]]],
    ])
    expect(explore(net).status).toBe('unbounded')
    const symbolic = explore(net, true)
    expect(symbolic.status).toBe('complete')
    expect(Array.from(symbolic.unboundedPlaces)).toEqual([0])
    expect(symbolic.tree[1].growth).toEqual([{ ancestor: 0, places: [0] }])
    expect(placeBounds(net, symbolic).map(place => place.maximum)).toEqual([OMEGA, BigInt(1), BigInt(1)])
    expect(symbolic.nodes.some(node => covers(node.marking, [BigInt(500), BigInt(0), BigInt(1)]))).toBe(true)
    expect(symbolic.nodes.some(node => covers(node.marking, [BigInt(0), BigInt(1), BigInt(1)]))).toBe(false)
})

test('finite liveness distinguishes one-way firings, repeatable firings and dead transitions', () => {
    const net = makeNet([1, 0, 0], [
        [[[0]], [[0]]], [[[0]], [[1]]], [[[2]], [[2]]],
    ])
    const exact = explore(net)
    expect(liveness(net, exact).map(item => item.level)).toEqual([3, 1, 0])
    expect(reversibility(exact).map(node => node.id)).toEqual([1])
})

test('a budget cutoff reports an incomplete exploration', () => {
    const net = makeNet([2], [[[[0]], []]])
    expect(explore(net, false, { states: 2, tree: 100, edges: 100 }).status).toBe('partial')
})

test('a finite capacity disables further production without introducing ω at the capped place', () => {
    const net = makeNet([0, 0], [[[], [[0], [1]]]], ['2'])
    const exact = explore(net)
    expect(exact.status).toBe('complete')
    expect(exact.nodes).toHaveLength(3)
    expect(enabled(exact.nodes[2].marking, net.rules[0])).toBe(false)
    expect(explore(net, true).unboundedPlaces.size).toBe(0)
})

test('net import preserves exact markings and rejects invalid arcs before updating the canvas', () => {
    const places = [{ id: 'p', position: { x: 10, y: 10 }, data: { label: 'p', tokens: '9007199254740993' } }]
    const transitions = [{ id: 't', position: { x: 110, y: 10 }, data: { label: 't' } }]
    const arcs = [{ id: 'a', source: 'p', target: 't', label: '2' }]
    const imported = parseNetFile(JSON.stringify({ places, transitions, arcs }))
    expect(imported.nodes[0].data.tokens).toBe('9007199254740993')
    expect(imported.edges[0].label).toBe('2')
    expect(() => parseNetFile(JSON.stringify({ places, transitions, arcs: [{ ...arcs[0], target: 'p' }] }))).toThrow()
})

test('a series-place reduction creates a copy and sums arcs redirected to the same endpoints', () => {
    const places = [
        { id: 'p', type: 'place', data: { tokens: '1' } },
        { id: 'q', type: 'place', data: { tokens: '2' } },
    ]
    const transitions = ['through', 'source'].map(id => ({ id, type: 'transition' }))
    const arcs = [
        { id: 'a', source: 'p', target: 'through', label: '1' },
        { id: 'b', source: 'through', target: 'q', label: '1' },
        { id: 'c', source: 'source', target: 'p', label: '2' },
        { id: 'd', source: 'source', target: 'q', label: '3' },
    ]
    const original = { places, transitions, arcs }
    const candidate = reductions(original).find(rule => rule.kind === 'Fuse series places')
    const reduced = applyReduction(original, candidate)
    expect(reduced.nodes).toHaveLength(2)
    expect(reduced.nodes[0].data.tokens).toBe('3')
    expect(reduced.arcs).toEqual([{ id: 'c', source: 'source', target: 'p', label: '5' }])
    expect(original.places[0].data.tokens).toBe('1')
})
