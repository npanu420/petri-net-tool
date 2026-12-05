import React, { useEffect, useMemo, useState } from 'react'
import dagre from 'dagre'
import ReactFlow, { Background, BaseEdge, Controls, Handle, MarkerType, Position } from 'reactflow'
import { enabled, formatMarking, OMEGA } from '../../../petriNet'
import '../../simulation/css/editor.css'

function MarkingNode({ data }) {
    return <div className={'mark-node' + (data.initial ? ' mark-initial' : '')
        + (data.omega ? ' mark-omega' : '') + (data.deadlock ? ' mark-deadlock' : '')
        + (data.selected ? ' mark-selected' : '')}>
        <Handle type="target" position={data.horizontal ? Position.Left : Position.Top} />
        <strong>{data.name}</strong>
        <span className="mark-vector" title={formatMarking(data.marking)}>{formatMarking(data.marking)}</span>
        <small>{[data.initial && 'Initial', data.omega && 'ω-marking', data.deadlock && 'Deadlock',
            data.repeated && 'Repeated marking'].filter(Boolean).join(' · ')}</small>
        <Handle type="source" position={data.horizontal ? Position.Right : Position.Bottom} />
    </div>
}

function MarkingEdge({ id, label, data, markerEnd }) {
    const path = data.points.map(({ x, y }, i) => (i ? 'L' : 'M') + x + ',' + y).join(' ')
    return <BaseEdge id={id} path={path} markerEnd={markerEnd}
        label={label} labelX={data.x} labelY={data.y} labelShowBg
        labelStyle={{ fontSize: 13, fontWeight: 600, fill: '#243c55' }}
        labelBgStyle={{ fill: '#fff', fillOpacity: 0.96 }}
        style={{ stroke: '#526b83', strokeWidth: 1.6, strokeLinejoin: 'round' }} />
}

const nodeTypes = { marking: MarkingNode }
const edgeTypes = { marking: MarkingEdge }

function layoutDiagram(net, entries, links, horizontal, isTree) {
    const graph = new dagre.graphlib.Graph()
    graph.setGraph({ rankdir: horizontal ? 'LR' : 'TB', ranksep: 76, nodesep: 36, edgesep: 32 })
    graph.setDefaultEdgeLabel(() => ({}))
    const ruleLabels = new Map(net.rules.map(rule => [rule.id, rule.data.label]))
    const pairs = new Map()
    for (const link of links) {
        const key = link.source + '-' + link.target
        const group = pairs.get(key) ?? { ...link, labels: [] }
        group.labels.push(ruleLabels.get(link.transition))
        pairs.set(key, group)
    }

    for (const entry of entries) {
        graph.setNode(String(entry.id), {
            width: Math.min(350, Math.max(142, formatMarking(entry.marking).length * 8 + 22)), height: 72,
        })
    }
    for (const group of pairs.values()) {
        const fullLabel = group.labels.join(', ')
        const label = fullLabel.length > 32 ? fullLabel.slice(0, 30) + '…' : fullLabel
        graph.setEdge(String(group.source), String(group.target), { label, width: label.length * 8 + 8, height: 21 })
    }
    dagre.layout(graph)

    const nodes = entries.map(entry => {
        const id = String(entry.id)
        const { x, y, width, height } = graph.node(id)
        const omega = entry.marking.includes(OMEGA)
        return {
            id, type: 'marking', position: { x: x - width / 2, y: y - height / 2 }, style: { width, height },
            data: {
                name: isTree ? 'N' + id + ' · M' + entry.state : 'M' + id,
                marking: entry.marking, horizontal, omega, initial: entry.id === 0,
                deadlock: !omega && !net.rules.some(rule => enabled(entry.marking, rule)),
                repeated: isTree && entry.repeated !== undefined,
            },
        }
    })
    const edges = Array.from(pairs, ([id, group]) => {
        const source = String(group.source)
        const target = String(group.target)
        const { label, x, y, points } = graph.edge(source, target)
        return { id, source, target, type: 'marking', label, data: { x, y, points },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#526b83' } }
    })
    return { nodes, edges }
}

export function MarkingDiagram({ net, result, isTree, selected, onSelect }) {
    const [horizontal, setHorizontal] = useState(false)
    const [flow, setFlow] = useState(null)
    const diagram = useMemo(() => {
        const links = isTree ? result.tree.slice(1).map(node => ({
            source: node.parent, target: node.id, transition: node.transition,
        })) : result.edges
        return layoutDiagram(net, isTree ? result.tree : result.nodes, links, horizontal, isTree)
    }, [net, result, isTree, horizontal])

    useEffect(() => {
        if (!flow) return
        const frame = requestAnimationFrame(() => flow.fitView({ padding: 0.16 }))
        return () => cancelAnimationFrame(frame)
    }, [flow, diagram])

    return <>
        <div className="petri-actions graph-controls">
            <label>Layout <select value={horizontal ? 'horizontal' : 'vertical'}
                onChange={event => setHorizontal(event.target.value === 'horizontal')}>
                <option value="vertical">Top to bottom</option>
                <option value="horizontal">Left to right</option>
            </select></label>
            <span className="mark-legend mark-initial">Initial</span>
            <span className="mark-legend mark-deadlock">Deadlock</span>
            {result.unboundedPlaces.size > 0 && <span className="mark-legend mark-omega">ω-marking</span>}
        </div>
        <div className="petri-canvas">
            <ReactFlow nodes={diagram.nodes.map(node => ({
                ...node, data: { ...node.data, selected: Number(node.id) === selected },
            }))} edges={diagram.edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
                onInit={setFlow} onNodeClick={(_, node) => onSelect(Number(node.id))}
                nodesDraggable={false} nodesConnectable={false} edgesFocusable={false}
                onSelectionChange={({ nodes }) => {
                    if (nodes.length) onSelect(Number(nodes[0].id))
                }}
                deleteKeyCode={null} minZoom={0.05} maxZoom={2} zoomOnScroll={false}
                onlyRenderVisibleElements fitView>
                <Background gap={20} /><Controls showInteractive={false} />
            </ReactFlow>
        </div>
    </>
}
