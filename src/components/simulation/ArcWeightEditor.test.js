import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { ArcWeightEditor } from './ArcWeightEditor'

test('opening the weight editor does not trigger the surrounding arc click', () => {
    const openEditor = jest.fn()
    const selectArc = jest.fn()
    render(<div onClick={selectArc}>
        <ArcWeightEditor label="1" x={0} y={0} onOpen={openEditor} />
    </div>)

    fireEvent.click(screen.getByRole('button', { name: 'Edit arc weight 1' }))

    expect(openEditor).toHaveBeenCalledTimes(1)
    expect(selectArc).not.toHaveBeenCalled()
})

test('losing focus keeps the draft open until a separate cancel action', () => {
    const closeEditor = jest.fn()
    const saveWeight = jest.fn()
    render(<ArcWeightEditor label="1" editing x={0} y={0} onClose={closeEditor} onSave={saveWeight} />)

    const input = screen.getByRole('textbox', { name: 'Arc weight' })
    fireEvent.change(input, { target: { value: '7' } })
    fireEvent.blur(input)
    expect(input).toHaveValue('7')
    expect(closeEditor).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel arc weight' }))
    expect(closeEditor).toHaveBeenCalledTimes(1)
    expect(saveWeight).not.toHaveBeenCalled()
})

test('only accepts digits in the draft and saves large integer weights exactly', () => {
    const saveWeight = jest.fn()
    render(<ArcWeightEditor label="1" editing x={0} y={0} onSave={saveWeight} onClose={jest.fn()} />)
    const input = screen.getByRole('textbox', { name: 'Arc weight' })

    for (const invalid of ['abc', '1e2', '-3', '2.5']) {
        fireEvent.change(input, { target: { value: invalid } })
        expect(input).toHaveValue('1')
    }

    fireEvent.change(input, { target: { value: '' } })
    expect(input).toHaveValue('')
    fireEvent.change(input, { target: { value: '9007199254740993' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save arc weight' }))
    expect(saveWeight).toHaveBeenCalledWith('9007199254740993')
})
