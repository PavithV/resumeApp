import { singleColumnTemplate } from './singleColumn'

/** Libre Franklin, with every section heading in a light box */
const template3 = singleColumnTemplate({
  margins: 'top=16mm,bottom=16mm,left=18mm,right=18mm',
  fonts: `\\setmainfont{LibreFranklin}[
  Path=fonts/,
  Extension=.ttf,
  UprightFont=*-Regular,
  BoldFont=*-Bold,
  ItalicFont=*-Italic,
  BoldItalicFont=*-Bold
]`,
  colors: { ink: '1C1C1C', muted: '4A4A4A', rule: 'DDE3E8', heading: '1F3A52' },
  body: [10, 14],
  name: { size: [24, 28], font: '\\bfseries\\color{cvheading}' },
  contacts: { size: [9, 12.5], font: '', gap: '2.5mm', sep: '5mm' },
  headerGap: '5mm',
  section: {
    size: [11, 13.5],
    font: '\\bfseries',
    uppercase: false,
    box: 'DDE3E8',
    ruleWidth: '0pt',
    gapTitleRule: '0pt',
    gapRuleContent: '2.6mm',
    gap: '5mm'
  },
  entryGap: '3.4mm',
  date: { size: [9, 12], font: '' },
  context: {
    size: [9.5, 13],
    gap: '0.6mm',
    font: '\\color{cvmuted}',
    org: '',
    meta: '',
    sep: ', '
  },
  textGap: '1.4mm',
  items: { gap: '1.4mm', itemsep: '0.6mm', indent: '4.5mm' },
  tags: { size: [9, 12.5], gap: '1.4mm', sep: ', ' },
  rows: { labelWidth: '34mm', labelGap: '4mm', gap: '2mm', sep: ', ' }
})

export default template3
