import { singleColumnTemplate } from './singleColumn'

/** Crimson Text, with the name and the contacts between two rules */
const template9 = singleColumnTemplate({
  margins: 'top=20mm,bottom=18mm,left=24mm,right=24mm',
  fonts: `\\setmainfont{CrimsonText}[
  Path=fonts/,
  Extension=.ttf,
  UprightFont=*-Regular,
  BoldFont=*-SemiBold,
  ItalicFont=*-Italic,
  BoldItalicFont=*-SemiBold
]`,
  colors: { ink: '1A1A1A', muted: '474747', rule: '1A1A1A', heading: '1A1A1A' },
  body: [11.5, 14.6],
  name: { size: [30, 34], font: '' },
  contacts: { size: [10.5, 13.5], font: '', gap: '1.5mm', sep: '5mm' },
  topRule: { width: '2pt', gap: '4mm' },
  headerRule: { width: '0.5pt', gap: '4mm' },
  headerGap: '5mm',
  section: {
    size: [15, 18],
    font: '',
    uppercase: false,
    ruleWidth: '0.5pt',
    gapTitleRule: '0.8mm',
    gapRuleContent: '2.4mm',
    gap: '5.5mm'
  },
  entryGap: '3.2mm',
  date: { size: [11, 14], font: '\\itshape' },
  context: {
    size: [11.5, 14.6],
    gap: '0.2mm',
    font: '\\itshape\\color{cvmuted}',
    org: '',
    meta: '',
    sep: ', '
  },
  textGap: '1mm',
  items: { gap: '1.2mm', itemsep: '0.4mm', indent: '5mm' },
  tags: { size: [10.75, 13.8], gap: '1.2mm', sep: ', ' },
  rows: { labelWidth: '32mm', labelGap: '4mm', gap: '1.6mm', sep: ', ' }
})

export default template9
