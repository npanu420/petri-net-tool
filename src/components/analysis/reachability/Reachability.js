import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { compileNet, covers, enabled, formatMarking, formatTokens, readNet } from '../../../petriNet'
import { explore, firingSequence } from './kernel'
import { MarkingDiagram } from './MarkingDiagram'

const views = [
    { name: 'Reachability graph', tree: false, symbolic: false },
    { name: 'Reachability tree', tree: true, symbolic: false },
    { name: 'Coverability graph', tree: false, symbolic: true },
    { name: 'Coverability tree', tree: true, symbolic: true },
]

function MarkingQuery({ net, result, symbolic, onSelect }) {
    const [input, setInput] = useState('')
    const [answer, setAnswer] = useState('')
    const available = result.status !== 'unbounded'
    function check(event) {
        event.preventDefault()
        const parts = input.trim().replace(/^\(|\)$/g, '').split(/[\s,]+/).filter(Boolean)
        if (parts.length !== net.places.length || parts.some(part => !/^\d+$/.test(part))) {
            setAnswer('Enter ' + net.places.length + ' nonnegative integers in place order.')
            return
        }
        const target = parts.map(part => BigInt(part))
        const found = result.nodes.find(node => covers(node.marking, target) &&
            (symbolic || covers(target, node.marking)))
        if (found) {
            onSelect(found)
            setAnswer(symbolic ? 'Covered by M' + found.id + '.' : 'Reachable at M' + found.id + '.')
            return
        }
        setAnswer(result.status === 'partial' ? 'Undetermined in the explored portion.' :
            symbolic ? 'This marking is not coverable.' : 'This marking is not reachable.')
    }
    if (!available) return null
    return <form className="mark-query" onSubmit={check}>
        <label htmlFor="target-marking">{symbolic ? 'Coverability query' : 'Reachability query'}</label>
        <input id="target-marking" value={input} placeholder={net.initial.join(', ')}
            onChange={event => { setInput(event.target.value); setAnswer('') }} />
        <button type="submit" className="btn btn-outline-primary">Check marking</button>
        <span role="status">{answer}</span>
    </form>
}

function MarkingDetails({ net, result, selected, tree, symbolic }) {
    const node = tree ? result.tree[selected] : result.nodes[selected]
    const occurrence = tree ? node : result.tree[node.occurrence]
    const sequence = firingSequence(result.tree, occurrence.id)
    const enabledRules = net.rules.filter(rule => enabled(node.marking, rule))
    const label = id => net.rules.find(rule => rule.id === id)?.data.label
    const successors = result.edges.filter(edge => edge.source === (tree ? node.state : node.id))
    const id = tree ? 'N' + selected + ' · M' + node.state : 'M' + selected

    return <div className="mark-inspector">
        <h3>{id} = {formatMarking(node.marking)}</h3>
        <div className="mark-values">
            {net.places.map((place, i) => <span key={place.id}>{place.data.label} <strong>{formatTokens(node.marking[i])}</strong></span>)}
        </div>
        <p><strong>{symbolic ? 'Path in the diagram' : 'Firing sequence'} </strong>{sequence.length
            ? sequence.map(label).join(' → ') : 'ε (initial marking)'}</p>
        {tree && node.repeated !== undefined && <p>Repeated marking · see N{node.repeated}.</p>}
        <p><strong>Enabled </strong>{enabledRules.map(rule => rule.data.label).join(', ') || '∅'}</p>
        <p><strong>Successors in graph </strong>{successors.length
            ? successors.map(edge => label(edge.transition) + ' → M' + edge.target).join(' · ') : '∅'}</p>
        {occurrence.growth.map(({ ancestor, places }, i) => <p key={i} className="omega-reason">
            Comparing with N{ancestor} = {formatMarking(result.tree[ancestor].marking)} introduces ω in&nbsp;
            <strong>{places.map(index => net.places[index].data.label).join(', ')}</strong>.
        </p>)}
    </div>
}

export function Reachability() {
    const [saved] = useState(readNet)
    const net = useMemo(() => compileNet(saved.places, saved.transitions, saved.arcs), [saved])
    const [active, setActive] = useState(0)
    const [selected, setSelected] = useState(0)
    const exact = useMemo(() => explore(net), [net])
    const { name, tree, symbolic } = views[active]
    const needsCoverability = (symbolic || exact.status === 'partial') && exact.status !== 'complete'
    const abstract = useMemo(() => needsCoverability ? explore(net, true) : null, [net, needsCoverability])
    const result = symbolic && abstract ? abstract : exact
    const infinite = exact.status === 'unbounded' || Boolean(abstract?.unboundedPlaces.size)

    function changeView(index) {
        setActive(index)
        setSelected(0)
    }

    if (!net.places.length && !net.rules.length) {
        return <p className="box p-5 mt-5">Draw a net in the <Link className="underline" to="../editor">Petri Net Editor</Link> to explore its markings.</p>
    }

    return <section className="box p-5 mt-5 petri-panel">
        <h2>Reachability &amp; Coverability</h2>
        <p>Place order · <strong>{net.places.map(place => place.data.label).join(', ') || '∅'}</strong></p>
        <div className="petri-actions diagram-tabs" aria-label="Diagram">
            {views.map((view, index) => <button key={view.name} type="button" className="btn btn-outline-primary"
                aria-pressed={index === active} onClick={() => changeView(index)}>{view.name}</button>)}
        </div>
        <h3>{name}</h3>
        {!symbolic && infinite ? <div className="petri-notice">
            <p>The net is unbounded. Its reachability graph has infinitely many markings.</p>
            <button type="button" className="btn btn-outline-primary" onClick={() => changeView(2)}>Open coverability graph</button>
        </div> : <>
            <p>{tree ? result.tree.length + ' occurrences · ' : ''}{result.nodes.length} distinct markings · {result.edges.length} firing edges</p>
            {symbolic && <p>ω denotes arbitrarily many tokens. The diagram answers coverability queries.
                {exact.status === 'complete' && ' For this bounded net, the coverability graph equals the reachability graph.'}</p>}
            {result.status === 'partial' && <p className="petri-notice">Exploration stopped at the display limit. The diagram is partial.</p>}
            <MarkingQuery key={'query-' + active} net={net} result={result} symbolic={symbolic}
                onSelect={node => setSelected(tree ? node.occurrence : node.id)} />
            <MarkingDiagram key={'diagram-' + active} net={net} result={result} isTree={tree}
                selected={selected} onSelect={setSelected} />
            <label className="mark-picker">Inspect marking <select value={selected}
                onChange={event => setSelected(Number(event.target.value))}>
                {(tree ? result.tree : result.nodes).map(node => <option key={node.id} value={node.id}>
                    {tree ? 'N' + node.id + ' · M' + node.state : 'M' + node.id} = {formatMarking(node.marking)}
                </option>)}
            </select></label>
            <MarkingDetails net={net} result={result} selected={selected} tree={tree} symbolic={symbolic} />
        </>}
    </section>
}
