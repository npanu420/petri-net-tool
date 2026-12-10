import React, { useState } from 'react'
import { Check, X } from 'react-feather'
import { NodeToolbar, Position } from 'reactflow'

export function NodeName({ label, capacity, editor }) {
    const name = <>{label}{capacity && <small className="place-capacity"> ≤ {capacity}</small>}</>

    if (editor?.editing) {
        return <NodeToolbar position={Position.Bottom} offset={8} isVisible>
            <NodeNameForm label={label} onSave={editor.onSave} onClose={editor.onClose} />
        </NodeToolbar>
    }
    if (!editor) return <span className="petri-node-name">{name}</span>

    return <button type="button" className="petri-node-name editor-node-name nodrag nopan" title={'Rename ' + label}
        aria-label={'Rename ' + label}
        onClick={event => {
            event.stopPropagation()
            editor.onOpen()
        }}
        onDoubleClick={event => event.stopPropagation()}
        onKeyDown={event => {
            if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
        }}>{name}</button>
}

function NodeNameForm({ label, onSave, onClose }) {
    const [draft, setDraft] = useState(label)
    const [invalid, setInvalid] = useState(false)

    return <form className="editor-inline-form editor-node-name-form nodrag nopan"
        onSubmit={event => {
            event.preventDefault()
            if (onSave(draft.trim())) onClose()
            else setInvalid(true)
        }}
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
            <button type="button" aria-label="Cancel node name" title="Cancel node name" onClick={onClose}>
                <X size={14} aria-hidden="true" />
            </button>
            <input type="text" autoFocus aria-label="Node name" aria-invalid={invalid} value={draft}
                onFocus={event => event.target.select()} onChange={event => {
                    setDraft(event.target.value)
                    setInvalid(false)
                }} />
            <button type="submit" aria-label="Save node name" title="Save node name">
                <Check size={14} aria-hidden="true" />
            </button>
        </div>
        {invalid && <span role="alert" className="petri-deadlock">Enter a unique, nonempty name.</span>}
    </form>
}
