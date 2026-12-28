import { expect, test } from 'vitest'
import { CompilerError, toCompilerError } from './compiler'

test('keeps error codes the app knows', () => {
  const error = toCompilerError({ code: 'timeout', message: 'too slow' })
  expect(error).toBeInstanceOf(CompilerError)
  expect(error.code).toBe('timeout')
  expect(error.details).toBe('too slow')
})

test('treats everything else as a crash', () => {
  expect(toCompilerError({ code: 'UNIMPLEMENTED' }).code).toBe('crashed')
  expect(toCompilerError(undefined).code).toBe('crashed')
  expect(toCompilerError(new Error('boom')).details).toBe('boom')
})

test('passes compiler errors through', () => {
  const error = new CompilerError('timeout')
  expect(toCompilerError(error)).toBe(error)
})
