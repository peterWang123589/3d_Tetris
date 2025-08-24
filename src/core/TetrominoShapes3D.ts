import { TetrominoType, TetrominoShape, Position } from '@/types'

// 3D Tetromino shapes - only XY rotations are defined, XZ and YZ are calculated mathematically
export const TETROMINO_SHAPES: Record<TetrominoType, TetrominoShape> = {
  [TetrominoType.I]: {
    type: TetrominoType.I,
    color: '#00e5ff',
    blocks: [
      { x: -1, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 }
    ],
    rotations: {
      xy: [
        // Horizontal
        [
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 2, y: 0, z: 0 }
        ],
        // Vertical
        [
          { x: 0, y: -1, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: 0, y: 2, z: 0 }
        ]
      ],
      xz: [], // Will be calculated mathematically
      yz: []  // Will be calculated mathematically
    }
  },

  [TetrominoType.O]: {
    type: TetrominoType.O,
    color: '#ffd700',
    blocks: [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 1, y: 1, z: 0 }
    ],
    rotations: {
      xy: [
        // O shape doesn't change with rotation
        [
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: 1, y: 1, z: 0 }
        ]
      ],
      xz: [],
      yz: []
    }
  },

  [TetrominoType.T]: {
    type: TetrominoType.T,
    color: '#da00ff',
    blocks: [
      { x: 0, y: -1, z: 0 },
      { x: -1, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 }
    ],
    rotations: {
      xy: [
        // T pointing up
        [
          { x: 0, y: -1, z: 0 },
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 }
        ],
        // T pointing right
        [
          { x: 0, y: -1, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 }
        ],
        // T pointing down
        [
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 }
        ],
        // T pointing left
        [
          { x: -1, y: 0, z: 0 },
          { x: 0, y: -1, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 }
        ]
      ],
      xz: [],
      yz: []
    }
  },

  [TetrominoType.S]: {
    type: TetrominoType.S,
    color: '#00ff88',
    blocks: [
      { x: 0, y: -1, z: 0 },
      { x: 1, y: -1, z: 0 },
      { x: -1, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 }
    ],
    rotations: {
      xy: [
        // S horizontal
        [
          { x: 0, y: -1, z: 0 },
          { x: 1, y: -1, z: 0 },
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 }
        ],
        // S vertical
        [
          { x: -1, y: -1, z: 0 },
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 }
        ]
      ],
      xz: [],
      yz: []
    }
  },

  [TetrominoType.Z]: {
    type: TetrominoType.Z,
    color: '#ff3366',
    blocks: [
      { x: -1, y: -1, z: 0 },
      { x: 0, y: -1, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 }
    ],
    rotations: {
      xy: [
        // Z horizontal
        [
          { x: -1, y: -1, z: 0 },
          { x: 0, y: -1, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 }
        ],
        // Z vertical
        [
          { x: 0, y: -1, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: -1, y: 0, z: 0 },
          { x: -1, y: 1, z: 0 }
        ]
      ],
      xz: [],
      yz: []
    }
  },

  [TetrominoType.J]: {
    type: TetrominoType.J,
    color: '#3366ff',
    blocks: [
      { x: -1, y: -1, z: 0 },
      { x: -1, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 }
    ],
    rotations: {
      xy: [
        // J shape 1
        [
          { x: -1, y: -1, z: 0 },
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 }
        ],
        // J shape 2
        [
          { x: 0, y: -1, z: 0 },
          { x: 1, y: -1, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 }
        ],
        // J shape 3
        [
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 1, y: 1, z: 0 }
        ],
        // J shape 4
        [
          { x: 0, y: -1, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: -1, y: 1, z: 0 },
          { x: 0, y: 1, z: 0 }
        ]
      ],
      xz: [],
      yz: []
    }
  },

  [TetrominoType.L]: {
    type: TetrominoType.L,
    color: '#ff8800',
    blocks: [
      { x: 1, y: -1, z: 0 },
      { x: -1, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 }
    ],
    rotations: {
      xy: [
        // L shape 1
        [
          { x: 1, y: -1, z: 0 },
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 }
        ],
        // L shape 2
        [
          { x: 0, y: -1, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: 1, y: 1, z: 0 }
        ],
        // L shape 3
        [
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: -1, y: 1, z: 0 }
        ],
        // L shape 4
        [
          { x: -1, y: -1, z: 0 },
          { x: 0, y: -1, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 }
        ]
      ],
      xz: [],
      yz: []
    }
  }
}