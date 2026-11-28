import { figureRef } from '../arithmetic/screeningFigures.js'

const squarePrompt = 'Markera alla kvadrater.'
const circlePrompt = 'Markera alla cirklar.'
const squareOne = 'Vilken figur är en kvadrat?'
const squareFeedback = 'Kvadraten har fyra lika långa sidor och fyra räta hörn.'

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
    ['vt-circle-small', 'vt-ellipse-horizontal', 'vt-circle-large', 'vt-octagon'], [0, 2],
    'Cirklarna har lika långt från mitten till kanten åt alla håll, hur stora de än är.'),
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
    squareFeedback),
  squareRotation: question('square-rotation', 'square', squarePrompt,
    ['vt-square-upright', 'rhombus-equal-sides', 'vt-square-45', 'rectangle-rotated'], [0, 2], squareFeedback),
  squareSize: question('square-size', 'square', squarePrompt,
    ['vt-square-small-upright', 'rectangle-standard', 'vt-square-large', 'rhombus-equal-sides'], [0, 2], squareFeedback),
  squareSides: question('square-sides', 'square', squareOne,
    ['vt-rectangle-matched', 'vt-square-upright'], [1],
    'Båda har fyra räta vinklar. På kvadraten är alla fyra sidor dessutom lika långa.'),
  squareAngles: question('square-angles', 'square', squareOne,
    ['vt-square-upright', 'vt-rhombus-upright'], [0],
    'Båda har fyra lika långa sidor. Kvadraten har också fyra räta hörn.'),
  squareSort: question('square-sort', 'square', squarePrompt,
    ['rhombus-equal-sides', 'vt-square-small', 'rectangle-standard', 'quadrilateral-irregular', 'vt-square-large'], [1, 4],
    'Romben har lika långa sidor. Den avlånga rektangeln har räta vinklar. Kvadraterna har båda egenskaperna.'),
  squareLater: question('square-later', 'square', squarePrompt,
    ['rectangle-rotated', 'vt-square-purple', 'vt-square-green', 'rhombus-equal-sides'], [1, 2], squareFeedback),
  circleRecovery: question('circle-recovery', 'circle', circlePrompt,
    ['vt-circle-recovery', 'vt-ellipse-tilted', 'vt-circle-purple', 'vt-octagon'], [0, 2],
    'Cirklarna har lika långt från mitten till kanten. Ellipsen är utdragen och åttahörningen har raka sidor.'),
  squareRecovery: question('square-recovery', 'square', squarePrompt,
    ['rhombus-equal-sides', 'vt-square-recovery', 'rectangle-standard', 'vt-square-large'], [1, 3], squareFeedback),
  squareReview: question('square-review', 'square', squareOne,
    ['rhombus-equal-sides', 'rectangle-rotated', 'vt-square-review', 'quadrilateral-irregular'], [2],
    'Kvadraten har fyra lika långa sidor och fyra räta vinklar även när den vrids.')
}
