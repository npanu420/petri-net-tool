import React, { useRef, useState } from 'react'
import { BaseEdge, EdgeLabelRenderer, useStore } from 'reactflow'
import { ArcWeightEditor } from './ArcWeightEditor'
import { EditorDeleteButton } from './EditorDeleteButton'
import { getArcPath } from './arcPath'

const controlRadius = 6

export function EditorArc({ id, data, selected, label, markerEnd, ...position }) {
    const zoom = useStore(state => state.transform[2])
    const gesture = useRef(null)
    const [preview, setPreview] = useState(null)
    const { arc, onMoveControl, onDelete, onEditWeight, weightEdit, onCloseWeight, onUpdateArc } = data
    const shape = arc.type ?? 'default'
    const showHandle = selected && data.showHandle && shape !== 'straight'
    const controlOffset = showHandle && gesture.current?.arc === arc ? preview ?? arc.controlOffset : arc.controlOffset
    const [path, x, y] = getArcPath(position, shape, controlOffset)
    const labelOffset = weightEdit?.labelOffset ?? Math.max(20, showHandle ? controlRadius * zoom + 14 : 0)
    const labelY = y - labelOffset / zoom

    function offsetAt(event) {
        const { clientX, clientY, zoom, startOffset } = gesture.current
        return {
            x: startOffset.x + (event.clientX - clientX) / zoom,
            y: startOffset.y + (event.clientY - clientY) / zoom,
        }
    }

    return <>
        <BaseEdge id={id} path={path} markerEnd={markerEnd} interactionWidth={24} />
        <EdgeLabelRenderer>
            <ArcWeightEditor label={label} editing={Boolean(weightEdit)} x={x} y={labelY} zoom={zoom}
                onOpen={onEditWeight ? () => onEditWeight(arc, labelOffset) : undefined} onClose={onCloseWeight}
                onSave={weight => onUpdateArc({ ...arc, label: weight }, arc)} />
            {selected && onDelete && <EditorDeleteButton elementLabel="arc" onDelete={() => onDelete(arc)} style={{
                position: 'absolute', transformOrigin: 'top left',
                transform: `translate(${x}px, ${y}px) scale(${1 / zoom}) translate(-50%, 14px)`,
            }} />}
        </EdgeLabelRenderer>
        {showHandle && <circle className="editor-arc-handle nodrag nopan" cx={x} cy={y} r={controlRadius}
            onClick={event => event.stopPropagation()}
            onDoubleClick={event => event.stopPropagation()}
            onPointerDown={event => {
                if (event.button !== 0 || !event.isPrimary) return
                event.stopPropagation()
                event.currentTarget.setPointerCapture(event.pointerId)
                gesture.current = {
                    arc, pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY, zoom,
                    startOffset: { x: x - (position.sourceX + position.targetX) / 2,
                        y: y - (position.sourceY + position.targetY) / 2 },
                }
            }}
            onPointerMove={event => {
                if (gesture.current?.pointerId === event.pointerId) setPreview(offsetAt(event))
            }}
            onPointerUp={event => {
                if (gesture.current?.pointerId !== event.pointerId) return
                const { arc: originalArc, clientX, clientY } = gesture.current
                if (event.clientX !== clientX || event.clientY !== clientY) {
                    onMoveControl(originalArc, offsetAt(event))
                }
                gesture.current = null
                setPreview(null)
            }}
            onLostPointerCapture={() => {
                gesture.current = null
                setPreview(null)
            }}
        ><title>Drag to bend this arc</title></circle>}
    </>
}
