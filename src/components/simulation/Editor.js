import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import 'reactflow/dist/style.css'
import ReactFlow, { MiniMap, Controls, Background, MarkerType, NodeToolbar, useNodesInitialized, useReactFlow } from 'reactflow'
import { Link } from 'react-router-dom'
import { Minus, Plus } from 'react-feather'
import { useDispatch, useSelector } from 'react-redux'
import { getActiveTool, getIsSidebarVisible, getModalOpt, getToastOpt,
    setElementToModify, setIsSidebarVisible, setModalOpt, setToastOpt } from '../../features/controlsSlice'
import { EditorArc } from './EditorArc'
import { EditorControls } from './EditorControls'
import { EditorDeleteButton } from './EditorDeleteButton'
import { PlaceNode } from './PlaceNode'
import { TransitionNode } from './TransitionNode'
import { downloadNet, parseNetFile } from './netFile'
import { useEditorHistory } from './useEditorHistory'
import { Toast } from '../utils/Toast'
import { Sidebar } from '../utils/Sidebar'
import { Modal } from '../utils/Modal'
import './css/editor.css'

const nodeTypes = { place: PlaceNode, transition: TransitionNode }
const edgeTypes = { editorArc: EditorArc }
const gridSize = 20
const multiSelectionKeys = ['Shift', 'Control', 'Meta']
const emptySelection = new Set()

function nextLabel(nodes, type) {
    const labels = new Set(nodes.map(node => node.data.label))
    const prefix = type === 'place' ? 'p' : 't'
    let number = 1
    while (labels.has(prefix + number)) number++
    return prefix + number
}

function nextId(elements) {
    const ids = new Set(elements.map(element => element.id))
    let number = elements.length + 1
    while (ids.has(String(number))) number++
    return String(number)
}

function snap(position) {
    return { x: gridSize * Math.round(position.x / gridSize), y: gridSize * Math.round(position.y / gridSize) }
}

function samePosition(a, b) {
    return a?.x === b?.x && a?.y === b?.y
}

function replaceNodeData(net, node, data) {
    return { ...net, nodes: net.nodes.map(item => item === node ? { ...item, data } : item) }
}

function nextTokenCount(node, step) {
    if (node?.type !== 'place') return null
    const { capacity, tokens } = node.data
    const next = BigInt(tokens ?? 0) + BigInt(step)
    const uncapped = capacity === undefined || capacity === null || capacity === ''
    if (next < BigInt(0) || (step > 0 && !uncapped && next > BigInt(capacity))) return null
    return String(next)
}

function PlaceTokenControls({ place, onChange }) {
    const canRemove = nextTokenCount(place, -1) !== null
    const canAdd = nextTokenCount(place, 1) !== null
    return <div className="editor-token-actions nodrag nopan" role="group" aria-label="Initial tokens"
        onClick={event => event.stopPropagation()}>
        <button type="button" aria-label={'Remove token from ' + place.data.label} disabled={!canRemove}
            title={canRemove ? 'Remove one initial token' : 'The place is empty'} onClick={() => onChange(place.id, -1)}>
            <Minus size={16} aria-hidden="true" />
        </button>
        <span>Token</span>
        <button type="button" aria-label={'Add token to ' + place.data.label} disabled={!canAdd}
            title={canAdd ? 'Add one initial token' : 'Place capacity reached'} onClick={() => onChange(place.id, 1)}>
            <Plus size={16} aria-hidden="true" />
        </button>
    </div>
}

function updateSelection(changes, setSelected) {
    const selectionChanges = changes.filter(change => change.type === 'select')
    if (!selectionChanges.length) return
    setSelected(previous => {
        const next = new Set(previous)
        for (const { id, selected } of selectionChanges) {
            if (selected) next.add(id)
            else next.delete(id)
        }
        return next
    })
}

function FitImportedNet({ onFit }) {
    const initialized = useNodesInitialized()
    const { fitView } = useReactFlow()
    useEffect(() => {
        if (initialized && fitView({ padding: 0.18 })) onFit()
    }, [initialized, fitView, onFit])
    return null
}

export function Editor() {
    const dispatch = useDispatch()
    const activeTool = useSelector(getActiveTool)
    const toastOpt = useSelector(getToastOpt)
    const modalOpt = useSelector(getModalOpt)
    const isSidebarVisible = useSelector(getIsSidebarVisible)
    const { past, present: { nodes, edges, defaultArcType }, future, commit, undo, redo, save } = useEditorHistory()
    const [fitOnLoad] = useState(() => nodes.length > 0)
    const [selectedNodes, setSelectedNodes] = useState(emptySelection)
    const [selectedEdges, setSelectedEdges] = useState(emptySelection)
    const [inlineEdit, setInlineEdit] = useState(null)
    const [dragPositions, setDragPositions] = useState(null)
    const [snapToGrid, setSnapToGrid] = useState(false)
    const [fitImport, setFitImport] = useState(false)
    const [flow, setFlow] = useState(null)
    const [message, setMessage] = useState('')
    const [fileError, setFileError] = useState('')
    const wrapper = useRef(null)
    const fileInput = useRef(null)
    const drag = useRef(null)
    const importRequest = useRef(0)
    const canMove = activeTool === 'pointer'
    const isEraser = activeTool === 'eraser'
    const canSelect = !isEraser
    const editingInline = Boolean(inlineEdit)

    useEffect(() => () => { importRequest.current++ }, [])

    const closeSidebar = useCallback(() => {
        dispatch(setIsSidebarVisible(false))
        dispatch(setElementToModify({}))
    }, [dispatch])

    const closeInlineEdit = useCallback(() => setInlineEdit(null), [])

    const clearSelection = useCallback(() => {
        setSelectedNodes(emptySelection)
        setSelectedEdges(emptySelection)
        closeSidebar()
        closeInlineEdit()
    }, [closeSidebar, closeInlineEdit])

    const startInlineEdit = useCallback(edit => {
        clearSelection()
        setInlineEdit(edit)
    }, [clearSelection])

    const openWeightEdit = useCallback((arc, labelOffset) => {
        startInlineEdit({ arc, labelOffset })
    }, [startInlineEdit])

    const changeGraph = useCallback(edit => {
        if (commit(edit)) setMessage('')
    }, [commit])

    const runHistory = useCallback(action => {
        if (!drag.current && action()) {
            clearSelection()
            setMessage('')
        }
    }, [clearSelection])

    const removeElements = useCallback((nodeIds, edgeIds) => {
        if (!nodeIds.size && !edgeIds.size) return
        changeGraph(net => {
            const nodes = net.nodes.filter(node => !nodeIds.has(node.id))
            const edges = net.edges.filter(edge => !edgeIds.has(edge.id) &&
                !nodeIds.has(edge.source) && !nodeIds.has(edge.target))
            return nodes.length === net.nodes.length && edges.length === net.edges.length ? net : { ...net, nodes, edges }
        })
        clearSelection()
    }, [changeGraph, clearSelection])

    useEffect(() => {
        function onKeyDown(event) {
            const editable = event.target.closest?.(
                'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]'
            )
            if (event.defaultPrevented || event.isComposing || event.altKey || modalOpt.isVisible || drag.current || editable) return

            const key = event.key.toLowerCase()
            if (editingInline) {
                if (key === 'escape') {
                    event.preventDefault()
                    closeInlineEdit()
                }
                return
            }
            if (event.ctrlKey || event.metaKey) {
                if (key === 'z' || (key === 'y' && !event.shiftKey)) {
                    event.preventDefault()
                    runHistory(key === 'y' || event.shiftKey ? redo : undo)
                }
            } else if (key === 'delete' && canSelect && (selectedNodes.size || selectedEdges.size)) {
                event.preventDefault()
                removeElements(selectedNodes, selectedEdges)
            }
        }
        document.addEventListener('keydown', onKeyDown)
        return () => document.removeEventListener('keydown', onKeyDown)
    }, [canSelect, closeInlineEdit, editingInline, modalOpt.isVisible, redo, removeElements, runHistory, selectedEdges, selectedNodes, undo])

    function addNode(event) {
        if (editingInline || event.detail > 1 || !flow || !['place', 'transition'].includes(activeTool)) return
        const bounds = wrapper.current.getBoundingClientRect()
        const center = flow.project({ x: event.clientX - bounds.left, y: event.clientY - bounds.top })
        const position = { x: center.x - (activeTool === 'place' ? 30 : 12.5), y: center.y - 30 }
        changeGraph(net => {
            const data = { label: nextLabel(net.nodes, activeTool) }
            if (activeTool === 'place') data.tokens = '0'
            const node = { id: nextId(net.nodes), type: activeTool, data, position: snapToGrid ? snap(position) : position }
            return { ...net, nodes: [...net.nodes, node] }
        })
    }

    function addArc({ source, target }) {
        if (editingInline) return
        const from = flow?.getNode(source)
        const to = flow?.getNode(target)
        if (!from || !to) return
        if (from.type === to.type) {
            dispatch(setToastOpt({ isVisible: true, context: 'pending', title: 'Invalid connection',
                msg: 'Connect a place to a transition or a transition to a place.' }))
            return
        }
        changeGraph(net => {
            if (net.edges.some(edge => edge.source === source && edge.target === target)) return net
            const edge = { id: nextId(net.edges), type: net.defaultArcType,
                source, target, label: '1', markerEnd: { type: MarkerType.ArrowClosed } }
            return { ...net, edges: [...net.edges, edge] }
        })
    }

    function editElement(element) {
        if (!canSelect || !element) return
        dispatch(setElementToModify(element))
        dispatch(setIsSidebarVisible(true))
        dispatch(setToastOpt({ isVisible: false }))
    }

    function resetCanvas() {
        changeGraph(net => net.nodes.length || net.edges.length ? { ...net, nodes: [], edges: [] } : net)
        clearSelection()
        dispatch(setModalOpt({ isVisible: false }))
        setFileError('')
    }

    const updateArc = useCallback((element, expectedArc) => {
        const label = String(BigInt(element.label ?? 1))
        changeGraph(net => {
            const edge = net.edges.find(item => item.id === element.id)
            if (!edge || (expectedArc && edge !== expectedArc) ||
                (String(edge.label ?? 1) === label && edge.type === element.type &&
                    samePosition(edge.controlOffset, element.controlOffset))) return net
            return { ...net, edges: net.edges.map(item => item === edge
                ? { ...item, label, type: element.type, controlOffset: element.controlOffset } : item) }
        })
    }, [changeGraph])

    const updateNodeData = useCallback((id, changes) => {
        let accepted = false
        changeGraph(net => {
            const node = net.nodes.find(item => item.id === id)
            const { label } = changes
            if (!node || !label || /[\r\n]/.test(label) ||
                net.nodes.some(item => item.id !== id && item.data.label === label)) return net

            accepted = true
            if (Object.entries(changes).every(([key, value]) => node.data[key] === value)) return net
            return replaceNodeData(net, node, { ...node.data, ...changes })
        })
        return accepted
    }, [changeGraph])

    function changeTokens(id, step) {
        changeGraph(net => {
            const place = net.nodes.find(node => node.id === id)
            const tokens = nextTokenCount(place, step)
            if (tokens === null) return net
            return replaceNodeData(net, place, { ...place.data, tokens })
        })
    }

    function updateElement(element) {
        if (element.type === 'place' || element.type === 'transition') {
            const label = element.data.label.trim()
            const data = element.type === 'place' ? { label, tokens: String(BigInt(element.data.tokens)) } : { label }
            if (element.type === 'place') {
                data.capacity = element.data.capacity ? String(BigInt(element.data.capacity)) : undefined
            }
            if (!updateNodeData(element.id, data)) return false
        } else {
            updateArc(element)
        }
        closeSidebar()
        return true
    }

    const deleteElement = useCallback(element => {
        const isNode = element.type === 'place' || element.type === 'transition'
        removeElements(isNode ? new Set([element.id]) : emptySelection, isNode ? emptySelection : new Set([element.id]))
    }, [removeElements])

    const moveControl = useCallback((edge, controlOffset) => {
        changeGraph(net => {
            if (!net.edges.includes(edge) || samePosition(edge.controlOffset, controlOffset)) return net
            return { ...net, edges: net.edges.map(item => item === edge ? { ...item, controlOffset } : item) }
        })
    }, [changeGraph])

    function moveNodes(positions) {
        changeGraph(net => {
            const moved = net.nodes.map(node => {
                const position = positions.get(node.id)
                return position && !samePosition(position, node.position) ? { ...node, position } : node
            })
            return moved.some((node, index) => node !== net.nodes[index]) ? { ...net, nodes: moved } : net
        })
    }

    function onNodesChange(changes) {
        updateSelection(changes, setSelectedNodes)
        // React Flow also emits position changes for keyboard movement.
        if (drag.current) return
        const moved = changes.filter(change => change.type === 'position' && change.position && !change.dragging)
        if (moved.length) moveNodes(new Map(moved.map(({ id, position }) => [id, position])))
    }

    function startDrag(anchor) {
        if (anchor) drag.current = { anchorId: anchor.id, moveGroup: anchor.selected, snapToGrid, positions: null }
    }

    function previewDrag(dragged) {
        if (!drag.current) return
        const { anchorId, moveGroup, snapToGrid: shouldSnap } = drag.current
        const anchor = dragged.find(node => node.id === anchorId)?.position
        if (!anchor) return
        const snapped = shouldSnap ? snap(anchor) : anchor
        const delta = { x: snapped.x - anchor.x, y: snapped.y - anchor.y }
        const positions = new Map(dragged.filter(node => moveGroup || node.id === anchorId).map(({ id, position }) =>
            [id, { x: position.x + delta.x, y: position.y + delta.y }]))
        drag.current.positions = positions
        setDragPositions(positions)
    }

    function stopDrag() {
        if (drag.current?.positions) moveNodes(drag.current.positions)
        drag.current = null
        setDragPositions(null)
    }

    async function importNet(event) {
        const file = event.target.files[0]
        event.target.value = ''
        if (!file) return
        const request = ++importRequest.current
        try {
            const text = await file.text()
            if (request !== importRequest.current) return
            const imported = parseNetFile(text)
            drag.current = null
            setDragPositions(null)
            changeGraph(net => ({ ...imported, defaultArcType: imported.edges[0]?.type ?? net.defaultArcType }))
            clearSelection()
            setFileError('')
            setMessage('Opened ' + file.name)
            setFitImport(imported.nodes.length > 0)
        } catch (error) {
            if (request === importRequest.current) {
                setFileError(error instanceof SyntaxError ? 'The file does not contain valid JSON.' : error.message)
            }
        }
    }

    const singleSelection = canSelect && !editingInline && selectedNodes.size + selectedEdges.size === 1
        ? nodes.find(node => selectedNodes.has(node.id)) ?? edges.find(edge => selectedEdges.has(edge.id))
        : undefined
    const selectedNode = selectedNodes.size ? singleSelection : undefined
    const selectedEdgeId = selectedEdges.size ? singleSelection?.id : undefined

    const canvasNodes = useMemo(() => nodes.map(node => ({
        ...node, ariaLabel: node.data.label,
        position: dragPositions?.get(node.id) ?? node.position, selected: selectedNodes.has(node.id),
        data: canSelect ? { ...node.data, nameEditor: {
            editing: inlineEdit?.node === node,
            onOpen: () => startInlineEdit({ node }),
            onSave: label => updateNodeData(node.id, { label }),
            onClose: closeInlineEdit,
        } } : node.data,
    })), [nodes, dragPositions, selectedNodes, canSelect, inlineEdit, startInlineEdit, updateNodeData, closeInlineEdit])
    const canvasEdges = useMemo(() => edges.map(edge => ({
        ...edge, type: 'editorArc', label: String(edge.label ?? 1), selected: selectedEdges.has(edge.id),
        data: { arc: edge, showHandle: canMove && edge.id === selectedEdgeId, onMoveControl: moveControl,
            onDelete: edge.id === selectedEdgeId ? deleteElement : undefined,
            onEditWeight: canSelect ? openWeightEdit : undefined,
            weightEdit: inlineEdit?.arc === edge ? inlineEdit : undefined, onCloseWeight: closeInlineEdit, onUpdateArc: updateArc },
    })), [edges, canMove, canSelect, selectedEdges, selectedEdgeId, moveControl, deleteElement, openWeightEdit,
        inlineEdit, closeInlineEdit, updateArc])

    function editById(id, elements) {
        editElement(elements.find(element => element.id === id))
    }

    return <>
        <Toast opt={toastOpt} />
        {modalOpt.isVisible && <Modal opt={modalOpt} defaultArcType={defaultArcType} onResetCanvas={resetCanvas} onChangeStyle={type => {
            changeGraph(net => net.defaultArcType === type && net.edges.every(edge => edge.type === type) ? net : {
                ...net, defaultArcType: type, edges: net.edges.map(edge => ({ ...edge, type })),
            })
            dispatch(setModalOpt({ isVisible: false }))
        }} />}
        {isSidebarVisible && <Sidebar isVisible={isSidebarVisible} onDelete={deleteElement} onUpdate={updateElement} />}
        <EditorControls onSaveCanvas={() => { save(); setMessage('Net saved on this browser.') }}
            onOpenNet={() => fileInput.current.click()} onDownloadNet={() => downloadNet(nodes, edges)}
            canDownload={Boolean(nodes.length)} onToolChange={clearSelection} onInteraction={closeInlineEdit}
            canUndo={Boolean(past.length)} canRedo={Boolean(future.length)}
            onUndo={() => runHistory(undo)} onRedo={() => runHistory(redo)}
            canEdit={Boolean(singleSelection)} onEdit={() => editElement(singleSelection)}
            snapToGrid={snapToGrid} onToggleSnap={() => setSnapToGrid(value => !value)} />
        <div className="petri-actions editor-actions" onClickCapture={closeInlineEdit}>
            <Link to="../token-game" className="btn btn-primary">Run token game</Link>
            <Link to="../reachability" className="btn btn-outline-primary">View marking diagrams</Link>
            <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={importNet} />
            <span role="status">{message}</span>
            {fileError && <span role="alert" className="petri-deadlock">{fileError}</span>}
        </div>
        <div className={'box petri-canvas editor-canvas' + (isEraser ? ' editor-eraser' : '')
            + (canMove ? ' editor-select' : '') + (editingInline ? ' editor-inline-editing' : '')} ref={wrapper}
            onClickCapture={event => {
                if (editingInline && !event.target.closest('.editor-inline-form')) {
                    event.preventDefault()
                    event.stopPropagation()
                    closeInlineEdit()
                }
            }}>
            <ReactFlow nodes={canvasNodes} edges={canvasEdges} minZoom={0.05} maxZoom={4}
                zoomOnScroll={false} nodeTypes={nodeTypes} edgeTypes={edgeTypes} elementsSelectable={canSelect && !editingInline}
                nodesDraggable={canMove && !editingInline} nodesConnectable={canSelect && !editingInline}
                multiSelectionKeyCode={multiSelectionKeys} selectionKeyCode={canMove && !editingInline ? 'Shift' : null}
                selectNodesOnDrag={false} elevateEdgesOnSelect
                deleteKeyCode={null} onInit={setFlow} onPaneClick={addNode} onNodesChange={onNodesChange}
                onEdgesChange={changes => updateSelection(changes, setSelectedEdges)} onConnect={addArc}
                onNodeClick={(_, node) => { if (isEraser) deleteElement(node) }}
                onEdgeClick={(event, edge) => {
                    if (isEraser) removeElements(emptySelection, new Set([edge.id]))
                    else if (canSelect && selectedEdges.has(edge.id) && (event.shiftKey || event.ctrlKey || event.metaKey)) {
                        updateSelection([{ type: 'select', id: edge.id, selected: false }], setSelectedEdges)
                    }
                }}
                onNodeDoubleClick={(_, node) => editById(node.id, nodes)}
                onEdgeDoubleClick={(_, edge) => editById(edge.id, edges)}
                onNodeDragStart={(_, node) => startDrag(node)} onSelectionDragStart={(_, group) => startDrag(group[0])}
                onNodeDrag={(_, __, group) => previewDrag(group)} onSelectionDrag={(_, group) => previewDrag(group)}
                onNodeDragStop={stopDrag} onSelectionDragStop={stopDrag}
                fitView={fitOnLoad}>
                {fitImport && <FitImportedNet onFit={() => setFitImport(false)} />}
                {selectedNode && !dragPositions && <NodeToolbar nodeId={selectedNode.id} className="editor-node-actions" isVisible offset={12}>
                    {selectedNode.type === 'place' && <PlaceTokenControls place={selectedNode} onChange={changeTokens} />}
                    <EditorDeleteButton elementLabel={selectedNode.type + ' ' + selectedNode.data.label}
                        onDelete={() => deleteElement(selectedNode)} />
                </NodeToolbar>}
                <MiniMap zoomable pannable position="top-right" className="hidden md:block" style={{ width: 140, height: 96 }} />
                <Controls showInteractive={false} /><Background gap={gridSize} />
            </ReactFlow>
        </div>
    </>
}
