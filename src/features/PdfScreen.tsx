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
import { navigate } from './route'
import { Icon } from './Icon'
import { SaveAndShare } from './SaveAndShare'
import { TopBar } from './TopBar'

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
      <TopBar title={<h1 tabIndex={-1}>{texts.pdf}</h1>} />
      <p
        role="status"
        className={state.status === 'failed' ? 'problem' : 'card'}
      >
        <ChangingText>{describe(state, texts)}</ChangingText>
      </p>
      {/* Only decoration, the status above says it in words */}
      {state.status === 'working' && (
        <div className="progress" aria-hidden="true" />
      )}
      <div className="card">
        <div className="head">
          <p>{texts.pdfTemplate(templateName(resume.selectedTemplate))}</p>
          <button
            type="button"
            className="text"
            onClick={() => {
              navigate({ screen: 'template', id })
            }}
          >
            {texts.changeTemplate}
          </button>
        </div>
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
            <button type="button" className="primary full" onClick={create}>
              <Icon name="pdf" />
              {texts.createPdf}
            </button>
          ))}
        {state.status === 'working' && (
          <button
            type="button"
            className="full"
            onClick={() => {
              maker.cancel()
            }}
          >
            {texts.cancel}
          </button>
        )}
        {state.status === 'failed' && (
          <button type="button" className="primary full" onClick={create}>
            {texts.tryAgain}
          </button>
        )}
        {state.status === 'done' && (
          <SaveAndShare
            isMain
            exchange={exchange}
            file={() => ({
              name: fileName(document.title, texts.resume, 'pdf'),
              pdf: state.pdf
            })}
            save={texts.savePdf}
            share={texts.sharePdf}
          />
        )}
      </div>
      {state.status === 'failed' && state.error.details && (
        <details className="card">
          <summary>
            <span className="content">{texts.details}</span>
            <Icon name="down" isSmall />
          </summary>
          <p className="hint">{texts.detailsHint}</p>
          <pre>{state.error.details}</pre>
        </details>
      )}
      {state.status === 'done' && (
        <Pages
          key={state.document.updatedAt}
          compiler={compiler}
          pdf={state.pdf}
        />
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
      <ul className="rows ordered">
        {unsupported.map(({ field, characters }) => {
          const name = describeField(resume, field, texts)
          return (
            <li key={field}>
              <p className="content fixed-item">
                {name}
                <strong>{characters.join(' ')}</strong>
              </p>
              <div className="tools">
                <button
                  type="button"
                  className="text"
                  aria-label={texts.changeField(name)}
                  onClick={() => {
                    navigate(routeTo(id, field))
                  }}
                >
                  {texts.change}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      <button type="button" className="primary full" onClick={onCreate}>
        <Icon name="pdf" />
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
        className="text zoom"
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
