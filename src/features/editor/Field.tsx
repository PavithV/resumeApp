import { useId, type InputHTMLAttributes } from 'react'
import { MAX_LENGTH } from '../../core/fields'
import { templateName } from '../../core/templates'
import { useTexts } from '../../i18n'
import { ChangingText } from '../ChangingText'
import { getList, getText, setValue } from './edit'
import { needsAttention, unsupportedIn, type Editor } from './editor'
import { kindOf } from './form'

/** The counter appears when this part of the limit is used */
const NEARLY_FULL = 0.8

const LINK: InputHTMLAttributes<HTMLInputElement> = {
  inputMode: 'url',
  autoCapitalize: 'none',
  spellCheck: false
}

/** Helps the keyboard and lets Android fill in what it knows */
const ATTRIBUTES: Record<string, InputHTMLAttributes<HTMLInputElement>> = {
  'basics.name': { autoComplete: 'name', autoCapitalize: 'words' },
  'basics.email': { inputMode: 'email', autoComplete: 'email' },
  'basics.phone': { inputMode: 'tel', autoComplete: 'tel' },
  'basics.website': { autoComplete: 'url' }
}

type FieldProps = {
  editor: Editor
  /** Such as work.0.name */
  path: string
  label: string
  hint?: string | undefined
  example?: string | undefined
}

export function Field({ editor, path, label, hint, example }: FieldProps) {
  const { resume, check, change } = editor
  const id = useId()
  const kind = kindOf(path)
  const isList = kind === 'lines'
  const isLong = isList || kind === 'text'
  // The beginning and the end of the same time are next to each other
  const isWide = !/\.(start|end)Date$/.test(path)
  const value = isList
    ? getList(resume, path).join('\n')
    : getText(resume, path)

  const attributes = {
    id,
    value,
    placeholder: example,
    'aria-describedby': `${id}-hints`,
    'aria-invalid': needsAttention(check, path)
  }
  const setText = (text: string) => {
    // Without text there is no first line either
    const lines = text ? text.split('\n') : []
    change((latest) => setValue(latest, path, isList ? lines : text))
  }

  return (
    <div className={isWide ? 'field wide' : 'field'}>
      <label htmlFor={id}>{label}</label>
      {isLong ? (
        // The copy of the text in the style sheet makes the input grow
        <span className="growing" data-text={value || example}>
          <textarea
            {...attributes}
            rows={1}
            onChange={(event) => {
              setText(event.target.value)
            }}
          />
        </span>
      ) : (
        <input
          {...(kind === 'link' && LINK)}
          {...ATTRIBUTES[path]}
          {...attributes}
          onChange={(event) => {
            setText(event.target.value)
          }}
        />
      )}
      <div id={`${id}-hints`}>
        {hint && <p className="hint">{hint}</p>}
        <Length editor={editor} path={path} />
        <Unsupported editor={editor} path={path} />
      </div>
    </div>
  )
}

function Length({
  editor: { resume },
  path
}: {
  editor: Editor
  path: string
}) {
  const texts = useTexts()
  const kind = kindOf(path)
  if (kind === 'texts') {
    return null
  }
  const isList = kind === 'lines'
  const limit = MAX_LENGTH[isList ? 'line' : kind]
  const values = isList ? getList(resume, path) : [getText(resume, path)]
  const length = Math.max(0, ...values.map((value) => String(value).length))
  if (length <= limit * NEARLY_FULL) {
    return null
  }
  const numbers = [
    length.toLocaleString(texts.locale),
    limit.toLocaleString(texts.locale)
  ] as const
  return (
    <p className={length > limit ? 'hint warning' : 'hint'}>
      <ChangingText>
        {length > limit ? texts.tooLong(...numbers) : texts.length(...numbers)}
      </ChangingText>
    </p>
  )
}

/** Says what will be missing in the PDF, nothing vanishes silently */
function Unsupported({
  editor: { resume, check },
  path
}: {
  editor: Editor
  path: string
}) {
  const texts = useTexts()
  const characters = unsupportedIn(check, path)
  if (!characters.length) {
    return null
  }
  return (
    <p className="hint warning">
      <ChangingText>
        {texts.unsupported(
          templateName(resume.selectedTemplate),
          characters.join(' ')
        )}
      </ChangingText>
    </p>
  )
}
