import { createSlice } from '@reduxjs/toolkit'
import { readNet } from '../petriNet'

const netSlice = createSlice({
    name: 'net',
    initialState: readNet,
    reducers: {
        saveNet: (_, { payload: { nodes, edges } }) => {
            const cleanNodes = nodes.map(({ id, type, position, data }) => ({ id, type, position, data }))
            const state = {
                places: cleanNodes.filter(node => node.type === 'place'),
                transitions: cleanNodes.filter(node => node.type === 'transition'),
                arcs: edges.map(({ id, type, source, target, label, markerEnd, controlOffset }) =>
                    ({ id, type, source, target, label, markerEnd, controlOffset })),
            }
            for (const [key, values] of Object.entries(state)) localStorage.setItem(key, JSON.stringify(values))
            return state
        },
    },
})

export const { saveNet } = netSlice.actions
export default netSlice.reducer
