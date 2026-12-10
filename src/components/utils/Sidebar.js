import React from 'react'
import { useCallback, useState } from "react"
import { X } from "react-feather"
import { useDispatch, useSelector } from "react-redux"
import { getElementToModify, setElementToModify, setIsSidebarVisible } from "../../features/controlsSlice"
import { arcStyles } from '../simulation/arcPath'
import './css/utils.css'

export const Sidebar = ({isVisible, onDelete, onUpdate}) => {

    const dispatch = useDispatch()
    const el = useSelector(getElementToModify)
    const [error, setError] = useState('')
    const [existingZeroWeight] = useState(() => BigInt(el.type === 'place' || el.type === 'transition' ? 1 : el.label ?? 1) === BigInt(0))

    const onSpinner = useCallback((direction, target) => {
        const value = BigInt((target === 'token' ? el.data.tokens : el.label ?? '1') || '0')
        const minimum = BigInt(target === 'token' ? 0 : 1)
        const next = direction === 'up' ? value + BigInt(1) : value > minimum ? value - BigInt(1) : minimum
        dispatch(setElementToModify({field:target,value:String(next)}))
    },[el, dispatch])

    const onCancelChanges = () => {
        dispatch(setElementToModify({}))
        dispatch(setIsSidebarVisible(false))
        setError('')
    }

    return (
        <div className={'modal modal-slide-over overflow-y-auto ' + (isVisible && el && Object.keys(el).length !== 0 ? 'show' : '')}
            role="dialog" aria-modal="true" aria-label="Edit selected element">
            <div className="modal-dialog">
                <div className="modal-content">
                    <button type="button" className="sidebar-close" aria-label="Close editor" onClick={onCancelChanges}>
                        <X className="w-8 h-8 text-slate-400" />
                    </button>
                    { el && Object.keys(el).length !== 0 ? (
                        <>
                        <div className="modal-header">
                            <h2 className="font-medium text-base mr-auto">Selected Element: {
                                el.type === 'place' ? 'Place '+el.data.label : (el.type === 'transition' ? 'Transition '+el.data.label : 'Edge')
                            }</h2>
                        </div>
                        <div className="modal-body editor-sidebar-body">
                            {
                                el.type === 'place' || el.type === 'transition' ? (
                                    <div>
                                        <label htmlFor="new-label" className="form-label">New Label</label>
                                        <input type="text" id="new-label" className="form-control" value={el.data.label} onChange={(e) => {
                                            setError('')
                                            dispatch(setElementToModify({field:'label',value:e.target.value}))
                                        }} />
                                    </div>    
                                ) : null
                            }
                            {
                                el.type === 'place' ? (
                                    <div className="mt-3">
                                        <label htmlFor="token-spinner" className="form-label">Tokens</label>
                                        <div className="input-group">
                                            <button
                                                type="button"
                                                className="btn btn-default spinner-down"
                                                onClick={() => onSpinner('down','token')}
                                            >-</button>
                                            <input
                                                type="text"
                                                id="token-spinner"
                                                className="form-control text-center"
                                                value={el.data.tokens}
                                                inputMode="numeric"
                                                onChange={event => {
                                                    if (/^\d*$/.test(event.target.value)) dispatch(setElementToModify({field:'token',value:event.target.value}))
                                                }}
                                            />
                                            <button
                                                type="button"
                                                className="btn btn-default spinner-up"
                                                onClick={() => onSpinner('up','token')}
                                            >+</button>
                                        </div>
                                        <label htmlFor="place-capacity" className="form-label mt-3">Capacity (optional)</label>
                                        <input type="text" id="place-capacity" className="form-control" inputMode="numeric"
                                            placeholder="Unlimited" value={el.data.capacity ?? ''}
                                            onChange={event => {
                                                if (/^\d*$/.test(event.target.value)) dispatch(setElementToModify({field:'capacity',value:event.target.value}))
                                            }} />
                                    </div>
                                ) : null
                            }
                            {
                                el.type !== 'place' && el.type !== 'transition' ? (
                                    <div className="mt-3">
                                        <label htmlFor="cardinality-spinner" className="form-label">Cardinality/Multiplicity</label>
                                        <div className="input-group">
                                            <button
                                                type="button"
                                                className="btn btn-default spinner-down"
                                                onClick={() => onSpinner('down','cardinality')}
                                            >-</button>
                                            <input
                                                type="text"
                                                id="cardinality-spinner"
                                                className="form-control text-center"
                                                value={el.label ?? '1'}
                                                inputMode="numeric"
                                                onChange={event => {
                                                    if (/^\d*$/.test(event.target.value)) dispatch(setElementToModify({field:'cardinality',value:event.target.value}))
                                                }}
                                            />
                                            <button
                                                type="button"
                                                className="btn btn-default spinner-up"
                                                onClick={() => onSpinner('up','cardinality')}
                                            >+</button>
                                        </div>
                                        <label htmlFor="arc-style" className="form-label mt-3">Arc style</label>
                                        <select id="arc-style" className="form-control" value={el.type ?? 'default'}
                                            onChange={event => dispatch(setElementToModify({ field: 'arcType', value: event.target.value }))}>
                                            {arcStyles.map(({ type, label }) => <option key={type} value={type}>{label}</option>)}
                                            {el.type === 'smoothstep' && <option value="smoothstep">Rounded orthogonal</option>}
                                            {el.type === 'simplebezier' && <option value="simplebezier">Simple Bézier</option>}
                                        </select>
                                        {el.controlOffset && <button type="button" className="btn btn-outline-secondary mt-3"
                                            onClick={() => dispatch(setElementToModify({ field: 'resetArcControl' }))}>
                                            Reset arc path
                                        </button>}
                                    </div>
                                ) : null
                            }
                            {error && <p role="alert" className="petri-deadlock mt-3">{error}</p>}
                        </div>
                        <div className="modal-footer w-full absolute bottom-0">
                        <button
                                type="button"
                                className="btn btn-outline-secondary mr-2 w-full md:w-max mb-2 md:mb-0"
                                onClick={onCancelChanges}
                            >Cancel changes</button>
                            <button
                                type="button"
                                className="btn btn-danger mr-2 w-full md:w-max mb-2 md:mb-0"
                                onClick={() => { setError(''); onDelete(el) }}
                            >Delete element</button>
                            <button
                                type="button"
                                className="btn btn-primary w-full md:w-max mb-2 md:mb-0"
                                onClick={() => {
                                    if (el.type === 'place' && el.data.tokens === '') {
                                        setError('Enter the initial token count.')
                                    } else if (el.type === 'place' && el.data.capacity &&
                                        BigInt(el.data.tokens) > BigInt(el.data.capacity)) {
                                        setError('Capacity must be at least the initial token count.')
                                    } else if (el.type !== 'place' && el.type !== 'transition' &&
                                        (el.label === '' || (!existingZeroWeight && BigInt(el.label ?? 1) < BigInt(1)))) {
                                        setError('Enter an arc weight of at least one.')
                                    } else if (!onUpdate(el)) {
                                        setError('Enter a unique, nonempty node label.')
                                    } else {
                                        setError('')
                                    }
                                }}
                            >Confirm changes</button>
                        </div>
                        </>
                    ) : null }
                </div>
            </div>
        </div>
    )
}
