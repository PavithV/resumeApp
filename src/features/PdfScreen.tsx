import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import type { Compiler, CompileResult } from '../compiler/compiler'
import { stateFor, type PdfMaker, type PdfState } from '../compiler/pdf-maker'
import { checkResume, isBlocked } from '../core/check'
import type { UnsupportedCharacters } from '../core/clean'
import type { Exchange } from '../exchange/exchange'
import { templateName } from '../core/templates'
import { useTexts, type Texts } from '../i18n'
import type { ResumeDocument } from '../storage/document'
import { fileName } from '../storage/transfer'
import { ChangingText } from './ChangingText'
import { describeField, routeTo } from './editor/editor'
import { goBack, navigate } from './route'
import { SaveAndShare } from './SaveAndShare'

/** Makes the PDF and shows its pages */
export function PdfScreen({
  document,
  maker,
  compiler,
  exchange
}: {
  document: ResumeDocument
  maker: PdfMaker
  compiler: Compiler
  exchange: Exchange
}) {
  const texts = useTexts()
  const { id, resume } = document
  const current = useSyncExternalStore(maker.subscribe, maker.getState)
  const state = stateFor(current, document)
  const check = useMemo(() => checkResume(resume), [resume])
  const create = () => {
    void maker.create(document)
  }

  return (
    <>
      <div className="bar">
        <div className="row">
          <button type="button" className="quiet" onClick={goBack}>
            {texts.back}
          </button>
          <button
            type="button"
            className="quiet"
            onClick={() => {
              navigate({ screen: 'template', id })
            }}
          >
            {texts.changeTemplate}
          </button>
        </div>
      </div>
      <h1 tabIndex={-1}>{texts.pdf}</h1>
      <p>{texts.pdfTemplate(templateName(resume.selectedTemplate))}</p>
      <p role="status">
        <ChangingText>{describe(state, texts)}</ChangingText>
      </p>
      {/* Only decoration, the status above says it in words */}
      {state.status === 'working' && (
        <div className="progress" aria-hidden="true" />
      )}
      {state.status === 'none' &&
        (isBlocked(check) ? (
          <p>{check.blank ? texts.blankResume : texts.pdfBlocked}</p>
        ) : check.unsupported.length ? (
          <Missing
            document={document}
            unsupported={check.unsupported}
            onCreate={create}
          />
        ) : (
          <button type="button" onClick={create}>
            {texts.createPdf}
          </button>
        ))}
      {state.status === 'working' && (
        <button
          type="button"
          className="quiet"
          onClick={() => {
            maker.cancel()
          }}
        >
          {texts.cancel}
        </button>
      )}
      {state.status === 'failed' && (
        <>
          <button type="button" onClick={create}>
            {texts.tryAgain}
          </button>
          {state.error.details && (
            <details>
              <summary>{texts.details}</summary>
              <p className="hint">{texts.detailsHint}</p>
              <pre>{state.error.details}</pre>
            </details>
          )}
        </>
      )}
      {state.status === 'done' && (
        <>
          <SaveAndShare
            exchange={exchange}
            file={() => ({
              name: fileName(document.title, texts.resume, 'pdf'),
              pdf: state.pdf
            })}
            save={texts.savePdf}
            share={texts.sharePdf}
          />
          <Pages
            key={state.document.updatedAt}
            compiler={compiler}
            pdf={state.pdf}
          />
        </>
      )}
    </>
  )
}

function describe(state: PdfState, texts: Texts): string {
  switch (state.status) {
    case 'none':
      return texts.noPdf
    case 'working':
      return texts.creatingPdf
    case 'failed':
      return `${texts.pdfFailed} ${texts.compilerErrors[state.error.code]}`
    case 'done':
      return texts.pdfReady(state.pdf.pages)
  }
}

/** Nothing vanishes silently: the user decides before the PDF is made */
function Missing({
  document: { id, resume },
  unsupported,
  onCreate
}: {
  document: ResumeDocument
  unsupported: UnsupportedCharacters[]
  onCreate: () => void
}) {
  const texts = useTexts()
  return (
    <>
      <p>{texts.missingInPdf(templateName(resume.selectedTemplate))}</p>
      <ul className="ordered">
        {unsupported.map(({ field, characters }) => {
          const name = describeField(resume, field, texts)
          return (
            <li key={field}>
              <p className="content">
                {name}
                <strong>{characters.join(' ')}</strong>
              </p>
              <button
                type="button"
                className="quiet"
                aria-label={texts.changeField(name)}
                onClick={() => {
                  navigate(routeTo(id, field))
                }}
              >
                {texts.change}
              </button>
            </li>
          )
        })}
      </ul>
      <button type="button" onClick={onCreate}>
        {texts.createAnyway}
      </button>
    </>
  )
}

function Pages({ compiler, pdf }: { compiler: Compiler; pdf: CompileResult }) {
  const texts = useTexts()
  const [isLarge, setIsLarge] = useState(false)
  /** null: this page could not be drawn */
  const [images, setImages] = useState<(string | null)[]>([])

  useEffect(() => {
    const closed = new AbortController()
    const drawAll = async () => {
      // One after the other, so that the first page is there quickly
      for (let page = 0; page < pdf.pages; page++) {
        const image = await compiler.drawPage(page).catch(() => null)
        if (closed.signal.aborted) {
          return
        }
        setImages((drawn) => [...drawn.slice(0, page), image])
      }
    }
    void drawAll()
    return () => {
      closed.abort()
    }
  }, [compiler, pdf])

  return (
    <>
      <button
        type="button"
        className="quiet"
        onClick={() => {
          setIsLarge(!isLarge)
        }}
      >
        {isLarge ? texts.shrink : texts.enlarge}
      </button>
      <div
        className={isLarge ? 'pages large' : 'pages'}
        // A keyboard can only move the large pages when they have the focus
        {...(isLarge && {
          tabIndex: 0,
          role: 'region',
          'aria-label': texts.pdf
        })}
      >
        {Array.from({ length: pdf.pages }, (_, page) => {
          const image = images[page]
          return image === null ? (
            <p key={page}>{texts.pageFailed(page + 1)}</p>
          ) : (
            <span className="paper" key={page}>
              {image && (
                <img src={image} alt={texts.page(page + 1, pdf.pages)} />
              )}
            </span>
          )
        })}
      </div>
    </>
  )
}
