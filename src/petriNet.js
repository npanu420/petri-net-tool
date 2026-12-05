// The editor stores weights and initial token counts as decimal strings.
export const OMEGA = Infinity

export function readNet() {
    const places = JSON.parse(localStorage.getItem('places')) ?? []
    const transitions = JSON.parse(localStorage.getItem('transitions')) ?? []
    const arcs = JSON.parse(localStorage.getItem('arcs')) ?? []
    return { places, transitions, arcs }
}

export function compileNet(places, transitions, arcs) {
    const placeIndex = new Map(places.map((place, i) => [place.id, i]))
    const capacities = places.map(place => place.data.capacity ? BigInt(place.data.capacity) : null)
    const rules = transitions.map(transition => ({
        ...transition,
        capacities,
        pre: places.map(() => BigInt(0)),
        post: places.map(() => BigInt(0)),
    }))
    const byId = new Map(rules.map(rule => [rule.id, rule]))

    for (const arc of arcs) {
        const weight = BigInt(arc.label ?? 1)
        const input = placeIndex.get(arc.source)
        const output = placeIndex.get(arc.target)
        if (input !== undefined && byId.has(arc.target)) byId.get(arc.target).pre[input] += weight
        if (output !== undefined && byId.has(arc.source)) byId.get(arc.source).post[output] += weight
    }

    return { places, rules, capacities, initial: places.map(place => BigInt(place.data.tokens ?? 0)) }
}

export const enabled = (marking, rule) => rule.pre.every((weight, i) =>
    marking[i] >= weight && (rule.capacities[i] === null || marking[i] - weight + rule.post[i] <= rule.capacities[i])
)
export const fire = (marking, rule) => marking.map((tokens, i) =>
    tokens === OMEGA ? OMEGA : tokens - rule.pre[i] + rule.post[i]
)
export const covers = (larger, smaller) => smaller.every((tokens, i) => tokens <= larger[i])
export const markKey = marking => marking.join(',')
export const formatTokens = tokens => tokens === OMEGA ? 'ω' : String(tokens)
export const formatMarking = marking => '(' + marking.map(formatTokens).join(', ') + ')'
