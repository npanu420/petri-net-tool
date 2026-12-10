import React, { useState } from 'react'
import { Check, X } from 'react-feather'

export function ArcWeightEditor({ label, editing, x, y, zoom = 1, onOpen, onSave, onClose }) {
    const style = { transform: `translate(${x}px, ${y}px) scale(${1 / zoom}) translate(-50%, -50%)` }
    if (editing) {
        return <ArcWeightForm label={label} style={style} onSave={onSave} onClose={onClose} />
    }
    if (!onOpen) {
        return <span className="editor-arc-weight nodrag nopan" style={style}>{label}</span>
    }

    return <button type="button" className="editor-arc-weight nodrag nopan"
        style={style}
        title="Edit arc weight" aria-label={'Edit arc weight ' + label}
        onClick={event => {
            event.stopPropagation()
            onOpen()
        }}
        onDoubleClick={event => event.stopPropagation()}
        onKeyDown={event => {
            if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
        }}>{label}</button>
}

function ArcWeightForm({ label, style, onSave, onClose }) {
    const [draft, setDraft] = useState(label)
    const [invalid, setInvalid] = useState(false)

    function submit(event) {
        event.preventDefault()
        const weight = /^\d+$/.test(draft) ? BigInt(draft) : null
        if (weight === null || (weight === BigInt(0) && BigInt(label) !== BigInt(0))) {
            setInvalid(true)
            return
        }
        onSave(String(weight))
        onClose()
    }

    return <form className="editor-inline-form editor-arc-weight-form nodrag nopan" onSubmit={submit}
        style={style}
        onClick={event => event.stopPropagation()}
        onDoubleClick={event => event.stopPropagation()}
        onKeyDown={event => {
            event.stopPropagation()
            if (event.key === 'Escape') {
                event.preventDefault()
                onClose()
            }
        }}>
        <div className="editor-inline-entry">
            <button type="button" aria-label="Cancel arc weight" title="Cancel arc weight" onClick={onClose}>
                <X size={14} aria-hidden="true" />
            </button>
            <input type="text" inputMode="numeric" autoFocus aria-label="Arc weight" aria-invalid={invalid}
                value={draft} onFocus={event => event.target.select()} onChange={event => {
                    const value = event.target.value
                    if (!/^\d*$/.test(value)) return
                    setDraft(value)
                    setInvalid(false)
                }} />
            <button type="submit" aria-label="Save arc weight" title="Save arc weight">
                <Check size={14} aria-hidden="true" />
            </button>
        </div>
        {invalid && <span role="alert" className="petri-deadlock">Enter a positive integer.</span>}
    </form>
}
