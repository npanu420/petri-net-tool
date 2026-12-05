import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { enabled, formatMarking, OMEGA } from '../../petriNet'
import { analyzeNet, liveness, placeBounds, reversibility, totalTokens, unfairPairs } from './behavior'
import '../simulation/css/editor.css'

function Boundedness({ net, abstract, unbounded }) {
    const complete = abstract.status === 'complete'
    const bounds = placeBounds(net, abstract)
    const max = bounds.reduce((largest, { maximum }) => maximum > largest ? maximum : largest, BigInt(0))
    const safe = max > BigInt(1) ? 'No' : complete ? 'Yes' : 'Undetermined'
    const initialTotal = totalTokens(net.initial)
    const conserves = net.rules.every(rule => totalTokens(rule.pre) === totalTokens(rule.post))
    const changing = abstract.nodes.some(node =>
        node.marking.includes(OMEGA) || totalTokens(node.marking) !== initialTotal
    )
    const constant = changing ? 'No' : conserves || complete ? 'Yes' : 'Undetermined'

    return <>
        <p><strong>{unbounded ? 'Unbounded net' : complete ? String(max) + '-bounded net' : 'Boundedness undetermined'}</strong></p>
        <p>Safe (at most one token in each place) · {safe}</p>
        <p>Total token count stays at {String(initialTotal)} from M₀ · {constant}</p>
        <table className="petri-table">
            <thead><tr><th>Place</th><th>{complete ? 'Maximum reachable tokens' : 'Known lower bound on maximum'}</th></tr></thead>
            <tbody>{bounds.map(({ place, maximum }) => <tr key={place.id}>
                <th scope="row">{place.data.label}</th><td>{maximum === OMEGA ? 'ω (unbounded)' : String(maximum)}</td>
            </tr>)}</tbody>
        </table>
    </>
}

function MarkingList({ nodes }) {
    return <ul className="petri-list">{nodes.map(node => <li key={node.id}>M{node.id} = {formatMarking(node.marking)}</li>)}</ul>
}

function Liveness({ net, exact, abstract, unbounded }) {
    const complete = exact.status === 'complete'
    const deadlocks = exact.nodes.filter(node => !net.rules.some(rule => enabled(node.marking, rule)))
    const levels = complete ? liveness(net, exact) : []
    const canFire = new Set(abstract.edges.map(edge => edge.transition))

    return <>
        <p><strong>{deadlocks.length ? 'Reachable deadlock found' : complete ? 'Deadlock-free' : 'Deadlock freedom undetermined'}</strong></p>
        <MarkingList nodes={deadlocks} />
        {complete && <p><strong>{levels.every(({ level }) => level === 4) ? 'Live net (L4)' : 'Net is not L4-live'}</strong></p>}
        {!complete && <p>{unbounded ? 'The coverability graph can identify dead transitions and possible firings.' :
            'Complete reachability is required to determine all liveness levels here.'}</p>}
        <table className="petri-table">
            <thead><tr><th>Transition</th><th>Highest verified level</th><th>Marking from which it cannot fire again</th></tr></thead>
            <tbody>{net.rules.map((rule, i) => {
                const { level, witness } = levels[i] ?? {}
                const value = level !== undefined ? 'L' + level : canFire.has(rule.id) ? '≥ L1'
                    : abstract.status === 'complete' ? 'L0' : 'Undetermined'
                return <tr key={rule.id}><th scope="row">{rule.data.label}</th><td>{value}</td>
                    <td>{witness ? 'M' + witness.id + ' = ' + formatMarking(witness.marking) : '—'}</td></tr>
            })}</tbody>
        </table>
        <details className="petri-details">
            <summary>Liveness levels</summary>
            <ul className="petri-list">
                <li>L0 · never fires.</li><li>L1 · can fire at least once.</li>
                <li>L2 · can fire arbitrarily many times.</li><li>L3 · can fire infinitely often along one firing sequence.</li>
                <li>L4 · can eventually fire from every reachable marking.</li>
            </ul>
            <p>In a finite reachability graph, arbitrarily many firings imply a cycle that enables infinitely many firings.</p>
        </details>
    </>
}

function Reversibility({ exact }) {
    if (exact.status !== 'complete') return <p>Reversibility is undetermined. This check needs the complete reachability graph.</p>
    const unreachable = reversibility(exact)
    return <>
        <p><strong>{unreachable.length ? 'Net is not reversible' : 'Reversible net'}</strong></p>
        <p>{unreachable.length ? 'M₀ cannot be reached from these markings.' : 'M₀ is reachable from every reachable marking.'}</p>
        <MarkingList nodes={unreachable} />
    </>
}

function Fairness({ net, exact }) {
    if (exact.status !== 'complete') return <p>Bounded fairness is undetermined. This check needs the complete reachability graph.</p>
    const pairs = unfairPairs(net, exact)
    return <>
        <p><strong>{pairs.length ? 'Net is not bounded-fair' : 'Bounded-fair net'}</strong></p>
        <p>For each pair, neither transition may fire arbitrarily many times while the other does not fire.</p>
        {pairs.length > 0 && <table className="petri-table">
            <thead><tr><th>Transition on a repeatable cycle</th><th>Absent transition</th><th>Cycle witness</th></tr></thead>
            <tbody>{pairs.map(({ rule, excluded, state }) => <tr key={JSON.stringify([rule.id, excluded.id])}>
                <th scope="row">{rule.data.label}</th><td>{excluded.data.label}</td>
                <td>M{state} = {formatMarking(exact.nodes[state].marking)}</td>
            </tr>)}</tbody>
        </table>}
    </>
}

const panels = { Boundedness, Liveness, Reversibility, Fairness }

export function BehavioralAnalysis({ property }) {
    const analysis = useMemo(analyzeNet, [])
    if (!analysis) return <p className="box p-5 mt-5">Draw a net in the <Link className="underline" to="../editor">Petri Net Editor</Link> to analyze it.</p>
    const Panel = panels[property]
    return <section className="box p-5 mt-5 petri-panel">
        <h2>{property}</h2>
        {analysis.abstract.status === 'partial' && <p className="petri-notice">Exploration stopped at the display limit.</p>}
        <Panel {...analysis} />
        <Link className="btn btn-outline-primary" to="../reachability">Open marking diagrams</Link>
    </section>
}
