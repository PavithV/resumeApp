import { useState } from 'react'
import demo from '../../testdata/resumes/de/demo.json'
import {
  toCompilerError,
  type CompileResult,
  type Compiler,
  type CompilerErrorCode
} from '../compiler/compiler'
import { parseResume } from '../core/parse'
import getTemplateData from '../core/templates'
import { useTexts } from '../i18n'

/**
 * One button, one template, one invented resume. It only proves that the
 * compiler works and shows what it costs, until step 6 of the plan replaces it.
 */

type State =
  | { name: 'idle' }
  | { name: 'working' }
  | { name: 'done'; prepareMillis: number; result: CompileResult }
  | { name: 'failed'; code: CompilerErrorCode; details: string }

const seconds = (millis: number, locale: string) =>
  `${(millis / 1000).toLocaleString(locale, { maximumFractionDigits: 2 })} s`

async function createPdf(compiler: Compiler): Promise<State> {
  try {
    const { millis: prepareMillis } = await compiler.prepare()
    const parsed = parseResume(JSON.stringify(demo))
    if (!parsed.ok) {
      throw new Error('demo.json is not a resume')
    }
    const { texDoc, opts } = getTemplateData(parsed.resume, 'de')
    const result = await compiler.compile({
      texDoc,
      inputs: opts.inputs ?? [],
      fonts: opts.fonts ?? []
    })
    return { name: 'done', prepareMillis, result }
  } catch (error) {
    const { code, details } = toCompilerError(error)
    return { name: 'failed', code, details }
  }
}

export function TestPdf({ compiler }: { compiler: Compiler }) {
  const texts = useTexts()
  const [state, setState] = useState<State>({ name: 'idle' })

  const start = () => {
    setState({ name: 'working' })
    void createPdf(compiler).then(setState)
  }

  return (
    <section>
      <h2>{texts.testTitle}</h2>
      <p>{texts.testHint}</p>
      <button type="button" onClick={start} disabled={state.name === 'working'}>
        {texts.createPdf}
      </button>
      <div role="status">
        {state.name === 'working' && <p>{texts.creatingPdf}</p>}
        {state.name === 'done' && (
          <>
            <p>{texts.pdfReady}</p>
            <dl>
              <dt>{texts.preparation}</dt>
              <dd>{seconds(state.prepareMillis, texts.locale)}</dd>
              <dt>{texts.pdf}</dt>
              <dd>{seconds(state.result.millis, texts.locale)}</dd>
              <dt>{texts.pages}</dt>
              <dd>{state.result.pages}</dd>
              <dt>{texts.memory}</dt>
              <dd>{`${Math.round(state.result.peakKb / 1024)} MB`}</dd>
            </dl>
          </>
        )}
        {state.name === 'failed' && (
          <>
            <p>{texts.pdfFailed(state.code)}</p>
            <pre>{state.details}</pre>
          </>
        )}
      </div>
      <small>{navigator.userAgent}</small>
    </section>
  )
}
