import React, { useMemo, useState } from 'react'
import { readNet } from '../../petriNet'
import { downloadNet } from '../simulation/netFile'
import { applyReduction, reductions } from './reductions'

export function ReductionRules() {
    const [saved] = useState(readNet)
    const capped = saved.places.some(place => place.data.capacity)
    const candidates = useMemo(() => capped ? [] : reductions(saved), [capped, saved])
    return <section className="box p-5 mt-5 petri-panel">
        <h2>Reduction Rules</h2>
        <p>Find series and parallel fusions, or remove self-loop places and transitions as illustrated in the slides.</p>
        <p>Each download contains one transformation. Compare its marking diagrams with the original to study intermediate markings and firing sequences.</p>
        {capped ? <p>The slide reductions apply to places without explicit capacity limits.</p> : candidates.length ? <table className="petri-table">
            <thead><tr><th>Rule</th><th>Nodes involved</th><th>Reduced copy</th></tr></thead>
            <tbody>{candidates.map((candidate, i) => <tr key={i}>
                <th scope="row">{candidate.kind}</th>
                <td>{candidate.nodes.map(node => node.data.label).join(' → ')}</td>
                <td><button type="button" className="btn btn-outline-primary" onClick={() => {
                    const { nodes, arcs } = applyReduction(saved, candidate)
                    downloadNet(nodes, arcs, 'petri-net-reduced.json')
                }}>Download</button></td>
            </tr>)}</tbody>
        </table> : <p>No reduction pattern found in the current net.</p>}
    </section>
}
