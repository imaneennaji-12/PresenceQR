export function evaluate(yTrue, yPred) {
  let vp = 0, fp = 0, fn = 0, vn = 0
  yTrue.forEach((y, i) => {
    if (yPred[i]) y ? vp++ : fp++
    else y ? fn++ : vn++
  })
  const precision = vp + fp ? vp / (vp + fp) : 0
  const rappel = vp + fn ? vp / (vp + fn) : 0
  const f1 = precision + rappel ? (2 * precision * rappel) / (precision + rappel) : 0
  return { vp, fp, fn, vn, precision, rappel, f1, exactitude: (vp + vn) / yTrue.length }
}