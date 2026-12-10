import React from 'react'
import { act, renderHook } from '@testing-library/react'
import { configureStore } from '@reduxjs/toolkit'
import { Provider } from 'react-redux'
import netReducer from '../../features/netSlice'
import { readNet } from '../../petriNet'
import { useEditorHistory } from './useEditorHistory'

const place = { id: 'p', type: 'place', position: { x: 10, y: 30 }, data: { label: 'P', tokens: '2' } }
const transition = { id: 't', type: 'transition', position: { x: 240, y: 100 }, data: { label: 'T' } }
const arc = { id: 'a', source: 'p', target: 't', label: '3', type: 'default',
    markerEnd: { type: 'arrowclosed' }, controlOffset: { x: 12, y: -30 } }

function renderHistory() {
    const store = configureStore({ reducer: { net: netReducer } })
    return renderHook(useEditorHistory, { wrapper: ({ children }) => <Provider store={store}>{children}</Provider> })
}

beforeEach(() => localStorage.clear())
afterEach(() => localStorage.clear())

test('undo and redo persist whole edits with position, marking, weight, and arc bend', () => {
    const { result } = renderHistory()
    act(() => result.current.commit(net => ({ ...net, nodes: [place, transition], edges: [arc] })))
    const initial = readNet()
    const editedPlace = { ...place, position: { x: 30, y: 50 }, data: { label: 'P', tokens: '8' } }
    const editedArc = { ...arc, label: '5', type: 'step', controlOffset: { x: 0, y: 25 } }
    act(() => result.current.commit(net => ({ ...net, nodes: [editedPlace, transition], edges: [editedArc] })))
    expect(readNet()).toEqual({ places: [editedPlace], transitions: [transition], arcs: [editedArc] })

    act(() => result.current.undo())
    expect(readNet()).toEqual(initial)
    act(() => result.current.redo())
    expect(readNet()).toEqual({ places: [editedPlace], transitions: [transition], arcs: [editedArc] })
})

test('uses the latest edit during a batch and only discards redo on a new edit', () => {
    const { result } = renderHistory()
    const { commit } = result.current
    act(() => {
        commit(net => ({ ...net, nodes: [place] }))
        commit(net => ({ ...net, nodes: [...net.nodes, transition] }))
    })
    act(() => result.current.undo())
    expect(result.current.present.nodes).toEqual([place])
    act(() => commit(net => net))
    expect(result.current.future).toHaveLength(1)
    act(() => commit(net => ({ ...net, nodes: [] })))
    expect(result.current.future).toHaveLength(0)
    expect(result.current.redo()).toBe(false)
    act(() => result.current.undo())
    expect(readNet().places).toEqual([place])
})
