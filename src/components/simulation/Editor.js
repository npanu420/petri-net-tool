import React, { useRef, useState } from 'react'
import 'reactflow/dist/style.css'
import ReactFlow, { MiniMap, Controls, Background, useNodesState, useEdgesState, MarkerType } from 'reactflow'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { getActiveTool, getCanvasOpt, getIsSelectable, getIsSidebarVisible, getModalOpt, getToastOpt,
    setActiveTool, setElementToModify, setIsSidebarVisible, setModalOpt, setToastOpt } from '../../features/controlsSlice'
import { resetNet, saveNet } from '../../features/netSlice'
import { readNet } from '../../petriNet'
import { EditorControls } from './EditorControls'
import { PlaceNode } from './PlaceNode'
import { TransitionNode } from './TransitionNode'
import { downloadNet, parseNetFile } from './netFile'
import { Toast } from '../utils/Toast'
import { Sidebar } from '../utils/Sidebar'
import { Modal } from '../utils/Modal'
import './css/editor.css'

const nodeTypes = { place: PlaceNode, transition: TransitionNode }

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

export function Editor() {
    const dispatch = useDispatch()
    const activeTool = useSelector(getActiveTool)
    const isSelectable = useSelector(getIsSelectable)
    const toastOpt = useSelector(getToastOpt)
    const modalOpt = useSelector(getModalOpt)
    const isSidebarVisible = useSelector(getIsSidebarVisible)
    const canvasOpt = useSelector(getCanvasOpt)
    const [saved] = useState(readNet)
    const [nodes, setNodes, onNodesChange] = useNodesState([...saved.places, ...saved.transitions])
    const [edges, setEdges, onEdgesChange] = useEdgesState(saved.arcs)
    const [flow, setFlow] = useState(null)
    const [message, setMessage] = useState('')
    const [fileError, setFileError] = useState('')
    const wrapper = useRef(null)
    const fileInput = useRef(null)

    function persist(nextNodes = nodes, nextEdges = edges) {
        dispatch(saveNet({ nodes: nextNodes, edges: nextEdges }))
    }

    function update(nextNodes, nextEdges) {
        setNodes(nextNodes)
        setEdges(nextEdges)
        persist(nextNodes, nextEdges)
        setMessage('')
    }

    function addNode(event) {
        if (!flow || !['place', 'transition'].includes(activeTool)) return
        const bounds = wrapper.current.getBoundingClientRect()
        const center = flow.project({ x: event.clientX - bounds.left, y: event.clientY - bounds.top })
        const data = { label: nextLabel(nodes, activeTool) }
        if (activeTool === 'place') data.tokens = '0'
        const node = {
            id: nextId(nodes), type: activeTool, data,
            position: { x: center.x - (activeTool === 'place' ? 30 : 12.5), y: center.y - 30 },
        }
        update([...nodes, node], edges)
    }

    function addArc({ source, target }) {
        if (flow.getNode(source).type === flow.getNode(target).type) {
            dispatch(setToastOpt({ isVisible: true, context: 'pending', title: 'Invalid connection',
                msg: 'Connect a place to a transition or a transition to a place.' }))
            return
        }
        if (edges.some(edge => edge.source === source && edge.target === target)) return
        update(nodes, [...edges, { id: nextId(edges), type: canvasOpt.editor.arcType,
            source, target, label: '1', markerEnd: { type: MarkerType.ArrowClosed } }])
    }

    function editElement(_, element) {
        if (activeTool !== 'pointer') return
        dispatch(setElementToModify(element))
        dispatch(setIsSidebarVisible(true))
        dispatch(setToastOpt({ isVisible: false }))
    }

    function resetCanvas() {
        setNodes([])
        setEdges([])
        dispatch(resetNet())
        dispatch(setModalOpt({ isVisible: false }))
        dispatch(setActiveTool('place'))
        setMessage('')
        setFileError('')
    }

    function updateElement(element) {
        if (element.type === 'place' || element.type === 'transition') {
            const label = element.data.label.trim()
            if (!label || nodes.some(node => node.id !== element.id && node.data.label === label)) return false
            const data = element.type === 'place' ? { label, tokens: String(BigInt(element.data.tokens)) } : { label }
            if (element.type === 'place' && element.data.capacity) data.capacity = String(BigInt(element.data.capacity))
            update(nodes.map(node => node.id === element.id ? { ...node, data } : node), edges)
        } else {
            update(nodes, edges.map(edge => edge.id === element.id ? { ...edge, label: String(BigInt(element.label)) } : edge))
        }
        dispatch(setIsSidebarVisible(false))
        dispatch(setElementToModify({}))
        return true
    }

    function deleteElement(element) {
        if (element.type === 'place' || element.type === 'transition') {
            update(nodes.filter(node => node.id !== element.id),
                edges.filter(edge => edge.source !== element.id && edge.target !== element.id))
        } else {
            update(nodes, edges.filter(edge => edge.id !== element.id))
        }
        dispatch(setIsSidebarVisible(false))
        dispatch(setElementToModify({}))
    }

    async function importNet(event) {
        const file = event.target.files[0]
        event.target.value = ''
        if (!file) return
        try {
            const imported = parseNetFile(await file.text())
            update(imported.nodes, imported.edges)
            setFileError('')
            setMessage('Opened ' + file.name)
            requestAnimationFrame(() => flow?.fitView({ padding: 0.18 }))
        } catch (error) {
            setFileError(error instanceof SyntaxError ? 'The file does not contain valid JSON.' : error.message)
        }
    }

    return <>
        <Toast opt={toastOpt} />
        <Modal opt={modalOpt} canvasOpt={canvasOpt} onResetCanvas={resetCanvas} onChangeStyle={target => {
            update(nodes, edges.map(edge => ({ ...edge, type: canvasOpt[target].arcType })))
            dispatch(setModalOpt({ isVisible: false }))
        }} />
        <Sidebar isVisible={isSidebarVisible} onDelete={deleteElement} onUpdate={updateElement} />
        <EditorControls onSaveCanvas={() => { persist(); setMessage('Net saved on this browser.') }} />
        <div className="petri-actions editor-actions">
            <Link to="../token-game" className="btn btn-primary">Run token game</Link>
            <Link to="../reachability" className="btn btn-outline-primary">View marking diagrams</Link>
            <button type="button" className="btn btn-outline-secondary" onClick={() => fileInput.current.click()}>Open net file</button>
            <button type="button" className="btn btn-outline-secondary" disabled={!nodes.length}
                onClick={() => downloadNet(nodes, edges)}>Download net file</button>
            <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={importNet} />
            <span role="status">{message}</span>
            {fileError && <span role="alert" className="petri-deadlock">{fileError}</span>}
        </div>
        <div className="box petri-canvas editor-canvas" ref={wrapper}>
            <ReactFlow nodes={nodes} edges={edges} minZoom={0.05} maxZoom={4}
                zoomOnScroll={false} nodeTypes={nodeTypes} elementsSelectable={isSelectable}
                deleteKeyCode={null} onInit={setFlow} onPaneClick={addNode} onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange} onConnect={addArc} onNodeClick={editElement} onEdgeClick={editElement}
                onNodeDragStop={(_, node, dragged) => {
                    const positions = new Map((dragged?.length ? dragged : [node]).map(item => [item.id, item.position]))
                    persist(nodes.map(item => positions.has(item.id)
                        ? { ...item, position: positions.get(item.id) } : item))
                }}
                fitView>
                <MiniMap zoomable pannable className="hidden md:block" />
                <Controls /><Background gap={20} />
            </ReactFlow>
        </div>
    </>
}
