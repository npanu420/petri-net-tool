import { compileNet } from '../../petriNet'
import { parseNetFile } from './netFile'

const place = { id: '1', position: { x: 30, y: 40 }, data: { label: 'P', tokens: 4 } }
const transition = { id: '2', position: { x: 93.5, y: -10 }, data: { label: 'T' } }
const arc = { id: '1', source: '1', target: '2', type: 'smoothstep', label: 3 }
const legacy = { places: [place], transitions: [transition], arcs: [arc] }

test('imports existing unversioned JSON with legacy arc styles and positions', () => {
    const { nodes, edges } = parseNetFile(JSON.stringify(legacy))
    expect(nodes.map(node => node.position)).toEqual([place.position, transition.position])
    expect(nodes[0].data.tokens).toBe('4')
    expect(edges[0]).toMatchObject({ type: 'smoothstep', label: '3' })
    expect(edges[0]).not.toHaveProperty('controlOffset')
})

test('imports optional arc geometry without changing the compiled net', () => {
    const controlOffset = { x: 0, y: -20.5 }
    const file = { ...legacy, version: 1, arcs: [{ ...arc, type: 'step', controlOffset }] }
    const imported = parseNetFile(JSON.stringify(file))
    const previous = parseNetFile(JSON.stringify(legacy))
    expect(imported.edges[0]).toMatchObject({ type: 'step', controlOffset })
    expect(compileNet([imported.nodes[0]], [imported.nodes[1]], imported.edges)).toEqual(
        compileNet([previous.nodes[0]], [previous.nodes[1]], previous.edges))
})

test('rejects invalid coordinates for an optional arc bend', () => {
    const file = { ...legacy, arcs: [{ ...arc, controlOffset: { x: '10', y: 20 } }] }
    expect(() => parseNetFile(JSON.stringify(file))).toThrow('finite coordinates')
})
