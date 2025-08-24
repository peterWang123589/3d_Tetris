import * as THREE from 'three'

interface ParticleSystemOptions {
  maxParticles?: number
}

export class ParticleSystem {
  private scene: THREE.Scene
  private particles: THREE.Points[] = []
  private maxParticles: number

  constructor(scene: THREE.Scene, options: ParticleSystemOptions = {}) {
    this.scene = scene
    this.maxParticles = options.maxParticles || 100
  }

  createLineClearEffect(y: number, width: number, depth: number): void {
    const particleCount = Math.min(this.maxParticles, 100)
    const positions = new Float32Array(particleCount * 3)
    const colors = new Float32Array(particleCount * 3)
    const sizes = new Float32Array(particleCount)

    // Create particles along the cleared line
    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3
      
      // Position particles randomly across the line
      positions[i3] = (Math.random() - 0.5) * width
      positions[i3 + 1] = 19 - y + (Math.random() - 0.5) * 2 // Convert to 3D coordinates
      positions[i3 + 2] = (Math.random() - 0.5) * depth

      // Random bright colors
      const color = new THREE.Color()
      color.setHSL(Math.random(), 1.0, 0.7)
      colors[i3] = color.r
      colors[i3 + 1] = color.g
      colors[i3 + 2] = color.b

      // Random sizes
      sizes[i] = Math.random() * 0.5 + 0.2
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))

    const material = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0.0 }
      },
      vertexShader: `
        attribute float size;
        varying vec3 vColor;
        uniform float time;
        
        void main() {
          vColor = color;
          vec3 pos = position;
          
          // Animate particles outward and upward
          pos.x += sin(time * 3.0 + position.x * 10.0) * time * 2.0;
          pos.y += time * 3.0;
          pos.z += cos(time * 3.0 + position.z * 10.0) * time * 2.0;
          
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = size * (300.0 / -mvPosition.z) * (1.0 + sin(time * 5.0) * 0.5);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        uniform float time;
        
        void main() {
          float dist = distance(gl_PointCoord, vec2(0.5));
          if (dist > 0.5) discard;
          
          float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
          alpha *= max(0.0, 1.0 - time * 0.8); // Fade out over time
          
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
      transparent: true,
      vertexColors: true,
      blending: THREE.AdditiveBlending
    })

    const particles = new THREE.Points(geometry, material)
    this.scene.add(particles)
    this.particles.push(particles)

    // Animate and remove particles
    this.animateParticles(particles)
  }

  createBlockPlaceEffect(position: THREE.Vector3, color: number): void {
    const particleCount = 20
    const positions = new Float32Array(particleCount * 3)
    const colors = new Float32Array(particleCount * 3)
    const sizes = new Float32Array(particleCount)

    const baseColor = new THREE.Color(color)

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3
      
      // Position particles around the block
      positions[i3] = position.x + (Math.random() - 0.5) * 2
      positions[i3 + 1] = position.y + (Math.random() - 0.5) * 2
      positions[i3 + 2] = position.z + (Math.random() - 0.5) * 2

      // Use block color with slight variations
      const particleColor = baseColor.clone()
      particleColor.offsetHSL((Math.random() - 0.5) * 0.2, 0, 0)
      colors[i3] = particleColor.r
      colors[i3 + 1] = particleColor.g
      colors[i3 + 2] = particleColor.b

      sizes[i] = Math.random() * 0.3 + 0.1
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))

    const material = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0.0 }
      },
      vertexShader: `
        attribute float size;
        varying vec3 vColor;
        uniform float time;
        
        void main() {
          vColor = color;
          vec3 pos = position;
          
          // Gentle outward movement
          pos += normalize(position - vec3(${position.x}, ${position.y}, ${position.z})) * time * 0.5;
          pos.y += time * 0.3; // Slight upward movement
          
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = size * (200.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        uniform float time;
        
        void main() {
          float dist = distance(gl_PointCoord, vec2(0.5));
          if (dist > 0.5) discard;
          
          float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
          alpha *= max(0.0, 1.0 - time * 2.0);
          
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
      transparent: true,
      vertexColors: true,
      blending: THREE.AdditiveBlending
    })

    const particles = new THREE.Points(geometry, material)
    this.scene.add(particles)
    this.particles.push(particles)

    this.animateParticles(particles, 0.5) // Shorter duration for placement effect
  }

  private animateParticles(particles: THREE.Points, duration: number = 1.2): void {
    const startTime = Date.now()
    const material = particles.material as THREE.ShaderMaterial

    const animate = () => {
      const elapsed = (Date.now() - startTime) / 1000
      const progress = Math.min(elapsed / duration, 1)

      material.uniforms.time.value = progress

      if (progress < 1) {
        requestAnimationFrame(animate)
      } else {
        // Remove particles when animation is complete
        this.scene.remove(particles)
        const index = this.particles.indexOf(particles)
        if (index > -1) {
          this.particles.splice(index, 1)
        }
        particles.geometry.dispose()
        material.dispose()
      }
    }

    requestAnimationFrame(animate)
  }

  dispose(): void {
    this.particles.forEach(particles => {
      this.scene.remove(particles)
      particles.geometry.dispose()
      ;(particles.material as THREE.Material).dispose()
    })
    this.particles = []
  }
}