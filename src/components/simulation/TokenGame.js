import React, { useEffect, useMemo, useRef, useState } from 'react'
import ReactFlow, { Background, BaseEdge, Controls, getBezierPath, getSmoothStepPath, getStraightPath } from 'reactflow'
import { Link } from 'react-router-dom'
import { compileNet, enabled, fire, formatMarking, readNet } from '../../petriNet'
import { PlaceNode } from './PlaceNode'
import { TransitionNode } from './TransitionNode'
import './css/editor.css'

const nodeTypes = { place: PlaceNode, transition: TransitionNode }
const duration = 550

function MovingToken({ path, index, color }) {
    const motion = useRef(null)
    useEffect(() => { motion.current?.beginElementAt?.(index * 0.032) }, [index])
    return <circle r="5" fill={color}>
        <animateMotion ref={motion} path={path} dur={duration * 0.75 + 'ms'} begin="indefinite" fill="freeze" />
    </circle>
}

function TokenArc({ id, data, label, markerEnd, ...position }) {
    const shape = data.shape === 'straight' ? getStraightPath :
        data.shape === 'smoothstep' || data.shape === 'step' ? getSmoothStepPath : getBezierPath
    const [path, x, y] = shape({ ...position, borderRadius: data.shape === 'step' ? 0 : 5 })
    const moving = data.moving && !data.reducedMotion
    const weight = BigInt(label)
    const dots = Number(weight > BigInt(4) ? BigInt(1) : weight)

    return <>
        <BaseEdge id={id} path={path} label={label} labelX={x} labelY={y} markerEnd={markerEnd}
            style={data.moving ? { stroke: data.color, strokeWidth: 3 } : undefined} />
        {moving && Array.from({ length: dots }, (_, i) =>
            <MovingToken key={data.animationKey + '-' + i} path={path} index={i} color={data.color} />
        )}
        {data.moving && weight > BigInt(4) &&
            <text x={x} y={y + 22} textAnchor="middle" fill={data.color}>×{label}</text>}
    </>
}

const edgeTypes = { tokenArc: TokenArc }

function SequenceCheck({ net }) {
    const [input, setInput] = useState('')
    const [result, setResult] = useState('')
    function check(event) {
        event.preventDefault()
        const transitions = input.split(/\r?\n/).filter(label => label.trim())
        const byLabel = new Map(net.rules.map(rule => [rule.data.label, rule]))
        let current = net.initial
        for (const [index, label] of transitions.entries()) {
            const rule = byLabel.get(label) ?? byLabel.get(label.trim())
            if (!rule || !enabled(current, rule)) {
                setResult((rule ? label + ' is disabled' : 'Unknown transition ' + label) +
                    ' at step ' + (index + 1) + '. M' + index + ' = ' + formatMarking(current))
                return
            }
            current = fire(current, rule)
        }
        setResult('Sequence can fire from M₀. Final marking ' + formatMarking(current) + '.')
    }

    return <details className="petri-details">
        <summary>Check a firing sequence from M₀</summary>
        <form className="mark-query" onSubmit={check}>
            <label htmlFor="sequence-check">Transition labels, one per line</label>
            <textarea id="sequence-check" rows={3} value={input} onChange={event => {
                setInput(event.target.value)
                setResult('')
            }} />
            <button type="submit" className="btn btn-outline-primary">Check sequence</button>
            <span role="status">{result}</span>
        </form>
    </details>
}

export function TokenGame() {
    const [saved] = useState(readNet)
    const net = useMemo(() => compileNet(saved.places, saved.transitions, saved.arcs), [saved])
    const [history, setHistory] = useState([])
    const [animation, setAnimation] = useState(null)
    const timeout = useRef()
    const marking = history.at(-1)?.after ?? net.initial
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ready = net.rules.filter(rule => enabled(marking, rule))

    useEffect(() => () => clearTimeout(timeout.current), [])

    function run(rule) {
        if (timeout.current !== undefined || !enabled(marking, rule)) return
        const after = fire(marking, rule)
        const step = { rule, before: marking, after }
        if (reducedMotion) {
            setHistory(previous => [...previous, step])
            return
        }
        setAnimation({ rule, phase: 'consume' })
        timeout.current = setTimeout(() => {
            setAnimation({ rule, phase: 'produce' })
            timeout.current = setTimeout(() => {
                timeout.current = undefined
                setAnimation(null)
                setHistory(previous => [...previous, step])
            }, duration)
        }, duration)
    }

    function reset() {
        clearTimeout(timeout.current)
        timeout.current = undefined
        setAnimation(null)
        setHistory([])
    }

    if (!saved.places.length && !saved.transitions.length) {
        return <p className="box p-5 mt-5">Draw a net in the <Link className="underline" to="../editor">Petri Net Editor</Link> to start the token game.</p>
    }

    // The animation illustrates consumption and production. Only completed firings enter the trace.
    const displayed = animation?.phase === 'produce'
        ? marking.map((tokens, i) => tokens - animation.rule.pre[i])
        : marking
    const nodes = [
        ...saved.places.map((place, i) => ({
            ...place, selected: false, data: { ...place.data, tokens: String(displayed[i]), simulation: true },
        })),
        ...saved.transitions.map(transition => ({
            ...transition, selected: false, data: {
                ...transition.data, simulation: true,
                enabled: !animation && ready.some(rule => rule.id === transition.id),
                firing: animation?.rule.id === transition.id,
            },
        })),
    ]
    const edges = saved.arcs.map(arc => ({
        ...arc, selected: false, type: 'tokenArc', label: String(arc.label ?? 1), data: {
            shape: arc.type, reducedMotion, animationKey: history.length + '-' + animation?.phase,
            moving: Boolean(animation && BigInt(arc.label ?? 1) > BigInt(0) && (
                animation.phase === 'consume' ? arc.target === animation.rule.id : arc.source === animation.rule.id
            )),
            color: animation?.phase === 'consume' ? '#b45309' : '#0f766e',
        },
    }))

    return <section className="box p-5 mt-5 petri-panel">
        <h2>Token Game</h2>
        <p>Click an enabled transition to fire it. Tokens move from input places to the transition, then to output places, according to the arc weights.</p>
        <div className="petri-actions">
            <button type="button" className="btn btn-outline-secondary" disabled={!history.length || Boolean(animation)}
                onClick={() => setHistory(previous => previous.slice(0, -1))}>Undo firing</button>
            <button type="button" className="btn btn-outline-secondary" onClick={reset}>Reset to M₀</button>
            <Link className="btn btn-outline-secondary" to="../editor">Edit net</Link>
        </div>
        <div className="petri-canvas token-canvas">
            <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
                nodesDraggable={false} nodesConnectable={false} elementsSelectable={false}
                deleteKeyCode={null} fitView minZoom={0.05} zoomOnScroll={false}
                onNodeClick={(_, node) => {
                    if (node.data.enabled) run(ready.find(rule => rule.id === node.id))
                }}>
                <Background gap={20} /><Controls showInteractive={false} />
            </ReactFlow>
        </div>
        <div className="petri-actions">
            <strong>Enabled transitions</strong>
            {ready.map(rule => <button key={rule.id} type="button" disabled={Boolean(animation)}
                className="btn btn-outline-primary" onClick={() => run(rule)}>{rule.data.label}</button>)}
            {!ready.length && <span className="petri-deadlock">Deadlock · no enabled transitions</span>}
        </div>
        <div role="status" className="petri-marking">
            <strong>M<sub>{history.length}</sub> = {formatMarking(marking)}</strong>
            <span>Place order · {net.places.map(place => place.data.label).join(', ') || '∅'}</span>
            {animation && <span>Firing {animation.rule.data.label} · {animation.phase === 'consume' ? 'consuming' : 'producing'} tokens</span>}
        </div>
        {ready.length > 1 && <details className="petri-details">
            <summary>Conflict and concurrent enabling</summary>
            <ul>{ready.flatMap((first, i) => ready.slice(i + 1).map(second => {
                const concurrent = first.pre.every((weight, j) => {
                    const consumed = weight + second.pre[j]
                    const capacity = net.capacities[j]
                    return marking[j] >= consumed &&
                        (capacity === null || marking[j] - consumed + first.post[j] + second.post[j] <= capacity)
                })
                const disablesSecond = !enabled(fire(marking, first), second)
                const disablesFirst = !enabled(fire(marking, second), first)
                let relation = 'cannot fire as a concurrent step'
                if (concurrent) relation = 'can fire concurrently'
                if (disablesFirst || disablesSecond) {
                    const directions = []
                    if (disablesSecond) directions.push(first.data.label + ' disables ' + second.data.label)
                    if (disablesFirst) directions.push(second.data.label + ' disables ' + first.data.label)
                    relation = 'conflict · ' + directions.join(', ')
                }
                return <li key={JSON.stringify([first.id, second.id])}>{first.data.label} / {second.data.label} · {relation}</li>
            }))}</ul>
        </details>}
        <details className="petri-details" open>
            <summary>Firing sequence · {history.length} {history.length === 1 ? 'step' : 'steps'}</summary>
            <ol>
                <li>M₀ = {formatMarking(net.initial)}</li>
                {history.map(({ rule, before, after }, i) => <li key={i}>
                    <strong>{rule.data.label}</strong> · {formatMarking(before)} − {formatMarking(rule.pre)}
                    {' + '}{formatMarking(rule.post)} = {formatMarking(after)}
                </li>)}
            </ol>
        </details>
        <SequenceCheck net={net} />
    </section>
}
