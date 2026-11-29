const polygon = points => '<polygon points="' + points + '"/>'
const transform = (draw, rotation) => '<g transform="rotate(' + rotation + ' 80 65)">' + draw + '</g>'
const colored = (draw, color) => '<g stroke="' + color + '">' + draw + '</g>'
const blue = '#1d4ed8'
const orange = '#b45309'
const green = '#047857'
const purple = '#7e22ce'

function regular(sides, radius) {
  return polygon(Array.from({ length: sides }, (_, index) => {
    const angle = 2 * Math.PI * index / sides - Math.PI / 2
    return [80 + radius * Math.cos(angle), 65 + radius * Math.sin(angle)].join(',')
  }).join(' '))
}

function circle(radius) {
  return '<circle cx="80" cy="65" r="' + radius + '"/>'
}

function square(size, rotation = 0) {
  const x = 80 - size / 2
  const y = 65 - size / 2
  return transform('<rect x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '"/>', rotation)
}

function ellipse(rotation = 0) {
  return transform('<ellipse cx="80" cy="65" rx="65" ry="38"/>', rotation)
}

const distances = length => '<path d="M80 27V65H' + (80 + length)
  + '" stroke-dasharray="4 3"/><circle cx="80" cy="65" r="2.5" fill="#172536"/>'

const figures = {
  'circle-small': ['Liten cirkel', circle(26)],
  'circle-large': ['Stor cirkel', circle(49)],
  'circle-orange': ['Stor orange cirkel', colored(circle(47), orange)],
  'circle-blue': ['Liten blå cirkel', colored(circle(27), blue)],
  'hexagon-blue': ['Liten blå sexhörning', colored(regular(6, 29), blue)],
  'hexagon-large': ['Stor regelbunden sexhörning', regular(6, 53)],
  'pentagon-small': ['Liten regelbunden femhörning', regular(5, 26)],
  'quadrilateral-orange': ['Stor orange fyrhörning', colored(polygon('24,89 53,20 130,36 122,112'), orange)],
  'circle-distances': ['Cirkel med två radier', circle(38) + distances(38)],
  'ellipse-distances': ['Ellips med två avstånd från mitten', ellipse() + distances(65)],
  'ellipse-tilted': ['Sned avlång ellips', ellipse(-26)],
  'ellipse-horizontal': ['Liggande avlång ellips', ellipse()],
  octagon: ['Regelbunden åttahörning', regular(8, 48)],
  'circle-green': ['Mellanstor grön cirkel', colored(circle(37), green)],
  'pentagon-green': ['Liten grön oregelbunden femhörning', colored(polygon('52,66 60,44 87,37 107,63 89,87'), green)],
  'octagon-purple': ['Stor lila åttahörning', colored(regular(8, 51), purple)],
  'circle-purple': ['Liten lila cirkel', colored(circle(24), purple)],
  'square-upright': ['Upprätt kvadrat', square(74)],
  'square-45': ['Kvadrat vriden 45 grader', square(74, 45)],
  'square-orange': ['Liten orange vriden kvadrat', colored(square(47, 20), orange)],
  'square-blue': ['Stor blå upprätt kvadrat', colored(square(83), blue)],
  'triangle-right': ['Rätvinklig triangel', polygon('31,102 31,25 131,102')],
  'triangle-orange': ['Liten orange triangel', colored(regular(3, 30), orange)],
  'triangle-blue': ['Stor blå lutande triangel', colored(transform(polygon('25,100 65,22 133,102'), -15), blue)],
  'rectangle-matched': ['Avlång rektangel', '<rect x="15" y="28" width="130" height="74"/>'],
  'square-contrast': ['Vriden kvadrat', square(74, 25)],
  'rhombus-upright': ['Romb utan räta hörn', polygon('31.5,29.832 105.5,29.832 128.5,100.168 54.5,100.168')],
  'square-small-upright': ['Liten upprätt kvadrat', square(42)],
  'rectangle-wide': ['Avlång rektangel', '<rect x="25" y="28" width="110" height="74"/>'],
  'parallelogram-matched': ['Parallellogram utan räta hörn',
    polygon('13.5,29.832 123.5,29.832 146.5,100.168 36.5,100.168')],
  'rhombus-matched': ['Sned romb utan räta vinklar', transform(polygon('31.5,29.832 105.5,29.832 128.5,100.168 54.5,100.168'), 25)],
  'square-small': ['Liten vriden kvadrat', square(42, 34)],
  'square-large': ['Stor upprätt kvadrat', square(93)],
  'triangle-green': ['Liten grön trubbvinklig triangel', colored(polygon('53,76 96,76 111,48'), green)],
  'triangle-purple': ['Stor lila rätvinklig triangel', colored(polygon('27,105 27,27 134,105'), purple)],
  'square-purple': ['Stor lila kvadrat vriden 30 grader', colored(square(79, 30), purple)],
  'square-green': ['Liten grön kvadrat vriden 60 grader', colored(square(43, 60), green)],
  'circle-recovery': ['Mellanstor cirkel', circle(34)],
  'square-recovery': ['Kvadrat vriden 15 grader', square(54, 15)],
  'square-review': ['Kvadrat vriden 52 grader', square(67, 52)]
}

export const pilotFigures = Object.fromEntries(Object.entries(figures).map(([id, [nameSv, draw]]) => [
  'vt-' + id, { nameSv, draw, variants: ['standard'], tags: [], dimensions: 2, pilotOnly: true }
]))
