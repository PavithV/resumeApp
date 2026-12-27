/**
 * \cvfit[alignment]{width}{text} prints the text as usual, but wraps it when
 * it is wider than that. For columns that are as wide as their longest text.
 */
export const FIT_SETUP = [
  '\\newsavebox{\\cvfitbox}',
  '\\newcommand{\\cvfit}[3][\\raggedright]{\\sbox{\\cvfitbox}{#3}%',
  '\\ifdim\\wd\\cvfitbox>#2\\relax\\parbox[t]{#2}{#1\\strut #3\\strut}\\else#3\\fi}'
].join('\n')
