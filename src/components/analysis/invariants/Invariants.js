import React, { useState } from 'react'
import { MatrixTable } from '../incidence_matrix/MatrixTable'
import { readMatrices } from '../incidence_matrix/utils'
import { formatMarking } from '../../../petriNet'

function Equation({ row, variables, symbol }) {
    const terms = row.flatMap((coefficient, i) => coefficient === BigInt(0) ? [] :
        [{ coefficient, variable: variables[i], index: i }])

    return <>{terms.length ? terms.map(({ coefficient, variable, index }, i) => {
        const negative = coefficient < BigInt(0)
        const absolute = negative ? -coefficient : coefficient
        return <React.Fragment key={index}>
            {negative ? (i ? ' − ' : '−') : i ? ' + ' : ''}
            {absolute === BigInt(1) ? '' : String(absolute)}
            {symbol}<sub>{variable}</sub>
        </React.Fragment>
    }) : '0'} = 0</>
}

function Candidate({ matrix, variables, initial, placeInvariant }) {
    const [input, setInput] = useState('')
    const [answer, setAnswer] = useState('')
    const symbol = placeInvariant ? 'y' : 'x'
    function check(event) {
        event.preventDefault()
        const entries = input.trim().replace(/^\(|\)$/g, '').split(/[\s,]+/).filter(Boolean)
        if (entries.length !== variables.length || entries.some(entry => !/^[+-]?\d+$/.test(entry))) {
            setAnswer('Enter ' + variables.length + ' integers in the displayed order.')
            return
        }
        const vector = entries.map(entry => BigInt(entry))
        const dot = row => row.reduce((sum, n, i) => sum + n * vector[i], BigInt(0))
        const result = matrix.map(dot)
        if (result.some(value => value !== BigInt(0))) {
            setAnswer('The product is ' + formatMarking(result) + '. A solution must give the zero vector.')
            return
        }
        const positive = vector.every(value => value > BigInt(0))
        if (placeInvariant) {
            setAnswer('P-invariant verified. The weighted token sum yᵀM is always ' + dot(initial) + '.' +
                (positive ? ' This strictly positive vector certifies structural boundedness.' : ''))
        } else {
            const executable = vector.every(value => value >= BigInt(0))
            setAnswer('Cx = 0 verified.' + (executable
                ? ' A firing sequence with these counts has zero net change of marking.' :
                ' Firing counts must be nonnegative.') + (positive ? ' This vector certifies algebraic consistency.' : ''))
        }
    }

    return <form className="mark-query" onSubmit={check}>
        <label htmlFor="candidate-vector">Check your candidate {symbol}</label>
        <input id="candidate-vector" value={input} placeholder={variables.map(() => '0').join(', ')}
            onChange={event => { setInput(event.target.value); setAnswer('') }} />
        <button type="submit" className="btn btn-outline-primary">Check equation</button>
        <span role="status">{answer}</span>
    </form>
}

export function Invariants({ placeInvariant = false }) {
    const { A, C, labels, initial } = readMatrices()
    const matrix = placeInvariant ? A : C
    const variableLabels = placeInvariant ? labels.columns : labels.rows
    const rowLabels = placeInvariant ? labels.rows : labels.columns
    const symbol = placeInvariant ? 'y' : 'x'
    const title = placeInvariant ? 'P-Invariants' : 'T-Invariants'
    return <section className="box p-5 mt-5 petri-panel" key={title}>
        <h2>{title}</h2>
        <p>{placeInvariant
            ? 'Solve yᵀC = 0 (equivalently Ay = 0). The weighted token sum yᵀM stays constant under firing.'
            : 'Solve Cx = 0. For a sequence that can fire, Cx is the net marking change for its firing counts x.'}</p>
        <MatrixTable matrix={matrix} labels={{ rows: rowLabels, columns: variableLabels }} />
        {variableLabels.length > 0 && <>
            <p><strong>Vector order · </strong>{variableLabels.join(', ')}</p>
            <ul className="petri-list">
                {matrix.map((row, i) => <li key={i}><strong>{rowLabels[i]} · </strong>
                    <Equation row={row} variables={variableLabels} symbol={symbol} /></li>)}
            </ul>
            <Candidate matrix={matrix} variables={variableLabels} initial={initial} placeInvariant={placeInvariant} />
        </>}
    </section>
}
