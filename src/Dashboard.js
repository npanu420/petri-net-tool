import React from 'react'
import { Link } from 'react-router-dom'

export function Dashboard() {
    return <section className="box p-5 mt-5 petri-panel">
        <h2>Petri Net Tool</h2>
        <p>Model a weighted place/transition net, run it token by token, and study the markings it can reach.</p>
        <div className="petri-actions">
            <Link to="editor" className="btn btn-primary">Open Petri Net Editor</Link>
            <Link to="token-game" className="btn btn-outline-primary">Run token game</Link>
            <Link to="reachability" className="btn btn-outline-primary">View marking diagrams</Link>
        </div>
        <p>The editor saves your changes on this browser. Download the net file to keep a copy.</p>
        <p>Based on the <a className="underline" href="https://github.com/albertovalerio/petri-nets-tool-reactjs">
            open-source Petri Net Tool by Alberto G. Valerio</a>.</p>
    </section>
}
