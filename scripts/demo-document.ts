/** Prints testdata/resumes/de/demo.json the way the app stores a resume. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseResume } from '../src/core/parse'
import { newDocument, writeDocument } from '../src/storage/document'
import { ROOT } from './cases'

const parsed = parseResume(
  readFileSync(join(ROOT, 'testdata/resumes/de/demo.json'), 'utf8')
)
if (!parsed.ok) {
  throw new Error('demo.json is not a resume')
}
console.log(writeDocument(newDocument('Demo', 'de', parsed.resume)))
