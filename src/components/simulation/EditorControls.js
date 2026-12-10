import React, { useState } from 'react'
import * as Icon from 'react-feather'
import { useDispatch, useSelector } from 'react-redux'
import { warnings } from '../../config/warnings'
import { getActiveTool, setActiveTool, setModalOpt } from '../../features/controlsSlice'

export function EditorControls({ onSaveCanvas, onOpenNet, onDownloadNet, canDownload, onToolChange, onInteraction,
    canUndo, canRedo, onUndo, onRedo, canEdit, onEdit, snapToGrid, onToggleSnap }) {
    const dispatch = useDispatch()
    const activeTool = useSelector(getActiveTool)
    const [hovered, setHovered] = useState(null)

    function setTool(tool) {
        if (tool !== activeTool) {
            onToolChange()
            dispatch(setActiveTool(tool))
        }
    }

    const tool = (id, label, icon) => ({ id, label, icon, pressed: activeTool === id, action: () => setTool(id) })
    const groups = [
        { label: 'Build', buttons: [
            tool('place', 'Add place', Icon.Circle),
            tool('transition', 'Add transition', Icon.Smartphone),
            tool('connect', 'Add arc', Icon.ArrowRight),
        ] },
        { label: 'Edit', buttons: [
            tool('pointer', 'Select / Move', Icon.MousePointer),
            { id: 'edit', label: 'Edit selected element', icon: Icon.Edit2, action: onEdit, disabled: !canEdit },
        ] },
        { label: 'Remove', buttons: [
            tool('eraser', 'Eraser', Icon.Delete),
            { id: 'delete', label: 'Clear canvas', icon: Icon.Trash2, action: () => dispatch(setModalOpt({
                isVisible: true, context: 'danger', title: 'Clear canvas?',
                msg: 'Remove all nodes and arcs. Use Undo to restore the net.', confirmBtn: 'Delete',
            })) },
        ] },
        { label: 'History', buttons: [
            { id: 'undo', label: 'Undo', icon: Icon.RotateCcw, action: onUndo, disabled: !canUndo, keys: 'Control+Z' },
            { id: 'redo', label: 'Redo', icon: Icon.RotateCw, action: onRedo, disabled: !canRedo, keys: 'Control+Y Control+Shift+Z' },
        ] },
        { label: 'Layout', buttons: [
            { id: 'snap', label: 'Snap to Grid', icon: Icon.Grid, action: onToggleSnap, pressed: snapToGrid },
            { id: 'arc', label: 'Arc style', icon: Icon.CornerDownRight, action: () => dispatch(setModalOpt({
                isVisible: true, context: 'primary', title: 'Arc style',
                msg: 'Apply a style to all arcs and use it for new connections.', confirmBtn: 'Confirm',
            })) },
        ] },
        { label: 'File', buttons: [
            { id: 'save', label: 'Save net', icon: Icon.Save, action: onSaveCanvas },
            { id: 'open', label: 'Open net file', icon: Icon.Folder, action: onOpenNet },
            { id: 'download', label: 'Download net file', icon: Icon.Download, action: onDownloadNet, disabled: !canDownload },
        ] },
    ]
    const help = warnings[hovered ?? activeTool]

    return <div className="editor-controls mt-5" onClickCapture={onInteraction}>
        <div className="editor-toolbar" role="group" aria-label="Editor controls">
            {groups.map(group => <div key={group.label} className="editor-tool-group" role="group" aria-label={group.label}>
                <div className="editor-tool-group-label" aria-hidden="true">{group.label}</div>
                <ul className="nav nav-boxed-tabs editor-tool-buttons">
                    {group.buttons.map(({ id, label, icon: ButtonIcon, pressed, action, disabled, keys }) =>
                        <li key={id} className="nav-item box">
                            <button type="button" className={'nav-link' + (pressed ? ' active' : '')}
                                aria-label={label} aria-pressed={pressed} aria-keyshortcuts={keys} disabled={disabled}
                                title={label} onClick={action}
                                onMouseEnter={() => setHovered(id)} onMouseLeave={() => setHovered(null)}
                                onFocus={() => setHovered(id)} onBlur={() => setHovered(null)}>
                                <ButtonIcon className="w-6 h-6" aria-hidden="true" />
                            </button>
                        </li>
                    )}
                </ul>
            </div>)}
        </div>
        <div className="box p-5 flex items-center">
            <Icon.Info className="w-6 h-6 flex-shrink-0" aria-hidden="true" />
            <div className="ml-4">
                <div className="font-medium">{help.title}</div>
                <div className="text-slate-500 text-xs mt-0.5">{help.msg}</div>
            </div>
        </div>
    </div>
}
