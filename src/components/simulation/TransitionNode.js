import React from 'react'
import { Handle, Position } from 'reactflow';

export const TransitionNode = ({ data }) => {

    return (
        <div className={'my-custom-node transition-node' + (data.simulation ? ' token-game-node' : '')
            + (data.enabled ? ' token-enabled' : '') + (data.firing ? ' token-firing' : '')}
            title={data.label + (data.simulation ? (data.enabled ? ' · enabled' : ' · disabled') : '')}>
            <Handle type="source" position={Position.Right} />
            <label htmlFor="text">{data.label}</label>
            <Handle type="target" position={Position.Left} />
        </div>
    )
}
