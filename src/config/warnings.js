export const warnings = {
    place: {
        title: 'Add a place',
        msg: 'Click empty canvas to add a place. Select a place and use + or − to adjust its initial tokens.'
    },
    transition: {
        title: 'Add a transition',
        msg: 'Click empty canvas to add a transition. Click its name to rename it.'
    },
    connect: {
        title: 'Add an arc',
        msg: 'Drag from a right handle to a left handle on a node of the opposite type, or click the two handles in order.'
    },
    pointer: {
        title: 'Select / Move',
        msg: 'Click to select, or Shift-click to select several elements. Drag to move nodes. Click a node name to rename it, or double-click the node to edit its properties.'
    },
    eraser: {
        title: 'Eraser',
        msg: 'Click a node or arc to remove it. Removing a node also removes its connected arcs.'
    },
    arc: {
        title: 'Arc style',
        msg: 'Set the style of all arcs. To change one arc, select and edit it. Drag the handle on a curved or orthogonal arc to adjust its path.'
    },
    delete: {
        title: 'Clear canvas',
        msg: 'Remove all nodes and arcs. Use Undo to restore the net.'
    },
    save: {
        title: 'Save net',
        msg: 'Save the net on this browser.'
    },
    open: {
        title: 'Open net file',
        msg: 'Open a Petri net from a JSON file.'
    },
    download: {
        title: 'Download net file',
        msg: 'Download a JSON copy with the current layout and initial marking.'
    },
    undo: {
        title: 'Undo',
        msg: 'Undo the last edit with Ctrl+Z.'
    },
    redo: {
        title: 'Redo',
        msg: 'Restore an edit with Ctrl+Y or Ctrl+Shift+Z.'
    },
    snap: {
        title: 'Snap to Grid',
        msg: 'Align newly added or dragged nodes to the nearest point of the 20-unit grid. Groups keep their spacing. Turn this off for free placement.'
    },
    edit: {
        title: 'Edit selected element',
        msg: 'Change the label, marking or capacity of a node, or the weight and style of an arc.'
    },
}
