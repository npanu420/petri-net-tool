import { useCallback, useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
import { saveNet } from '../../features/netSlice'
import { readNet } from '../../petriNet'

export function useEditorHistory() {
    const dispatch = useDispatch()
    const [history, setHistory] = useState(() => {
        const { places, transitions, arcs } = readNet()
        return {
            past: [],
            present: { nodes: [...places, ...transitions], edges: arcs, defaultArcType: arcs[0]?.type ?? 'straight' },
            future: [],
        }
    })
    // Event callbacks (including file reads) must use the latest committed edit.
    const current = useRef(history)

    const publish = useCallback(next => {
        dispatch(saveNet(next.present))
        current.current = next
        setHistory(next)
        return true
    }, [dispatch])

    const commit = useCallback(edit => {
        const { past, present } = current.current
        const next = edit(present)
        if (next === present) return false
        return publish({ past: [...past, present], present: next, future: [] })
    }, [publish])

    const undo = useCallback(() => {
        const { past, present, future } = current.current
        if (!past.length) return false
        return publish({ past: past.slice(0, -1), present: past.at(-1), future: [present, ...future] })
    }, [publish])

    const redo = useCallback(() => {
        const { past, present, future } = current.current
        if (!future.length) return false
        return publish({ past: [...past, present], present: future[0], future: future.slice(1) })
    }, [publish])

    const save = useCallback(() => dispatch(saveNet(current.current.present)), [dispatch])
    return { ...history, commit, undo, redo, save }
}
