import type { MovableSection, SectionId } from '../../core/section-order'
import { LABELS } from '../../core/templates/language'
import { useTexts } from '../../i18n'
import { navigate } from '../route'
import { getList, insertItem, moveItem } from './edit'
import { describeEntry, needsAttention, type Editor } from './editor'
import { Field } from './Field'
import { fieldsOf, kindOf, pathOf } from './form'
import { OrderedList } from './OrderedList'
import { PointList } from './PointList'

/** The content of a section, or one entry of it */
export function SectionPane({
  editor,
  section,
  entry
}: {
  editor: Editor
  section: SectionId
  entry: number | undefined
}) {
  const texts = useTexts()
  if (section !== 'profile' && entry === undefined) {
    return <EntryList editor={editor} section={section} />
  }
  return (
    <>
      <h2 tabIndex={-1}>{texts.sections[section]}</h2>
      <div className="fields">
        {fieldsOf(section).map((field) => {
          const path = pathOf(field, entry ?? 0)
          const label = texts.fields[field]
          const example = texts.examples[field]
          return kindOf(path) === 'texts' ? (
            <PointList key={path} editor={editor} path={path} label={label} />
          ) : (
            <Field
              key={path}
              editor={editor}
              path={path}
              label={label}
              hint={texts.hints[field]}
              example={example && texts.example(example)}
            />
          )
        })}
      </div>
    </>
  )
}

function EntryList({
  editor,
  section
}: {
  editor: Editor
  section: MovableSection
}) {
  const texts = useTexts()
  const { id, resume, language, check } = editor
  const entries = getList(resume, section)

  return (
    <>
      <h2 tabIndex={-1}>{texts.sections[section]}</h2>
      {entries.length > 0 && (
        <OrderedList
          label={texts.sections[section]}
          onMove={(index, offset) => {
            editor.change((latest) => moveItem(latest, section, index, offset))
          }}
          items={entries.map((_, i) => {
            const { name, details } = describeEntry(resume, section, i, texts)
            return {
              key: `${i}`,
              name,
              content: (
                <button
                  type="button"
                  className="title"
                  onClick={() => {
                    navigate({ screen: 'edit', id, section, entry: i })
                  }}
                >
                  {name}
                  {details && <small>{details}</small>}
                  {needsAttention(check, `${section}.${i}`) && (
                    <small className="warning">{texts.pleaseCheck}</small>
                  )}
                </button>
              ),
              buttons: (
                <button
                  type="button"
                  className="quiet"
                  aria-label={texts.deleteItem(name)}
                  onClick={() => {
                    editor.remove(section, i, name)
                  }}
                >
                  {texts.delete}
                </button>
              )
            }
          })}
        />
      )}
      <button
        type="button"
        onClick={() => {
          editor.change((latest) =>
            insertItem(latest, section, getList(latest, section).length, {})
          )
          navigate({ screen: 'edit', id, section, entry: entries.length })
        }}
      >
        {texts.addEntry}
      </button>
      {entries.length > 0 && (
        <Field
          editor={editor}
          path={`headings.${section}`}
          label={texts.heading}
          example={LABELS[language].headings[section]}
        />
      )}
    </>
  )
}
