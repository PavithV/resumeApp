/**
 * Writes public/licenses.json, what the app shows as licenses:
 *
 *   npm run licenses                          write the file
 *   npm run licenses -- check                 fail when it is out of date
 *   npm run licenses -- libraries <list>      fail when a Gradle library is
 *                                             missing, one group:name:version
 *                                             in each line
 *
 * Rust, npm and TeX packages are found on their own. Everything else is listed
 * by hand in licenses/parts.json.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import texLicenses from '../tex/licenses.json'
import parts from '../licenses/parts.json'
import type { Licenses, Part } from '../src/features/licenses'

const ROOT = join(import.meta.dirname, '..')
const TARGET = join(ROOT, 'public/licenses.json')

type Source = {
  name: string
  license: string
  version?: string
  url?: string
  notice?: string
  /** files with the text */
  texts: string[]
}

const read = (file: string) => readFileSync(join(ROOT, file), 'utf8')
const readJson = (file: string) =>
  JSON.parse(readFileSync(file, 'utf8')) as unknown

/** License files, only those of MIT when a package offers several licenses */
function licenseFiles(folder: string): string[] {
  const files = readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map(({ name }) => name)
    .filter((file) => /^(licen[sc]e|copying|unlicense)/i.test(file))
    .filter(
      (file) => /\.(txt|md)$|^[^.]+$/i.test(file) && !file.endsWith('.rs')
    )
    .sort()
  const mit = files.filter((file) => /mit/i.test(file))
  return (mit.length ? mit : files).map((file) => join(folder, file))
}

// ---- npm

export function npmParts(): Source[] {
  const found = new Map<string, Source>()
  const visit = (name: string) => {
    const folder = join(ROOT, 'node_modules', name)
    if (found.has(name)) {
      return
    }
    const info = readJson(join(folder, 'package.json')) as {
      version: string
      license: string
      dependencies?: Record<string, string>
    }
    const texts = licenseFiles(folder)
    found.set(name, {
      name,
      version: info.version,
      license: info.license,
      // common-tags has the text only in its repository
      ...(!texts.length && { notice: NPM_NOTICES[name] }),
      texts: texts.length ? texts : ['licenses/MIT.txt']
    })
    Object.keys(info.dependencies ?? {}).forEach(visit)
  }
  const { dependencies } = readJson(join(ROOT, 'package.json')) as {
    dependencies: Record<string, string>
  }
  Object.keys(dependencies).forEach(visit)
  return [...found.values()]
}
const NPM_NOTICES: Record<string, string> = {
  'common-tags': 'Copyright © Declan de Wet'
}

// ---- TeX

const TEX_TEXTS: Record<string, string[]> = {
  'Apache-2.0': ['licenses/Apache-2.0.txt'],
  'GPL-2.0-or-later': ['LICENSE'],
  'GUST Font License': [
    'public/templates/template11/fonts/GUST-FONT-LICENSE.txt'
  ],
  'Knuth License': ['licenses/Knuth.txt'],
  'LPPL-1.3c': ['licenses/LPPL-1.3c.txt'],
  MIT: ['licenses/MIT.txt'],
  'OFL-1.1': ['licenses/OFL-1.1.txt'],
  'Public Domain': [],
  'Unicode-3.0 and LPPL-1.3c': [
    'licenses/Unicode-3.0.txt',
    'licenses/LPPL-1.3c.txt'
  ]
}
/** MIT and OFL ask for the copyright notice */
const TEX_NOTICES: Record<string, string> = {
  'AMS Computer Modern':
    'Copyright (c) 1997, 2009 American Mathematical Society',
  XeTeX: 'Copyright (c) 1994-2008 by SIL International',
  enumitem: 'Copyright (C) 2003-2019 Javier Bezos',
  'hyph-utf8': 'Copyright 2008-2021 TeX Users Group',
  'hyphen-german':
    'Copyright (C) 2013-2021 Stephan Hennig, Werner Lemberg, Günter Milde, Sander van Geloven, Georg Pfeiffer, Gisbert W. Selke, Tobias Wendorf, Keno Wehr',
  marvosym:
    'Copyright (c) 2003-2012 Martin Vogel, Thomas Henlich, Mojca Miklavec',
  titlesec: 'Copyright (C) 1998-2023 Javier Bezos'
}

export function texParts(): Source[] {
  const found = new Map<string, Source>()
  for (const entry of Object.values(texLicenses)) {
    const { license, source } = entry
    const texts = TEX_TEXTS[license]
    const notice = TEX_NOTICES[source]
    if (!texts || (/MIT|OFL/.test(license) && !notice)) {
      throw new Error(`no text or copyright notice for ${source} (${license})`)
    }
    found.set(`${source} ${license}`, {
      name: source,
      license,
      ...('url' in entry && { url: entry.url }),
      ...(notice && { notice }),
      texts
    })
  }
  return [...found.values()]
}

// ---- Rust

type Metadata = {
  packages: {
    id: string
    name: string
    version: string
    license: string | null
    manifest_path: string
    targets: { kind: string[] }[]
  }[]
  resolve: {
    root: string
    nodes: {
      id: string
      deps: { pkg: string; dep_kinds: { kind: string | null }[] }[]
    }[]
  }
}

/** Packages without a license file are parts of a project that has one */
const SAME_PROJECT: [RegExp, string][] = [
  [/^tectonic_/, 'tectonic'],
  [/^alloc-stdlib$/, 'alloc-no-stdlib']
]

/** Packages whose license file is only a link that got lost */
const BROKEN: Record<string, string> = {
  'chrono-tz': 'licenses/chrono-tz.txt'
}

/** Folders of all packages by name, for the texts above */
let folders: Map<string, string> | undefined

function rustParts(): Source[] {
  const found = new Map<string, Source>()
  folders = new Map()
  for (const target of ['aarch64-linux-android', 'x86_64-linux-android']) {
    const { packages, resolve } = JSON.parse(
      execFileSync(
        'cargo',
        [
          'metadata',
          '--format-version=1',
          '--locked',
          '--filter-platform',
          target
        ],
        { cwd: join(ROOT, 'native'), maxBuffer: 2 ** 28, encoding: 'utf8' }
      )
    ) as Metadata
    const byId = new Map(packages.map((item) => [item.id, item]))
    const nodes = new Map(resolve.nodes.map((node) => [node.id, node]))
    for (const item of packages) {
      folders.set(item.name, dirname(item.manifest_path))
    }

    const seen = new Set<string>()
    const visit = (id: string) => {
      const item = byId.get(id)
      // Procedural macros and build scripts do not end up in the program
      const isMacro = item?.targets.some(({ kind }) =>
        kind.includes('proc-macro')
      )
      if (!item || isMacro || seen.has(id)) {
        return
      }
      seen.add(id)
      if (id !== resolve.root) {
        found.set(`${item.name} ${item.version}`, {
          name: item.name,
          version: item.version,
          license: item.license ?? '',
          texts: rustTexts(item.name, item.license ?? '')
        })
      }
      for (const { pkg, dep_kinds } of nodes.get(id)?.deps ?? []) {
        if (dep_kinds.some(({ kind }) => kind === null)) {
          visit(pkg)
        }
      }
    }
    visit(resolve.root)
  }
  return [...found.values()]
}

function rustTexts(name: string, license: string): string[] {
  const broken = BROKEN[name]
  if (broken) {
    return [broken]
  }
  const own = licenseFiles(folders?.get(name) ?? '')
  if (own.length) {
    return own
  }
  const project = SAME_PROJECT.find(([names]) => names.test(name))?.[1]
  if (project) {
    return licenseFiles(folders?.get(project) ?? '')
  }
  if (license.includes('Apache-2.0')) {
    return ['licenses/Apache-2.0.txt']
  }
  throw new Error(`no license text for the Rust package ${name}`)
}

// ---- All together

function build(): Licenses {
  const texts: string[] = []
  const indexOf = (file: string) => {
    const [, name, inner] = /^cargo:([^/]+)\/(.*)$/.exec(file) ?? []
    const path = name ? join(folders?.get(name) ?? '', inner ?? '') : file
    const text = readFileSync(
      path.startsWith('/') ? path : join(ROOT, path),
      'utf8'
    )
      .replace(/\r\n?/g, '\n')
      .replace(/[ \t]+$/gm, '')
      .replace(/^\n+|\n+$/g, '')
    if (text.length < 200) {
      throw new Error(`${path} is not a license text`)
    }
    const known = texts.indexOf(text)
    return known < 0 ? texts.push(text) - 1 : known
  }
  const finish = (sources: Source[]): Part[] =>
    sources
      .map(({ name, version, license, url, notice, texts: files }) => ({
        name,
        ...(version && { version }),
        license,
        ...(url && { url }),
        ...(notice && { notice }),
        texts: files.map(indexOf)
      }))
      // Not localeCompare, which depends on the computer
      .sort((a, b) => (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1))

  const rust = rustParts()
  return {
    groups: {
      app: parts.app.map((part) => finish([part])).flat(),
      templates: parts.templates.map((part) => finish([part])).flat(),
      fonts: finish(parts.fonts),
      compiler: finish(parts.compiler),
      rust: finish(rust),
      tex: finish(texParts()),
      android: finish(parts.android),
      web: finish(npmParts())
    },
    texts
  }
}

/** Gradle libraries that no entry of parts.json covers */
export function unknownLibraries(list: string): string[] {
  const known = parts.android.flatMap(({ maven }) => maven)
  return list
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^[^:\s]+:[^:\s]+:[^:\s]+$/.test(line))
    .filter((line) => !known.some((start) => line.startsWith(start)))
}

if (process.argv[1] === import.meta.filename) {
  const [command, file = ''] = process.argv.slice(2)
  if (command === 'libraries') {
    const list = readFileSync(file, 'utf8')
    const unknown = unknownLibraries(list)
    console.log(list)
    if (unknown.length || !list.includes('androidx.')) {
      console.error(`Not in licenses/parts.json:\n${unknown.join('\n')}`)
      process.exit(1)
    }
  } else {
    const text = `${JSON.stringify(build())}\n`
    if (command !== 'check') {
      writeFileSync(TARGET, text)
      console.log(`${(text.length / 1e6).toFixed(1)} MB`)
    } else if (!existsSync(TARGET) || read('public/licenses.json') !== text) {
      console.error('public/licenses.json is out of date: npm run licenses')
      process.exit(1)
    }
  }
}
