function natural(value) {
    if (typeof value === 'number' && !Number.isSafeInteger(value)) return false
    return (typeof value === 'number' || typeof value === 'string') && /^\d+$/.test(String(value))
}

export function parseNetFile(text) {
    const net = JSON.parse(text)
    if (!net || ![net.places, net.transitions, net.arcs].every(Array.isArray)) {
        throw new Error('Expected a Petri net JSON file with places, transitions and arcs.')
    }

    const ids = new Map()
    const labels = new Set()
    const readNode = type => node => {
        const { id, position, data } = node ?? {}
        if (typeof id !== 'string' || !id || ids.has(id) || !position ||
            !Number.isFinite(position.x) || !Number.isFinite(position.y) ||
            typeof data?.label !== 'string' || !data.label.trim() || /[\r\n]/.test(data.label) || labels.has(data.label)) {
            throw new Error('Each node needs a unique ID and label, and a valid position.')
        }
        ids.set(id, type)
        labels.add(data.label)
        const cleanData = { label: data.label }
        if (type === 'place') {
            if (!natural(data.tokens)) throw new Error('Initial markings must be nonnegative integers.')
            cleanData.tokens = String(BigInt(data.tokens))
            if (data.capacity !== undefined && data.capacity !== '') {
                if (!natural(data.capacity) || BigInt(data.capacity) < BigInt(data.tokens)) {
                    throw new Error('Capacity must be an integer at least as large as the initial token count.')
                }
                cleanData.capacity = String(BigInt(data.capacity))
            }
        }
        return { id, type, position: { x: position.x, y: position.y }, data: cleanData }
    }
    const nodes = [...net.places.map(readNode('place')), ...net.transitions.map(readNode('transition'))]
    const arcIds = new Set()
    const types = new Set(['straight', 'step', 'smoothstep', 'default', 'simplebezier'])
    const edges = net.arcs.map(arc => {
        const { id, source, target, type, label = 1, controlOffset } = arc ?? {}
        if (typeof id !== 'string' || !id || arcIds.has(id) ||
            !ids.has(source) || !ids.has(target) || ids.get(source) === ids.get(target) || !natural(label)) {
            throw new Error('Arcs need a unique ID, an integer weight and endpoints of opposite types.')
        }
        if (controlOffset !== undefined && (!Number.isFinite(controlOffset?.x) || !Number.isFinite(controlOffset?.y))) {
            throw new Error('Arc control offsets must contain finite coordinates.')
        }
        arcIds.add(id)
        return { id, source, target, type: types.has(type) ? type : 'straight',
            label: String(BigInt(label)), markerEnd: { type: 'arrowclosed' },
            ...(controlOffset && { controlOffset: { x: controlOffset.x, y: controlOffset.y } }) }
    })
    return { nodes, edges }
}

export function downloadNet(nodes, arcs, filename = 'petri-net.json') {
    const places = nodes.filter(node => node.type === 'place')
    const transitions = nodes.filter(node => node.type === 'transition')
    const blob = new Blob([JSON.stringify({ version: 1, places, transitions, arcs }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}
