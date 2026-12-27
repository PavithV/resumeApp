import { expect, test } from 'vitest'
import { newDocument, type ResumeDocument } from '../storage/document'
import {
  CompilerError,
  type CompileJob,
  type CompileResult,
  type Compiler
} from './compiler'
import { PdfMaker, stateFor } from './pdf-maker'

const result: CompileResult = {
  path: '/a.pdf',
  pages: 1,
  missingCharacters: 0,
  millis: 1,
  peakKb: 1
}

/** Finishes a job only when the test says so, and refuses a second one */
function createCompiler() {
  const jobs: { job: CompileJob; finish: () => void }[] = []
  let stop: ((error: CompilerError) => void) | undefined
  const compiler: Compiler = {
    prepare: () =>
      stop
        ? Promise.reject(new CompilerError('busy'))
        : Promise.resolve({ millis: 0 }),
    compile: (job) => {
      if (stop) {
        return Promise.reject(new CompilerError('busy'))
      }
      return new Promise<CompileResult>((resolve, reject) => {
        stop = reject
        jobs.push({
          job,
          finish: () => {
            resolve(result)
          }
        })
      }).finally(() => {
        stop = undefined
      })
    },
    cancel: () => {
      stop?.(new CompilerError('cancelled'))
      return Promise.resolve()
    },
    drawPage: () => Promise.resolve('')
  }
  return { compiler, jobs }
}

const named = (name: string): ResumeDocument =>
  newDocument('A', 'de', {
    basics: { name },
    headings: {},
    sections: ['profile'],
    selectedTemplate: 10
  })

const settle = () => new Promise((resolve) => setTimeout(resolve))

test('makes a PDF only once for the same content', async () => {
  const { compiler, jobs } = createCompiler()
  const maker = new PdfMaker(compiler)
  const document = named('Ada')
  const first = maker.create(document)
  await maker.create(document)
  await settle()
  expect(maker.getState().status).toBe('working')
  expect(jobs).toHaveLength(1)
  expect(jobs[0]?.job.texDoc).toContain('Ada')

  jobs[0]?.finish()
  await first
  expect(maker.getState()).toMatchObject({ status: 'done', pdf: result })
  await maker.create({ ...document, title: 'Another title' })
  expect(jobs).toHaveLength(1)
})

test('a change means that there is no PDF yet', async () => {
  const { compiler, jobs } = createCompiler()
  const maker = new PdfMaker(compiler)
  const document = named('Ada')
  const done = maker.create(document)
  await settle()
  jobs[0]?.finish()
  await done
  const state = maker.getState()
  expect(stateFor(state, document).status).toBe('done')
  for (const change of [
    { language: 'en' as const },
    { id: 'other' },
    { resume: { ...document.resume, selectedTemplate: 1 } }
  ]) {
    expect(stateFor(state, { ...document, ...change }).status).toBe('none')
  }
})

test('stops the running job for a new one', async () => {
  const { compiler, jobs } = createCompiler()
  const maker = new PdfMaker(compiler)
  void maker.create(named('Ada'))
  await settle()
  const grace = named('Grace')
  const second = maker.create(grace)
  await settle()
  expect(jobs).toHaveLength(2)
  expect(stateFor(maker.getState(), grace).status).toBe('working')
  jobs[1]?.finish()
  await second
  expect(stateFor(maker.getState(), grace).status).toBe('done')
})

test('can be cancelled at any time and started again', async () => {
  const { compiler, jobs } = createCompiler()
  const maker = new PdfMaker(compiler)
  const document = named('Ada')

  // Before the compiler has even begun
  void maker.create(document)
  maker.cancel()
  await settle()
  expect(maker.getState().status).toBe('none')
  expect(jobs).toHaveLength(0)

  void maker.create(document)
  await settle()
  maker.cancel()
  expect(maker.getState().status).toBe('none')
  const last = maker.create(document)
  await settle()
  expect(jobs).toHaveLength(2)
  jobs[1]?.finish()
  await last
  expect(maker.getState().status).toBe('done')
})

test('keeps the reason of a failure and tries again', async () => {
  const { compiler, jobs } = createCompiler()
  let isFull = true
  const maker = new PdfMaker({
    ...compiler,
    compile: (job) =>
      isFull
        ? Promise.reject(new CompilerError('out_of_space'))
        : compiler.compile(job)
  })
  const document = named('Ada')
  await maker.create(document)
  expect(maker.getState()).toMatchObject({
    status: 'failed',
    error: { code: 'out_of_space' }
  })
  isFull = false
  const second = maker.create(document)
  await settle()
  jobs[0]?.finish()
  await second
  expect(maker.getState().status).toBe('done')
})
