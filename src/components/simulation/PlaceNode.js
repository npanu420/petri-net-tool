import React from 'react'
import { Handle, Position } from 'reactflow'

export const PlaceNode = ({ data }) => {

    return (
        <div className={'my-custom-node place-node' + (data.simulation ? ' token-game-node' : '')}
            title={data.label + ' · ' + data.tokens + ' tokens' + (data.capacity ? ' · capacity ' + data.capacity : '')}>
            <Handle type="source" position={Position.Right} />
            {
                data.tokens > 0 && data.tokens < 11 ? <div className='token'><img alt={data.tokens + ' tokens'} src={process.env.PUBLIC_URL + '/images/tokens/'+data.tokens+'.svg'} /></div> : (data.tokens > 10 ? <div className='token token-count'>{data.tokens}</div> : null)
            }
            <label htmlFor="text">{data.label}{data.capacity && <small className="place-capacity"> ≤ {data.capacity}</small>}</label>
            <Handle type="target" position={Position.Left} />
        </div>
    )
}
