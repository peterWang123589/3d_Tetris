import { TetrominoType, TetrominoShape, Position } from '@/types'

export const TETROMINO_SHAPES: Record<TetrominoType, TetrominoShape> = {
  [TetrominoType.I]: {
    type: TetrominoType.I,
    color: '#00f5ff',
    blocks: [
      { x: -1, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 }
    ],
    rotations: {
      xy: [
        // XY plane rotations (traditional 2D rotations)
        [
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 2, y: 0, z: 0 }
        ],
        [
          { x: 0, y: -1, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: 0, y: 2, z: 0 }
        ]
      ],
      xz: [
        // XZ plane rotations 
        [
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 2, y: 0, z: 0 }
        ],
        [
          { x: 0, y: 0, z: -1 },
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: 1 },
          { x: 0, y: 0, z: 2 }
        ]
      ],
      yz: [
        // YZ plane rotations
        [
          { x: 0, y: -1, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: 0, y: 2, z: 0 }
        ],
        [
          { x: 0, y: 0, z: -1 },
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: 1 },
          { x: 0, y: 0, z: 2 }
        ]
      ]
    }
  },
  
  [TetrominoType.O]: {
    type: TetrominoType.O,
    color: '#ffff00',
    blocks: [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 1, y: 1, z: 0 }
    ],
    rotations: {
      xy: [
        // O shape is symmetric in XY plane
        [
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: 1, y: 1, z: 0 }
        ]
      ],
      xz: [
        // O shape rotated to XZ plane
        [
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 0, z: 1 },
          { x: 1, y: 0, z: 1 }
        ]
      ],
      yz: [
        // O shape rotated to YZ plane
        [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: 0, y: 0, z: 1 },
          { x: 0, y: 1, z: 1 }
        ]
      ]
    }
  },

  [TetrominoType.T]: {
    type: TetrominoType.T,
    color: '#a000ff',
    blocks: [
      { x: 0, y: -1, z: 0 },
      { x: -1, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 }
    ],
    rotations: {
      xy: [
        // XY plane rotations (traditional T rotations)
        [
          { x: 0, y: -1, z: 0 },
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 }
        ],
        [
          { x: 0, y: -1, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 }
        ],
        [
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 }
        ],
        [
          { x: -1, y: 0, z: 0 },
          { x: 0, y: -1, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 }
        ]
      ],
      xz: [
        // XZ plane rotations
        [
          { x: 0, y: 0, z: -1 },
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 }
        ],
        [
          { x: 0, y: 0, z: -1 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 0, z: 1 }
        ],
        [
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 0, z: 1 }
        ],
        [
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: -1 },
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: 1 }
        ]
      ],
      yz: [
        // YZ plane rotations
        [
          { x: 0, y: 0, z: -1 },
          { x: 0, y: -1, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 }
        ],
        [
          { x: 0, y: 0, z: -1 },
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: 0, y: 0, z: 1 }
        ],
        [
          { x: 0, y: -1, z: 0 },
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: 0, y: 0, z: 1 }
        ],
        [
          { x: 0, y: -1, z: 0 },
          { x: 0, y: 0, z: -1 },
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: 1 }
        ]
      ]
    }
  },

  [TetrominoType.S]: {
    type: TetrominoType.S,
    color: '#00ff00',
    blocks: [
      { x: 0, y: -1 },
      { x: 1, y: -1 },
      { x: -1, y: 0 },
      { x: 0, y: 0 }
    ],
    rotations: [
      [
        { x: 0, y: -1 },
        { x: 1, y: -1 },
        { x: -1, y: 0 },
        { x: 0, y: 0 }
      ],
      [
        { x: -1, y: -1 },
        { x: -1, y: 0 },
        { x: 0, y: 0 },
        { x: 0, y: 1 }
      ]
    ]
  },

  [TetrominoType.Z]: {
    type: TetrominoType.Z,
    color: '#ff0000',
    blocks: [
      { x: -1, y: -1 },
      { x: 0, y: -1 },
      { x: 0, y: 0 },
      { x: 1, y: 0 }
    ],
    rotations: [
      [
        { x: -1, y: -1 },
        { x: 0, y: -1 },
        { x: 0, y: 0 },
        { x: 1, y: 0 }
      ],
      [
        { x: 0, y: -1 },
        { x: 0, y: 0 },
        { x: -1, y: 0 },
        { x: -1, y: 1 }
      ]
    ]
  },

  [TetrominoType.J]: {
    type: TetrominoType.J,
    color: '#0000ff',
    blocks: [
      { x: -1, y: -1 },
      { x: -1, y: 0 },
      { x: 0, y: 0 },
      { x: 1, y: 0 }
    ],
    rotations: [
      [
        { x: -1, y: -1 },
        { x: -1, y: 0 },
        { x: 0, y: 0 },
        { x: 1, y: 0 }
      ],
      [
        { x: 0, y: -1 },
        { x: 1, y: -1 },
        { x: 0, y: 0 },
        { x: 0, y: 1 }
      ],
      [
        { x: -1, y: 0 },
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 }
      ],
      [
        { x: 0, y: -1 },
        { x: 0, y: 0 },
        { x: -1, y: 1 },
        { x: 0, y: 1 }
      ]
    ]
  },

  [TetrominoType.L]: {
    type: TetrominoType.L,
    color: '#ff7f00',
    blocks: [
      { x: 1, y: -1 },
      { x: -1, y: 0 },
      { x: 0, y: 0 },
      { x: 1, y: 0 }
    ],
    rotations: [
      [
        { x: 1, y: -1 },
        { x: -1, y: 0 },
        { x: 0, y: 0 },
        { x: 1, y: 0 }
      ],
      [
        { x: 0, y: -1 },
        { x: 0, y: 0 },
        { x: 0, y: 1 },
        { x: 1, y: 1 }
      ],
      [
        { x: -1, y: 0 },
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: -1, y: 1 }
      ],
      [
        { x: -1, y: -1 },
        { x: 0, y: -1 },
        { x: 0, y: 0 },
        { x: 0, y: 1 }
      ]
    ]
  }
}