import { enabled, fire, markKey, OMEGA } from '../../../petriNet'

const limits = { tree: 2500, states: 1000, edges: 5000 }

function ancestors(node, tree) {
    const branch = []
    for (let current = node; current; current = tree[current.parent]) branch.push(current)
    return branch
}

// Keep occurrences on separate branches while applying the ancestor rule.
// Merge equal labels only after deciding how to expand each occurrence.
// A capped place also represents its remaining capacity. For a pumpable
// comparison, both the tokens and that remaining capacity must be covered.
function allowsGrowth(marking, ancestor, capacities) {
    return ancestor.every((value, i) => capacities[i] === null ? value <= marking[i] : value === marking[i])
}

function accelerate(marking, branch, capacities) {
    const growth = []
    let changed
    do {
        changed = false
        for (const ancestor of branch) {
            if (!allowsGrowth(marking, ancestor.marking, capacities)) continue
            const places = []
            marking.forEach((value, i) => {
                if (value !== OMEGA && value > ancestor.marking[i]) {
                    marking[i] = OMEGA
                    places.push(i)
                }
            })
            if (places.length) {
                growth.push({ ancestor: ancestor.id, places })
                changed = true
            }
        }
    } while (changed)
    return growth
}

export function explore(net, symbolic = false, budget = limits) {
    const root = { id: 0, state: 0, marking: net.initial, growth: [] }
    const tree = [root]
    const nodes = [{ id: 0, marking: net.initial, occurrence: 0 }]
    const edges = []
    const known = new Map([[markKey(net.initial), 0]])
    const edgeKeys = new Set()
    const queue = [root]
    const unboundedPlaces = new Set()
    const result = status => ({ tree, nodes, edges, status, unboundedPlaces })

    for (let cursor = 0; cursor < queue.length; cursor++) {
        const source = queue[cursor]
        const branch = ancestors(source, tree)
        for (const rule of net.rules) {
            if (!enabled(source.marking, rule)) continue
            const marking = fire(source.marking, rule)
            const growth = symbolic ? accelerate(marking, branch, net.capacities) : []
            const key = markKey(marking)
            const existing = known.get(key)
            if (!symbolic && branch.some(node =>
                key !== markKey(node.marking) && allowsGrowth(marking, node.marking, net.capacities))) {
                return result('unbounded')
            }
            const state = existing ?? nodes.length
            const edgeKey = JSON.stringify([source.state, state, rule.id])
            if (tree.length >= budget.tree || state >= budget.states || edges.length >= budget.edges) {
                return result('partial')
            }
            const occurrence = {
                id: tree.length,
                state,
                parent: source.id,
                transition: rule.id,
                marking,
                growth,
                repeated: symbolic
                    ? branch.find(node => markKey(node.marking) === key)?.id
                    : nodes[existing]?.occurrence,
            }
            if (existing === undefined) {
                known.set(key, state)
                nodes.push({ id: state, marking, occurrence: occurrence.id })
                marking.forEach((value, i) => {
                    if (value === OMEGA) unboundedPlaces.add(i)
                })
            }
            if (!edgeKeys.has(edgeKey)) {
                edges.push({ source: source.state, target: state, transition: rule.id })
                edgeKeys.add(edgeKey)
            }
            tree.push(occurrence)
            if (occurrence.repeated === undefined) queue.push(occurrence)
        }
    }
    return result('complete')
}

export function firingSequence(tree, occurrence) {
    return ancestors(tree[occurrence], tree).reverse().slice(1).map(node => node.transition)
}
