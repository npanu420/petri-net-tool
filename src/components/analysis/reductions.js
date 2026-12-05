import { compileNet } from '../../petriNet'

const same = (left, right) => left.every((value, i) => value === right[i])
const positive = value => value > BigInt(0)
const arcIndices = vector => vector.flatMap((weight, i) => positive(weight) ? [i] : [])

export function reductions(saved) {
    const { places, rules, initial } = compileNet(saved.places, saved.transitions, saved.arcs)
    const candidates = []
    const preByPlace = places.map((_, i) => rules.map(rule => rule.pre[i]))
    const postByPlace = places.map((_, i) => rules.map(rule => rule.post[i]))

    rules.forEach((rule, i) => {
        const inputs = arcIndices(rule.pre)
        const outputs = arcIndices(rule.post)
        if (inputs.length && same(rule.pre, rule.post)) {
            candidates.push({ kind: 'Eliminate self-loop transition', nodes: [rule], remove: [rule.id] })
        }
        rules.slice(i + 1).forEach(other => {
            if (same(rule.pre, other.pre) && same(rule.post, other.post)) {
                candidates.push({ kind: 'Fuse parallel transitions', nodes: [rule, other], remove: [other.id] })
            }
        })
        const [p] = inputs
        const [q] = outputs
        if (inputs.length === 1 && outputs.length === 1 && p !== q &&
            rule.pre[p] === BigInt(1) && rule.post[q] === BigInt(1) && arcIndices(preByPlace[p]).length === 1) {
            const first = places[p]
            const second = places[q]
            candidates.push({ kind: 'Fuse series places', nodes: [first, rule, second], remove: [rule.id],
                redirect: [second.id, first.id], tokens: initial[p] + initial[q] })
        }
    })

    places.forEach((place, i) => {
        const inputs = arcIndices(postByPlace[i])
        const outputs = arcIndices(preByPlace[i])
        if (inputs.length && same(preByPlace[i], postByPlace[i]) &&
            preByPlace[i].every(weight => weight <= initial[i])) {
            candidates.push({ kind: 'Eliminate self-loop place', nodes: [place], remove: [place.id] })
        }
        places.slice(i + 1).forEach((other, offset) => {
            const j = i + offset + 1
            if (initial[i] === initial[j] && same(preByPlace[i], preByPlace[j]) && same(postByPlace[i], postByPlace[j])) {
                candidates.push({ kind: 'Fuse parallel places', nodes: [place, other], remove: [other.id] })
            }
        })
        const [s] = inputs
        const [t] = outputs
        if (inputs.length === 1 && outputs.length === 1 && s !== t && initial[i] === BigInt(0) &&
            rules[s].post[i] === BigInt(1) && rules[t].pre[i] === BigInt(1) && arcIndices(rules[t].pre).length === 1) {
            candidates.push({ kind: 'Fuse series transitions', nodes: [rules[s], place, rules[t]], remove: [place.id],
                redirect: [rules[t].id, rules[s].id] })
        }
    })
    return candidates
}

export function applyReduction(saved, candidate) {
    const { remove, redirect = [], tokens } = candidate
    const [from, to] = redirect
    const omitted = [...remove, from]
    const kept = [...saved.places, ...saved.transitions].filter(node => !omitted.includes(node.id))
    const nodes = kept.map(node => node.id === to && tokens !== undefined
        ? { ...node, data: { ...node.data, tokens: String(tokens) } } : node)
    const retained = saved.arcs.filter(arc => !remove.includes(arc.source) && !remove.includes(arc.target))
    if (!from) return { nodes, arcs: retained }
    const combined = new Map()
    for (const arc of retained) {
        const source = arc.source === from ? to : arc.source
        const target = arc.target === from ? to : arc.target
        const key = JSON.stringify([source, target])
        const previous = combined.get(key)
        const label = String(BigInt(previous?.label ?? 0) + BigInt(arc.label ?? 1))
        combined.set(key, previous ? { ...previous, label } : { ...arc, source, target, label })
    }
    return { nodes, arcs: Array.from(combined.values()) }
}
