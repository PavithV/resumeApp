import { useState } from 'react'
import type { MovableSection, SectionId } from '../../core/section-order'
import { LABELS } from '../../core/templates/language'
import { useTexts } from '../../i18n'
import { Icon } from '../Icon'
import { ListItem } from '../ListItem'
import { navigate } from '../route'
import { getList, insertItem, moveItem } from './edit'
import { describeEntry, needsAttention, type Editor } from './editor'
import { Field } from './Field'
import { fieldsOf, kindOf, pathOf, type FieldName } from './form'
import { OrderedList, SortButton } from './OrderedList'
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
      {cardsOf(section).map((fields) => {
        const [first] = fields
        const path = pathOf(first, entry ?? 0)
        return kindOf(path) === 'texts' ? (
          <PointList
            key={path}
            editor={editor}
            path={path}
            label={texts.fields[first]}
          />
        ) : (
          <div className="card" key={path}>
            <div className="pair">
              {fields.map((field) => {
                const example = texts.examples[field]
                return (
                  <Field
                    key={field}
                    editor={editor}
                    path={pathOf(field, entry ?? 0)}
                    label={texts.fields[field]}
                    hint={texts.hints[field]}
                    example={example && texts.example(example)}
                  />
                )
              })}
            </div>
          </div>
        )
      })}
    </>
  )
}

/** A list of points has a card of its own, the fields around it share one */
function cardsOf(section: SectionId) {
  const cards: [FieldName, ...FieldName[]][] = []
  let isAlone = true
  for (const field of fieldsOf(section)) {
    const isList = kindOf(pathOf(field, 0)) === 'texts'
    const last = cards[cards.length - 1]
    if (last && !isAlone && !isList) {
      last.push(field)
    } else {
      cards.push([field])
    }
    isAlone = isList
  }
  return cards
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
  const [isSorting, setSorting] = useState(false)

  return (
    <>
      <h2 tabIndex={-1}>{texts.sections[section]}</h2>
      <div className="card">
        {entries.length > 0 && (
          <>
            <div className="head">
              <h3>{texts.entryList}</h3>
              <SortButton
                list={texts.sections[section]}
                count={entries.length}
                isSorting={isSorting}
                onChange={setSorting}
              />
            </div>
            <div className="rows">
              <OrderedList
                label={texts.sections[section]}
                isSorting={isSorting}
                onMove={(index, offset) => {
                  editor.change((latest) =>
                    moveItem(latest, section, index, offset)
                  )
                }}
                items={entries.map((_, i) => {
                  const { name, details } = describeEntry(
                    resume,
                    section,
                    i,
                    texts
                  )
                  return {
                    key: `${i}`,
                    name,
                    content: (
                      <ListItem
                        name={name}
                        details={details}
                        warning={
                          needsAttention(check, `${section}.${i}`)
                            ? texts.pleaseCheck
                            : undefined
                        }
                        onOpen={() => {
                          navigate({ screen: 'edit', id, section, entry: i })
                        }}
                      />
                    ),
                    button: (
                      <button
                        type="button"
                        className="bare"
                        aria-label={texts.deleteItem(name)}
                        onClick={() => {
                          editor.remove(section, i, name)
                        }}
                      >
                        <Icon name="delete" />
                      </button>
                    )
                  }
                })}
              />
            </div>
          </>
        )}
        <button
          type="button"
          className="full"
          onClick={() => {
            editor.change((latest) =>
              insertItem(latest, section, getList(latest, section).length, {})
            )
            navigate({ screen: 'edit', id, section, entry: entries.length })
          }}
        >
          <Icon name="plus" />
          {texts.addEntry}
        </button>
      </div>
      {entries.length > 0 && (
        <div className="card">
          <Field
            editor={editor}
            path={`headings.${section}`}
            label={texts.heading}
            example={LABELS[language].headings[section]}
          />
        </div>
      )}
    </>
  )
}
