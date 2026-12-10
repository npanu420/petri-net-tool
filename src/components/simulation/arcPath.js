import { getBezierPath, getSimpleBezierPath, getSmoothStepPath, getStraightPath } from 'reactflow'

export const arcStyles = [
    { type: 'straight', label: 'Straight' },
    { type: 'default', label: 'Curved' },
    { type: 'step', label: 'Orthogonal' },
]

export function getArcPath(position, type, controlOffset) {
    const { sourceX, sourceY, targetX, targetY } = position
    const orthogonal = type === 'step' || type === 'smoothstep'
    if (!type || type === 'straight') return getStraightPath(position)
    if (!controlOffset) {
        if (orthogonal) return getSmoothStepPath({ ...position, borderRadius: type === 'step' ? 0 : 5 })
        return type === 'simplebezier' ? getSimpleBezierPath(position) : getBezierPath(position)
    }

    // Measure the bend from the midpoint so it moves with the two endpoints.
    const midX = (sourceX + targetX) / 2
    const midY = (sourceY + targetY) / 2
    const x = midX + controlOffset.x
    const y = midY + controlOffset.y
    if (orthogonal) {
        const out = sourceX + 14
        const into = targetX - 14
        const startY = sourceY === y ? y - 14 : y
        const endY = targetY === y ? y + 14 : (y + targetY) / 2
        const start = x >= out ? `H ${x} V ${y}` : `H ${out} V ${startY} H ${x} V ${y}`
        const detour = x >= out && x <= into ? '' : `V ${endY} `
        return [`M ${sourceX},${sourceY} ${start} ${detour}H ${into} V ${targetY} H ${targetX}`, x, y]
    }

    const incoming = Math.max(12, Math.abs(x - sourceX) * 0.45)
    const outgoing = Math.max(12, Math.abs(targetX - x) * 0.45)
    const direction = targetX < sourceX ? -1 : 1
    // Keep the joins smooth and enter the left target handle horizontally.
    const start = `C ${sourceX + incoming},${sourceY} ${x - direction * incoming},${y} ${x},${y}`
    const end = `C ${x + direction * outgoing},${y} ${targetX - outgoing},${targetY} ${targetX},${targetY}`
    return [`M ${sourceX},${sourceY} ${start} ${end}`, x, y]
}
