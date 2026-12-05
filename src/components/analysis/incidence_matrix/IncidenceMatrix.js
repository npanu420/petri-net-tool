import React from 'react'
import { MatrixTable } from './MatrixTable'
import { readMatrices } from './utils'

function Neighbourhoods({ places, rules }) {
    const hasArc = value => value > BigInt(0)
    const names = entries => entries.map(entry => entry.data.label).join(', ') || '∅'
    const rows = [
        ...places.map((place, i) => ({
            node: place,
            pre: rules.filter(rule => hasArc(rule.post[i])),
            post: rules.filter(rule => hasArc(rule.pre[i])),
        })),
        ...rules.map(rule => ({
            node: rule,
            pre: places.filter((_, i) => hasArc(rule.pre[i])),
            post: places.filter((_, i) => hasArc(rule.post[i])),
        })),
    ]
    return <table className="petri-table">
        <thead><tr><th>Node</th><th>Preset •x</th><th>Postset x•</th></tr></thead>
        <tbody>{rows.map(({ node, pre, post }) => <tr key={node.id}>
            <th scope="row">{node.data.label}</th><td>{names(pre)}</td><td>{names(post)}</td>
        </tr>)}</tbody>
    </table>
}

export function IncidenceMatrix() {
    const { pre, post, A, C, labels, places, rules } = readMatrices()
    const reversed = { rows: labels.columns, columns: labels.rows }
    return <section className="box p-5 mt-5 petri-panel">
        <h2>Incidence Matrix</h2>
        <p>C = Post − Pre has one row per place and one column per transition. The slides also use A = Cᵀ.</p>
        <h3>C · places × transitions</h3>
        <MatrixTable matrix={C} labels={reversed} />
        <details className="petri-details"><summary>A · transitions × places</summary>
            <MatrixTable matrix={A} labels={labels} />
        </details>
        <details className="petri-details"><summary>Pre and Post weights · transitions × places</summary>
            <h3>Pre</h3><MatrixTable matrix={pre} labels={labels} />
            <h3>Post</h3><MatrixTable matrix={post} labels={labels} />
        </details>
        {Boolean(places.length || rules.length) && <details className="petri-details">
            <summary>Preset and postset</summary>
            <Neighbourhoods places={places} rules={rules} />
        </details>}
    </section>
}
