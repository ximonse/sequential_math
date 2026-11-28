import { figureRef } from '../arithmetic/screeningFigures.js'

const squarePrompt = 'Markera alla kvadrater.'
const circlePrompt = 'Markera alla cirklar.'
const squareOne = 'Vilken figur är en kvadrat?'
const squareFeedback = 'Kvadraterna har fyra lika långa sidor och fyra räta vinklar även när de vrids.'

function question(id, concept, promptSv, figures, correctIndexes, explanationSv) {
  const options = figures.map(id => ({ id, image: figureRef(id) }))
  return {
    taskId: 'vt-' + id, taskVersion: 1, skill: 'geometry_plane', concept, minimumLevel: 1,
    promptSv, options, correctOptionIds: correctIndexes.map(index => options[index].id),
    responseMode: correctIndexes.length > 1 ? 'multiple' : 'single', images: [], explanationSv
  }
}

export const pilotQuestions = {
  circleStart: question('circle-start', 'circle', 'Vilken figur är en cirkel?',
    ['triangle-standard', 'circle-standard', 'pentagon-standard', 'quadrilateral-irregular'], [1],
    'Cirkeln har en rund kant utan hörn. De andra figurerna har raka sidor och hörn.'),
  circleSize: question('circle-size', 'circle', circlePrompt,
    ['vt-circle-small', 'vt-hexagon-large', 'vt-circle-large', 'vt-pentagon-small'], [0, 2],
    'Båda cirklarna har rund kant utan hörn, även när de är olika stora.'),
  circleMix: question('circle-mix', 'circle', circlePrompt,
    ['vt-hexagon-blue', 'vt-circle-orange', 'vt-quadrilateral-orange', 'vt-circle-blue'], [1, 3],
    'Cirklarna har rund kant. De andra figurerna har raka sidor som möts i hörn.'),
  circleDistance: question('circle-distance', 'circle', 'Vilken figur har lika långt från mitten till kanten åt alla håll?',
    ['vt-ellipse-distances', 'vt-circle-distances'], [1],
    'På cirkeln är det lika långt åt alla håll. På ellipsen är det längre åt sidan än uppåt.'),
  circleSort: question('circle-sort', 'circle', circlePrompt,
    ['vt-circle-small', 'vt-ellipse-tilted', 'vt-octagon', 'vt-circle-large', 'vt-ellipse-horizontal'], [0, 3],
    'På cirkeln är avståndet från mitten till kanten lika åt alla håll. Ellipserna är utdragna och åttahörningen har raka sidor.'),
  circleLater: question('circle-later', 'circle', circlePrompt,
    ['vt-circle-green', 'vt-pentagon-green', 'vt-octagon-purple', 'vt-circle-purple'], [0, 3],
    'Åttahörningen ser nästan rund ut, men kanten består av raka sidor.'),
  squareStart: question('square-start', 'square', squareOne,
    ['triangle-equilateral', 'vt-triangle-right', 'vt-square-upright', 'triangle-scalene-rotated'], [2],
    'Kvadraten har fyra hörn. Alla trianglarna här har tre, även om de ser olika ut.'),
  squareRotation: question('square-rotation', 'square', squarePrompt,
    ['vt-square-upright', 'triangle-standard', 'triangle-rotated', 'vt-square-45'], [0, 3], squareFeedback),
  squareMix: question('square-mix', 'square', squarePrompt,
    ['vt-triangle-blue', 'vt-square-orange', 'vt-square-blue', 'vt-triangle-orange'], [1, 2], squareFeedback),
  squareSides: question('square-sides', 'square', squareOne,
    ['vt-rectangle-matched', 'vt-square-upright'], [1],
    'Båda har fyra räta vinklar. På kvadraten är alla fyra sidor dessutom lika långa.'),
  squareAngles: question('square-angles', 'square', squareOne,
    ['vt-square-contrast', 'vt-rhombus-matched'], [0],
    'Båda har fyra lika långa sidor. Kvadraten har också fyra räta vinklar.'),
  squareSort: question('square-sort', 'square', squarePrompt,
    ['rhombus-equal-sides', 'vt-square-small', 'rectangle-standard', 'quadrilateral-irregular', 'vt-square-large'], [1, 4],
    'Romben har lika långa sidor. Den avlånga rektangeln har räta vinklar. Kvadraterna har båda egenskaperna.'),
  squareLater: question('square-later', 'square', squarePrompt,
    ['vt-triangle-green', 'vt-square-purple', 'vt-square-green', 'vt-triangle-purple'], [1, 2], squareFeedback),
  circleRecovery: question('circle-recovery', 'circle', circlePrompt,
    ['vt-circle-recovery', 'hexagon-irregular', 'vt-circle-purple', 'pentagon-irregular'], [0, 2],
    'Cirklarna har en rund kant. Månghörningarnas kanter består av raka sidor.'),
  squareRecovery: question('square-recovery', 'square', squarePrompt,
    ['triangle-obtuse', 'vt-square-recovery', 'triangle-equilateral-rotated', 'vt-square-large'], [1, 3], squareFeedback),
  squareReview: question('square-review', 'square', squareOne,
    ['rhombus-equal-sides', 'rectangle-rotated', 'vt-square-review', 'quadrilateral-irregular'], [2],
    'Kvadraten har fyra lika långa sidor och fyra räta vinklar även när den vrids.')
}
