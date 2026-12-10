import React from 'react'
import { Handle, Position } from 'reactflow';
import { NodeName } from './NodeName'

export const TransitionNode = ({ data }) => {

    return (
        <div className={'my-custom-node transition-node' + (data.simulation ? ' token-game-node' : '')
            + (data.enabled ? ' token-enabled' : '') + (data.firing ? ' token-firing' : '')}
            title={data.label + (data.simulation ? (data.enabled ? ' · enabled' : ' · disabled') : '')}>
            <Handle type="source" position={Position.Right} />
            <NodeName label={data.label} editor={data.nameEditor} />
            <Handle type="target" position={Position.Left} />
        </div>
    )
}
