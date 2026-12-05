import { compileNet, readNet } from '../../../petriNet'

export function readMatrices() {
    const saved = readNet()
    const { places, rules, initial } = compileNet(saved.places, saved.transitions, saved.arcs)
    const pre = rules.map(rule => rule.pre)
    const post = rules.map(rule => rule.post)
    const A = rules.map(rule => rule.post.map((tokens, i) => tokens - rule.pre[i]))
    const C = places.map((_, i) => A.map(row => row[i]))
    return {
        pre, post, A, C, initial, rules, places,
        labels: { columns: places.map(place => place.data.label), rows: rules.map(rule => rule.data.label) },
    }
}
