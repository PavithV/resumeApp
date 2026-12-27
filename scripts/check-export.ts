/**
 * Compares what the app has exported and imported again with demo.json:
 *   tsx scripts/check-export.ts <exported file> <folder with the stored resumes>
 */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readDocument } from '../src/storage/document'
import { importResume } from '../src/storage/transfer'
import { ROOT } from './cases'

const [exported = '', folder = ''] = process.argv.slice(2)
const read = (file: string) => {
  const result = importResume('demo.json', readFileSync(file, 'utf8'))
  assert.ok(result.ok, `${file} is not a resume`)
  return result.resume
}
/** Only the export has `meta`, and JSON knows no undefined */
const content = (resume: object) =>
  JSON.parse(JSON.stringify({ ...resume, meta: undefined })) as object

const demo = content(read(join(ROOT, 'testdata/resumes/de/demo.json')))
assert.deepEqual(content(read(exported)), demo)

const stored = readdirSync(folder).map((file) => {
  const result = readDocument(file, readFileSync(join(folder, file), 'utf8'))
  assert.ok(result.ok, `${file} is damaged`)
  return result.document
})
assert.deepEqual(stored.map(({ title }) => title).sort(), ['Demo', 'Demo 2'])
for (const { resume, language } of stored) {
  assert.deepEqual(content(resume), demo)
  assert.equal(language, 'de')
}
console.log('The exported and the imported resume are complete')
