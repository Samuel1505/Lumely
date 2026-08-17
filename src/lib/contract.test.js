import { describe, expect, it } from 'vitest'
import { describeContractError, fromStroops, toStroops } from './contract'

describe('toStroops / fromStroops', () => {
  it('converts a whole XLM amount to stroops', () => {
    expect(toStroops('5')).toBe(50_000_000n)
  })

  it('converts a fractional XLM amount to stroops', () => {
    expect(toStroops('5.5')).toBe(55_000_000n)
  })

  it('pads and truncates fractional digits to 7 places', () => {
    expect(toStroops('1.1')).toBe(11_000_000n)
    expect(toStroops('1.12345678')).toBe(11_234_567n)
  })

  it('round-trips back to a decimal string', () => {
    expect(fromStroops(toStroops('12.345'))).toBe('12.3450000')
  })
})

describe('describeContractError', () => {
  it('maps a known payment-tracker contract error code to a readable message', () => {
    const err = new Error('HostError: Error(Contract, #5)')
    expect(describeContractError(err)).toBe('This payment has already been refunded.')
  })

  it('maps a known token error code to a readable message', () => {
    const err = new Error('HostError: Error(Contract, #10)')
    expect(describeContractError(err)).toBe('Insufficient balance to complete this payment.')
  })

  it('falls back to a generic message for an unknown error code', () => {
    const err = new Error('HostError: Error(Contract, #99)')
    expect(describeContractError(err)).toBe('Contract error #99.')
  })

  it('passes through an unrelated error message unchanged', () => {
    const err = new Error('Network request failed')
    expect(describeContractError(err)).toBe('Network request failed')
  })
})
