import React, { useState } from 'react'
import { MousePointer, XCircle } from 'react-feather'
import { useDispatch } from 'react-redux'
import { setModalOpt } from '../../features/controlsSlice'
import { arcStyles } from '../simulation/arcPath'
import './css/utils.css'

export function Modal({ opt, defaultArcType, onResetCanvas, onChangeStyle }) {
    const dispatch = useDispatch()
    const clear = opt.confirmBtn === 'Delete'
    const [arcType, setArcType] = useState(defaultArcType === 'smoothstep' ? 'step' :
        defaultArcType === 'simplebezier' ? 'default' : defaultArcType)
    const DialogIcon = clear ? XCircle : MousePointer

    return <div className="modal overflow-y-auto show" role="dialog" aria-modal="true" aria-label={opt.title}>
        <div className="modal-dialog">
            <div className="modal-content">
                <div className="modal-body p-0">
                    <div className="p-5 text-center">
                        <DialogIcon className={'w-16 h-16 mx-auto mt-3 text-' + opt.context} />
                        <div className="text-3xl mt-5">{opt.title}</div>
                        <div className="text-slate-500 mt-2">{opt.msg}</div>
                    </div>
                    {!clear && <ul className="nav nav-boxed-tabs justify-center mb-5 flex-wrap">
                        {arcStyles.map(({ type, label }) => <li key={type} className="intro-x">
                            <div className="nav-item box h-12 mr-3 flex items-center zoom-in">
                                <button type="button" aria-pressed={arcType === type}
                                    className={'nav-link h-full px-6' + (arcType === type ? ' active' : '')}
                                    onClick={() => setArcType(type)}>{label}</button>
                            </div>
                        </li>)}
                    </ul>}
                </div>
                <div className="modal-footer text-center">
                    <button type="button" className="btn btn-outline-secondary w-24 mr-2"
                        onClick={() => dispatch(setModalOpt({ isVisible: false }))}>Cancel</button>
                    <button type="button" className={'btn w-24 btn-' + opt.context}
                        onClick={clear ? onResetCanvas : () => onChangeStyle(arcType)}>{opt.confirmBtn}</button>
                </div>
            </div>
        </div>
    </div>
}
