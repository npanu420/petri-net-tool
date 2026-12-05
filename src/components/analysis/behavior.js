import { compileNet, OMEGA, readNet } from '../../petriNet'
import { explore } from './reachability/kernel'

export function analyzeNet() {
    const saved = readNet()
    if (!saved.places.length && !saved.transitions.length) return null
    const net = compileNet(saved.places, saved.transitions, saved.arcs)
    const exact = explore(net)
    const abstract = exact.status === 'complete' ? exact : explore(net, true)
    const unbounded = exact.status === 'unbounded' || abstract.unboundedPlaces.size > 0
    return { net, exact, abstract, unbounded }
}

function adjacency(count, edges) {
    const forward = Array.from({ length: count }, () => [])
    const reverse = Array.from({ length: count }, () => [])
    for (const { source, target } of edges) {
        forward[source].push(target)
        reverse[target].push(source)
    }
    return { forward, reverse }
}

function reachableFrom(graph, origins) {
    const visited = new Set(origins)
    const pending = Array.from(visited)
    for (let i = 0; i < pending.length; i++) {
        for (const next of graph[pending[i]]) {
            if (visited.has(next)) continue
            visited.add(next)
            pending.push(next)
        }
    }
    return visited
}

function components(forward, reverse) {
    const visited = new Set()
    const finish = []
    for (let root = 0; root < forward.length; root++) {
        if (visited.has(root)) continue
        const stack = [{ node: root, next: 0 }]
        visited.add(root)
        while (stack.length) {
            const frame = stack.at(-1)
            if (frame.next === forward[frame.node].length) {
                finish.push(stack.pop().node)
                continue
            }
            const child = forward[frame.node][frame.next++]
            if (visited.has(child)) continue
            visited.add(child)
            stack.push({ node: child, next: 0 })
        }
    }
    const component = Array(forward.length).fill(-1)
    for (const root of finish.reverse()) {
        if (component[root] !== -1) continue
        component[root] = root
        const stack = [root]
        while (stack.length) {
            for (const next of reverse[stack.pop()]) {
                if (component[next] !== -1) continue
                component[next] = root
                stack.push(next)
            }
        }
    }
    return component
}

export function reversibility(graph) {
    const { reverse } = adjacency(graph.nodes.length, graph.edges)
    const canReturn = reachableFrom(reverse, [0])
    return graph.nodes.filter(node => !canReturn.has(node.id))
}

export function liveness(net, graph) {
    const { forward, reverse } = adjacency(graph.nodes.length, graph.edges)
    const component = components(forward, reverse)
    return net.rules.map(rule => {
        const firings = graph.edges.filter(edge => edge.transition === rule.id)
        if (!firings.length) return { rule, level: 0 }
        const reachable = reachableFrom(reverse, firings.map(edge => edge.source))
        if (reachable.size === graph.nodes.length) return { rule, level: 4 }
        const repeats = firings.some(edge => component[edge.source] === component[edge.target])
        return { rule, level: repeats ? 3 : 1, witness: graph.nodes.find(node => !reachable.has(node.id)) }
    })
}

export function unfairPairs(net, graph) {
    const pairs = []
    for (const excluded of net.rules) {
        const edges = graph.edges.filter(edge => edge.transition !== excluded.id)
        const { forward, reverse } = adjacency(graph.nodes.length, edges)
        const component = components(forward, reverse)
        const witness = new Map()
        for (const edge of edges) {
            if (component[edge.source] === component[edge.target] && !witness.has(edge.transition)) {
                witness.set(edge.transition, edge.source)
            }
        }
        for (const rule of net.rules) {
            if (witness.has(rule.id)) pairs.push({ rule, excluded, state: witness.get(rule.id) })
        }
    }
    return pairs
}

export function placeBounds(net, graph) {
    return net.places.map((place, i) => ({
        place,
        maximum: graph.nodes.reduce((maximum, node) => {
            const tokens = node.marking[i]
            return tokens === OMEGA || tokens > maximum ? tokens : maximum
        }, BigInt(0)),
    }))
}

export function totalTokens(marking) {
    return marking.reduce((sum, tokens) => sum + tokens, BigInt(0))
}
