import React from 'react'
import { Trash2 } from 'react-feather'

export function EditorDeleteButton({ elementLabel, onDelete, style }) {
    return <button type="button" className="editor-delete-button nodrag nopan"
        aria-label={'Delete ' + elementLabel} style={style} onClick={event => {
            event.stopPropagation()
            onDelete()
        }}>
        <Trash2 size={16} aria-hidden="true" />
        Delete
    </button>
}
