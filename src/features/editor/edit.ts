import { isRecord } from '../../core/fields'
import type { FormValues } from '../../core/types'

/**
 * Changes to a resume. A path such as work.0.name leads to a field or a list,
 * just like in RESUME_FIELDS. The resume that is passed in stays as it is.
 */

function update(
  value: unknown,
  [key, ...rest]: string[],
  change: (value: unknown) => unknown
): unknown {
  if (key === undefined) {
    return change(value)
  }
  if (Array.isArray(value)) {
    return value.map((item: unknown, i) =>
      `${i}` === key ? update(item, rest, change) : item
    )
  }
  const record = isRecord(value) ? value : {}
  return { ...record, [key]: update(record[key], rest, change) }
}

function get(resume: FormValues, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (value, key) =>
        Array.isArray(value)
          ? (value as unknown[])[Number(key)]
          : isRecord(value)
            ? value[key]
            : undefined,
      resume
    )
}

export function getText(resume: FormValues, path: string): string {
  const value = get(resume, path)
  return typeof value === 'string' ? value : ''
}

export function getList(resume: FormValues, path: string): unknown[] {
  const value = get(resume, path)
  return Array.isArray(value) ? value : []
}

export function setValue(
  resume: FormValues,
  path: string,
  value: string | string[]
): FormValues {
  return update(resume, path.split('.'), () => value) as FormValues
}

function changeList(
  resume: FormValues,
  path: string,
  change: (list: unknown[]) => unknown[]
): FormValues {
  return update(resume, path.split('.'), (list) =>
    change(Array.isArray(list) ? list : [])
  ) as FormValues
}

export function insertItem(
  resume: FormValues,
  path: string,
  index: number,
  item: unknown
): FormValues {
  return changeList(resume, path, (list) => [
    ...list.slice(0, index),
    item,
    ...list.slice(index)
  ])
}

export function removeItem(
  resume: FormValues,
  path: string,
  index: number
): FormValues {
  return changeList(resume, path, (list) => list.filter((_, i) => i !== index))
}

/** Swaps an item with the one above (-1) or below (+1) */
export function moveItem(
  resume: FormValues,
  path: string,
  index: number,
  offset: -1 | 1
): FormValues {
  return changeList(resume, path, (list) => {
    const other = index + offset
    if (index in list && other in list) {
      const moved = [...list]
      moved[index] = list[other]
      moved[other] = list[index]
      return moved
    }
    return list
  })
}
