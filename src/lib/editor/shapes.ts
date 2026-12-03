import { messages } from '../../config/messages.fr.ts';

/** Formes vectorielles créées par le moteur (UI_SPEC.md §8.2). */
export const SHAPE_KINDS = [
  'rect',
  'rounded',
  'circle',
  'triangle',
  'diamond',
  'star',
  'heart',
  'hexagon',
  'speech',
  'thought',
  'explosion',
  'arrow',
  'line',
  'dashed-line',
] as const;

export type ShapeKind = (typeof SHAPE_KINDS)[number];

export const SHAPE_ITEMS: ReadonlyArray<{ id: ShapeKind; label: string }> = [
  { id: 'rect', label: messages['shape.rect'] },
  { id: 'rounded', label: messages['shape.rounded'] },
  { id: 'circle', label: messages['shape.circle'] },
  { id: 'triangle', label: messages['shape.triangle'] },
  { id: 'diamond', label: messages['shape.diamond'] },
  { id: 'star', label: messages['shape.star'] },
  { id: 'heart', label: messages['shape.heart'] },
  { id: 'hexagon', label: messages['shape.hexagon'] },
  { id: 'speech', label: messages['shape.speech'] },
  { id: 'thought', label: messages['shape.thought'] },
  { id: 'explosion', label: messages['shape.explosion'] },
  { id: 'arrow', label: messages['shape.arrow'] },
  { id: 'line', label: messages['shape.line'] },
  { id: 'dashed-line', label: messages['shape.dashedLine'] },
];

export type ShapePathCommand = [string, ...number[]];

function polygon(points: ReadonlyArray<readonly [number, number]>): ShapePathCommand[] {
  return [
    ['M', ...points[0]],
    ...points.slice(1).map((point) => ['L', ...point] as ShapePathCommand),
    ['Z'],
  ];
}

function starPoints(points: number, outer: number, inner: number): Array<readonly [number, number]> {
  return Array.from({ length: points * 2 }, (_, index) => {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (index * Math.PI) / points;
    return [50 + Math.cos(angle) * radius, 50 + Math.sin(angle) * radius] as const;
  });
}

/**
 * Tracés normalisés dans une boîte 100 × 100. Seules des commandes SVG
 * absolues et des nombres finis sont produits : le document reste validable.
 */
export function createShapePath(kind: ShapeKind): ShapePathCommand[] {
  switch (kind) {
    case 'diamond':
      return polygon([
        [50, 0],
        [100, 50],
        [50, 100],
        [0, 50],
      ]);
    case 'star':
      return polygon(starPoints(5, 50, 21));
    case 'explosion':
      return polygon(starPoints(12, 50, 34));
    case 'hexagon':
      return polygon([
        [25, 2],
        [75, 2],
        [98, 50],
        [75, 98],
        [25, 98],
        [2, 50],
      ]);
    case 'heart':
      return [
        ['M', 50, 92],
        ['C', 12, 66, 0, 46, 0, 30],
        ['C', 0, 12, 13, 2, 28, 2],
        ['C', 39, 2, 47, 9, 50, 17],
        ['C', 53, 9, 61, 2, 72, 2],
        ['C', 87, 2, 100, 12, 100, 30],
        ['C', 100, 46, 88, 66, 50, 92],
        ['Z'],
      ];
    case 'speech':
      return polygon([
        [3, 3],
        [97, 3],
        [97, 72],
        [34, 72],
        [14, 96],
        [18, 72],
        [3, 72],
      ]);
    case 'thought':
      return [
        ['M', 50, 5],
        ['C', 77, 5, 96, 23, 96, 46],
        ['C', 96, 69, 77, 87, 50, 87],
        ['C', 23, 87, 4, 69, 4, 46],
        ['C', 4, 23, 23, 5, 50, 5],
        ['Z'],
        ['M', 12, 91],
        ['C', 6, 91, 2, 95, 2, 100],
        ['C', 8, 100, 12, 97, 12, 91],
        ['Z'],
      ];
    case 'arrow':
      return polygon([
        [2, 38],
        [58, 38],
        [58, 10],
        [98, 50],
        [58, 90],
        [58, 62],
        [2, 62],
      ]);
    case 'line':
    case 'dashed-line':
      return [
        ['M', 6, 94],
        ['L', 94, 6],
      ];
    default:
      return [];
  }
}
