import { singleColumnTemplate } from './singleColumn'

/**
 * Source Sans Pro, with the name and the section headings to the left of the
 * text
 */
const template5 = singleColumnTemplate({
  margins: 'top=18mm,bottom=18mm,left=40mm,right=20mm',
  fonts: `\\setmainfont{SourceSansPro}[
  Path=fonts/,
  Extension=.otf,
  UprightFont=*-Regular,
  BoldFont=*-Semibold
]`,
  colors: { ink: '222222', muted: '555555', rule: '222222', heading: '222222' },
  body: [10.5, 13.8],
  name: { size: [25, 29], font: '\\bfseries' },
  contacts: { size: [9.75, 13], font: '', gap: '2mm', sep: '5mm' },
  headerGap: '4mm',
  hanging: '20mm',
  section: {
    size: [12.5, 15.5],
    font: '\\bfseries',
    uppercase: false,
    ruleWidth: '0pt',
    gapTitleRule: '0pt',
    gapRuleContent: '2.4mm',
    gap: '6mm'
  },
  entryGap: '3.4mm',
  date: { size: [9.75, 13], font: '' },
  context: {
    size: [10, 13.4],
    gap: '0.4mm',
    font: '',
    org: '',
    meta: '\\color{cvmuted}',
    sep: ' – '
  },
  textGap: '1.4mm',
  items: { gap: '1.4mm', itemsep: '0.5mm', indent: '4.5mm' },
  tags: { size: [9.75, 13], gap: '1.4mm', sep: ', ' },
  rows: { labelWidth: '30mm', labelGap: '4mm', gap: '1.8mm', sep: ', ' }
})

export default template5
