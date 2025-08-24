import * as THREE from 'three'
import { TetrominoType, Block, Position } from '@/types'

export class BlockRenderer {
  private blockMeshes: Map<string, THREE.Mesh> = new Map()
  private materials: Map<TetrominoType, THREE.Material> = new Map()
  private geometry: THREE.BoxGeometry

  constructor() {
    // Create rounded box geometry for more elegant appearance
    this.geometry = new THREE.BoxGeometry(0.92, 0.92, 0.92, 2, 2, 2)
    
    // Apply slight bevel to edges
    this.geometry.computeVertexNormals()
    
    this.createMaterials()
  }

  private createMaterials(): void {
    const materialConfigs: Record<TetrominoType, {
      color: number
      emissive: number
      roughness: number
      metalness: number
      transmission?: number
      thickness?: number
    }> = {
      [TetrominoType.I]: { color: 0x00e5ff, emissive: 0x003a4d, roughness: 0.05, metalness: 0.1, transmission: 0.95, thickness: 0.5 },
      [TetrominoType.O]: { color: 0xffd700, emissive: 0x4d3800, roughness: 0.05, metalness: 0.2, transmission: 0.9, thickness: 0.5 },
      [TetrominoType.T]: { color: 0xda00ff, emissive: 0x380040, roughness: 0.05, metalness: 0.1, transmission: 0.95, thickness: 0.5 },
      [TetrominoType.S]: { color: 0x00ff88, emissive: 0x004d26, roughness: 0.05, metalness: 0.1, transmission: 0.95, thickness: 0.5 },
      [TetrominoType.Z]: { color: 0xff3366, emissive: 0x4d0d1a, roughness: 0.05, metalness: 0.1, transmission: 0.95, thickness: 0.5 },
      [TetrominoType.J]: { color: 0x3366ff, emissive: 0x0d1a4d, roughness: 0.05, metalness: 0.1, transmission: 0.95, thickness: 0.5 },
      [TetrominoType.L]: { color: 0xff8800, emissive: 0x4d2600, roughness: 0.05, metalness: 0.2, transmission: 0.9, thickness: 0.5 }
    }

    Object.entries(materialConfigs).forEach(([type, config]) => {
      const material = new THREE.MeshPhysicalMaterial({
        color: config.color,
        emissive: config.emissive,
        roughness: config.roughness,
        metalness: config.metalness,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        reflectivity: 1.0,
        transparent: true,
        opacity: 0.85,
        transmission: config.transmission || 0.9,
        thickness: config.thickness || 0.5,
        envMapIntensity: 3.0,
        ior: 2.4, // Higher IOR for more diamond-like refraction
        dispersion: 0.1, // Add color dispersion like real gems
        iridescence: 0.3,
        iridescenceIOR: 1.3,
        iridescenceThicknessRange: [100, 800]
      })
      
      this.materials.set(type as TetrominoType, material)
    })
  }

  createBlockMesh(block: Block): THREE.Mesh {
    const material = this.materials.get(block.type)
    if (!material) {
      throw new Error(`No material found for block type: ${block.type}`)
    }

    // Create main mesh
    const mesh = new THREE.Mesh(this.geometry, material)
    
    // Invert Y coordinate for correct 3D rendering (game Y=0 is top, 3D Y=19 should be top)
    const render3DY = 19 - block.position.y
    mesh.position.set(block.position.x, render3DY, block.position.z || 0)
    mesh.castShadow = true
    mesh.receiveShadow = true
    
    // Add glowing outline effect
    const outlineGeometry = new THREE.BoxGeometry(1.02, 1.02, 1.02)
    const outlineMaterial = new THREE.MeshBasicMaterial({
      color: (material as THREE.MeshPhysicalMaterial).color,
      transparent: true,
      opacity: 0.1,
      side: THREE.BackSide
    })
    const outline = new THREE.Mesh(outlineGeometry, outlineMaterial)
    outline.position.copy(mesh.position)
    
    // Create group to contain both meshes
    const group = new THREE.Group()
    group.add(mesh)
    group.add(outline)
    group.position.copy(mesh.position)
    mesh.position.set(0, 0, 0) // Reset mesh position since it's now relative to group
    outline.position.set(0, 0, 0)
    
    // Add subtle animation data to group
    group.userData = {
      originalY: group.position.y,
      blockType: block.type,
      animationOffset: Math.random() * Math.PI * 2,
      mainMesh: mesh,
      outline: outline
    }

    return group as THREE.Mesh // Type assertion for compatibility
  }

  createGhostBlockMesh(position: Position, type: TetrominoType): THREE.Mesh {
    const material = this.materials.get(type)?.clone()
    if (!material) {
      throw new Error(`No material found for block type: ${type}`)
    }

    // Make ghost blocks semi-transparent
    if (material instanceof THREE.MeshPhysicalMaterial) {
      material.opacity = 0.3
      material.transparent = true
    }

    const mesh = new THREE.Mesh(this.geometry, material)
    // Invert Y coordinate for correct 3D rendering
    const render3DY = 19 - position.y
    mesh.position.set(position.x, render3DY, position.z || 0)
    
    return mesh
  }

  updateBlockAnimation(mesh: THREE.Mesh, deltaTime: number): void {
    // Remove all animations - keep blocks static with their material quality
    // Only maintain basic group structure without any movement or effects
    if (mesh.userData.animationOffset !== undefined) {
      const group = mesh as any // Type assertion for group
      if (group.userData.mainMesh && group.userData.outline) {
        const mainMesh = group.userData.mainMesh
        const outline = group.userData.outline
        
        // Keep blocks in their original position - no animations
        group.position.y = group.userData.originalY
        
        // Reset any rotations to default
        mainMesh.rotation.set(0, 0, 0)
        
        // Keep scale at 1.0 - no pulsing
        mainMesh.scale.setScalar(1.0)
        
        // Keep outline opacity static
        ;(outline.material as THREE.MeshBasicMaterial).opacity = 0.1
        
        // Keep emissive intensity static
        const material = mainMesh.material as THREE.MeshPhysicalMaterial
        if (material.emissive) {
          material.emissiveIntensity = 1.0
        }
      }
    }
  }

  createBoardOutline(width: number, height: number, depth: number): THREE.Group {
    const group = new THREE.Group()
    
    // Create enhanced wireframe material for board outline
    const outlineMaterial = new THREE.LineBasicMaterial({
      color: 0x88ccff,
      transparent: true,
      opacity: 0.8,
      linewidth: 2
    })

    // Create glowing material for special edges
    const glowMaterial = new THREE.LineBasicMaterial({
      color: 0x00ddff,
      transparent: true,
      opacity: 1.0,
      linewidth: 3
    })

    // Create board boundaries with enhanced visual
    const edges = [
      // Bottom edges (highlighted)
      { points: [[0, 0, 0], [width, 0, 0]], material: glowMaterial },
      { points: [[width, 0, 0], [width, 0, depth]], material: glowMaterial },
      { points: [[width, 0, depth], [0, 0, depth]], material: glowMaterial },
      { points: [[0, 0, depth], [0, 0, 0]], material: glowMaterial },
      
      // Top edges 
      { points: [[0, height, 0], [width, height, 0]], material: outlineMaterial },
      { points: [[width, height, 0], [width, height, depth]], material: outlineMaterial },
      { points: [[width, height, depth], [0, height, depth]], material: outlineMaterial },
      { points: [[0, height, depth], [0, height, 0]], material: outlineMaterial },
      
      // Vertical edges
      { points: [[0, 0, 0], [0, height, 0]], material: outlineMaterial },
      { points: [[width, 0, 0], [width, height, 0]], material: outlineMaterial },
      { points: [[width, 0, depth], [width, height, depth]], material: outlineMaterial },
      { points: [[0, 0, depth], [0, height, depth]], material: outlineMaterial }
    ]

    edges.forEach(edge => {
      const geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(edge.points[0][0], edge.points[0][1], edge.points[0][2]),
        new THREE.Vector3(edge.points[1][0], edge.points[1][1], edge.points[1][2])
      ])
      const line = new THREE.Line(geometry, edge.material)
      group.add(line)
    })

    // Add corner highlights
    const cornerMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ffaa,
      transparent: true,
      opacity: 0.6
    })
    
    const cornerGeometry = new THREE.SphereGeometry(0.1, 8, 6)
    const corners = [
      [0, 0, 0], [width, 0, 0], [width, 0, depth], [0, 0, depth],
      [0, height, 0], [width, height, 0], [width, height, depth], [0, height, depth]
    ]
    
    corners.forEach(corner => {
      const cornerMesh = new THREE.Mesh(cornerGeometry, cornerMaterial)
      cornerMesh.position.set(corner[0], corner[1], corner[2])
      group.add(cornerMesh)
    })

    return group
  }

  createGridLines(width: number, height: number, depth: number): THREE.Group {
    const group = new THREE.Group()
    
    const gridMaterial = new THREE.LineBasicMaterial({
      color: 0x4a5568,
      transparent: true,
      opacity: 0.4
    })

    const accentGridMaterial = new THREE.LineBasicMaterial({
      color: 0x6b7db8,
      transparent: true,
      opacity: 0.6
    })

    // Horizontal grid lines (XZ plane) with accent every 5 levels
    for (let y = 1; y < height; y++) {
      const material = y % 5 === 0 ? accentGridMaterial : gridMaterial
      
      for (let x = 0; x <= width; x++) {
        const geometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(x, y, 0),
          new THREE.Vector3(x, y, depth)
        ])
        const line = new THREE.Line(geometry, material)
        group.add(line)
      }
      
      for (let z = 0; z <= depth; z++) {
        const geometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, y, z),
          new THREE.Vector3(width, y, z)
        ])
        const line = new THREE.Line(geometry, material)
        group.add(line)
      }
    }

    // Add floor grid for better depth perception
    const floorMaterial = new THREE.LineBasicMaterial({
      color: 0x88aacc,
      transparent: true,
      opacity: 0.5
    })

    for (let x = 0; x <= width; x++) {
      const geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x, 0, 0),
        new THREE.Vector3(x, 0, depth)
      ])
      const line = new THREE.Line(geometry, floorMaterial)
      group.add(line)
    }

    for (let z = 0; z <= depth; z++) {
      const geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, z),
        new THREE.Vector3(width, 0, z)
      ])
      const line = new THREE.Line(geometry, floorMaterial)
      group.add(line)
    }

    return group
  }

  getMeshId(position: Position): string {
    return `${position.x}_${position.y}_${position.z || 0}`
  }

  storeMesh(id: string, mesh: THREE.Mesh): void {
    this.blockMeshes.set(id, mesh)
  }

  removeMesh(id: string): THREE.Mesh | null {
    const mesh = this.blockMeshes.get(id)
    if (mesh) {
      this.blockMeshes.delete(id)
      return mesh
    }
    return null
  }

  createDirectionArrows(centerPosition: Position): THREE.Group {
    const arrowGroup = new THREE.Group()
    
    // Arrow materials with glowing effect
    const arrowMaterials = {
      w: new THREE.MeshBasicMaterial({ 
        color: 0x00ff88, // Green for Forward
        transparent: true,
        opacity: 0.8
      }),
      s: new THREE.MeshBasicMaterial({ 
        color: 0xff3366, // Red for Backward
        transparent: true,
        opacity: 0.8
      }),
      a: new THREE.MeshBasicMaterial({ 
        color: 0x3366ff, // Blue for Left
        transparent: true,
        opacity: 0.8
      }),
      d: new THREE.MeshBasicMaterial({ 
        color: 0xffd700, // Gold for Right
        transparent: true,
        opacity: 0.8
      })
    }

    // Create arrow geometry (optimized size for visibility)
    const arrowGeometry = new THREE.ConeGeometry(0.4, 1.5, 6) // Slightly larger and smoother
    
    // Create text geometry for direction labels (WASD on desktop, arrows on mobile)
    const createTextSprite = (text: string, color: number): THREE.Sprite => {
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')!
      canvas.width = 80  // Larger canvas for better readability
      canvas.height = 80
      
      // Add background circle for better visibility
      context.fillStyle = 'rgba(0, 0, 0, 0.7)'
      context.beginPath()
      context.arc(40, 40, 35, 0, Math.PI * 2)
      context.fill()
      
      // Add border
      context.strokeStyle = `#${color.toString(16).padStart(6, '0')}`
      context.lineWidth = 3
      context.stroke()
      
      // Draw text
      context.fillStyle = `#${color.toString(16).padStart(6, '0')}`
      context.font = 'Bold 36px Arial'
      context.textAlign = 'center'
      context.shadowColor = 'rgba(0, 0, 0, 0.8)'
      context.shadowBlur = 4
      context.fillText(text, 40, 52)
      
      const texture = new THREE.CanvasTexture(canvas)
      const spriteMaterial = new THREE.SpriteMaterial({ 
        map: texture,
        transparent: true,
        opacity: 0.95,
        depthTest: false // Ensure sprites are always visible
      })
      return new THREE.Sprite(spriteMaterial)
    }

    // Detect if mobile to show appropriate labels
    const isMobile = window.innerWidth <= 768 || window.innerHeight <= 600
    
    // Arrow configurations: [direction, position offset, rotation, key, mobile symbol]
    const arrowConfigs = [
      { key: 'w', symbol: '↑', offset: [0, 0, -3.0], rotation: [0, 0, 0], color: 0x00ff88 },      // Forward (Z-)
      { key: 's', symbol: '↓', offset: [0, 0, 3.0], rotation: [0, Math.PI, 0], color: 0xff3366 }, // Backward (Z+)
      { key: 'a', symbol: '←', offset: [-3.0, 0, 0], rotation: [0, -Math.PI/2, 0], color: 0x3366ff }, // Left (X-)
      { key: 'd', symbol: '→', offset: [3.0, 0, 0], rotation: [0, Math.PI/2, 0], color: 0xffd700 }    // Right (X+)
    ]

    arrowConfigs.forEach(config => {
      // Create arrow mesh
      const arrowMesh = new THREE.Mesh(arrowGeometry, arrowMaterials[config.key as keyof typeof arrowMaterials])
      arrowMesh.position.set(
        centerPosition.x + config.offset[0],
        19 - centerPosition.y + 1, // Position above the piece
        (centerPosition.z || 0) + config.offset[2]
      )
      arrowMesh.rotation.set(config.rotation[0], config.rotation[1], config.rotation[2])
      
      // Add animation data
      arrowMesh.userData = {
        originalY: arrowMesh.position.y,
        animationOffset: Math.random() * Math.PI * 2,
        direction: config.key
      }
      
      // Create text label - use arrow symbols on mobile, WASD on desktop
      const labelText = isMobile ? config.symbol : config.key.toUpperCase()
      const textSprite = createTextSprite(labelText, config.color)
      textSprite.position.copy(arrowMesh.position)
      textSprite.position.y += 2.0 // Position above arrow, slightly higher
      textSprite.scale.setScalar(1.0) // Normal size for better visibility
      
      // Add both to group
      arrowGroup.add(arrowMesh)
      arrowGroup.add(textSprite)
    })

    // Add subtle glow effect around the center
    const glowGeometry = new THREE.RingGeometry(3, 4, 16)
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0x88aaff,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide
    })
    const glowRing = new THREE.Mesh(glowGeometry, glowMaterial)
    glowRing.position.set(
      centerPosition.x,
      19 - centerPosition.y + 0.1,
      centerPosition.z || 0
    )
    glowRing.rotation.x = -Math.PI / 2 // Lay flat
    arrowGroup.add(glowRing)

    return arrowGroup
  }

  updateArrowAnimation(arrowGroup: THREE.Group, deltaTime: number): void {
    const time = Date.now() * 0.001
    
    arrowGroup.children.forEach(child => {
      if (child instanceof THREE.Mesh && child.userData.direction) {
        // Floating animation for arrows
        const offset = child.userData.animationOffset || 0
        child.position.y = child.userData.originalY + Math.sin(time * 2 + offset) * 0.2
        
        // Pulsing scale for emphasis
        const scale = 1 + Math.sin(time * 3 + offset) * 0.1
        child.scale.setScalar(scale)
        
        // Gentle rotation for visual appeal
        child.rotation.y += 0.01
      } else if (child instanceof THREE.Sprite) {
        // Text labels also float slightly
        const parentMesh = arrowGroup.children.find(c => 
          c instanceof THREE.Mesh && 
          Math.abs(c.position.x - child.position.x) < 0.1 && 
          Math.abs(c.position.z - child.position.z) < 0.1
        ) as THREE.Mesh
        
        if (parentMesh && parentMesh.userData.animationOffset !== undefined) {
          const offset = parentMesh.userData.animationOffset
          child.position.y = parentMesh.position.y + 1.5 + Math.sin(time * 2 + offset) * 0.1
        }
      } else if (child instanceof THREE.Mesh && child.geometry instanceof THREE.RingGeometry) {
        // Animate the glow ring
        child.rotation.z += 0.005
        const opacity = 0.1 + Math.sin(time * 1.5) * 0.05
        ;(child.material as THREE.MeshBasicMaterial).opacity = opacity
      }
    })
  }

  dispose(): void {
    // Dispose geometry
    this.geometry.dispose()
    
    // Dispose materials
    this.materials.forEach(material => {
      material.dispose()
    })
    this.materials.clear()
    
    // Clear mesh references
    this.blockMeshes.clear()
  }
}