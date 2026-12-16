import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js'

// Broad softboxes reflected in the aluminium, without a separate HDR download.
function studio() {
  const panel = document.createElement('canvas')
  panel.width = 512
  panel.height = 256
  const paint = panel.getContext('2d')
  const gradient = paint.createLinearGradient(0, 0, 0, 256)
  gradient.addColorStop(0, '#f3f5ff')
  gradient.addColorStop(.4, '#616573')
  gradient.addColorStop(.56, '#121216')
  gradient.addColorStop(.88, '#b8afaa')
  gradient.addColorStop(1, '#37373a')
  paint.fillStyle = gradient
  paint.fillRect(0, 0, 512, 256)
  paint.fillStyle = '#ffffff'
  paint.fillRect(18, 30, 65, 144)
  paint.fillRect(163, 40, 12, 175)
  paint.fillRect(305, 10, 106, 94)
  paint.fillRect(456, 95, 29, 125)
  const texture = new THREE.CanvasTexture(panel)
  texture.mapping = THREE.EquirectangularReflectionMapping
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function arch(inner, outer, depth, arc) {
  const curve = new THREE.Shape()
  curve.absarc(0, 0, outer, arc, Math.PI - arc, false)
  curve.absarc(0, 0, inner, Math.PI - arc, arc, true)
  curve.closePath()
  const band = new THREE.ExtrudeGeometry(curve, {
    depth, curveSegments: 48, bevelSize: .018, bevelThickness: .022, bevelSegments: 4
  })
  return band.translate(0, .35, -depth / 2)
}

function surface(points) {
  const profile = points.map(([radius, height]) => new THREE.Vector2(radius, height))
  return new THREE.LatheGeometry(profile, 96)
}

function perforations() {
  const points = []
  for (let ring = 1; ring <= 13; ring++) {
    const count = 6 * ring
    for (let i = 0; i < count; i++) {
      const t = (i / count + ring * .018) * Math.PI * 2
      const r = ring * .045
      points.push([Math.cos(t) * r, .345, Math.sin(t) * r])
    }
  }
  const holes = new THREE.InstancedMesh(
    new THREE.CircleGeometry(.014, 8).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({color: 0x141418}), points.length
  )
  const matrix = new THREE.Matrix4()
  points.forEach(([x, y, z], i) => holes.setMatrixAt(i, matrix.makeTranslation(x, y, z)))
  return holes
}

export function headphones(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true})
  const resolution = Math.min(1100, Math.round(canvas.clientWidth * devicePixelRatio))
  renderer.setSize(resolution, resolution, false)
  const scene = new THREE.Scene()
  scene.environment = studio()
  const camera = new THREE.PerspectiveCamera(29, 1, .1, 25)
  camera.position.set(0, .12, 8.6)
  camera.lookAt(0, 0, 0)
  const key = new THREE.DirectionalLight(0xfff6ef, 2.4)
  key.position.set(3, 5, 4)
  const rim = new THREE.DirectionalLight(0xe4eeff, 3.2)
  rim.position.set(-4, 3, -3)
  scene.add(key, rim)
  const metal = new THREE.MeshStandardMaterial({metalness: .8, roughness: .26})
  const trim = new THREE.MeshStandardMaterial({color: 0xcbced1, metalness: .93, roughness: .16})
  const pad = new THREE.MeshStandardMaterial({color: 0x242326, roughness: .86})
  const black = new THREE.MeshStandardMaterial({color: 0x09090b, roughness: .75})
  const frame = new THREE.Group()
  scene.add(frame)
  frame.rotation.set(.15, 0, -.34)
  const head = new THREE.Group()
  frame.add(head)
  function add(parent, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  add(head, arch(1.39, 1.46, .52, -.1), metal)
  add(head, arch(1.26, 1.38, .51, .13), pad)
  add(head, arch(1.375, 1.39, .535, .11), black)

  const casing = surface([
    [0,-.17],[.68,-.17],[.745,-.165],[.78,-.13],[.792,-.08],
    [.79,.13],[.78,.175],[.745,.23],[.69,.29],[.64,.34],[0,.34]
  ])
  const cushion = surface([
    [.42,-.15],[.415,-.35],[.43,-.44],[.47,-.5],[.55,-.535],
    [.64,-.535],[.715,-.51],[.764,-.445],[.78,-.36],[.777,-.24],
    [.75,-.175],[.68,-.15],[.42,-.15]
  ])
  for (const side of [-1, 1]) {
    const joint = new THREE.Group()
    joint.position.set(side * 1.425, .18, 0)
    joint.rotation.z = -side * .14
    head.add(joint)
    add(joint, new THREE.BoxGeometry(.091, .29, .45), metal, 0, -.093)
    add(joint, new THREE.CylinderGeometry(.104, .104, .38, 36), trim, 0, -.34)
    add(joint, new THREE.CylinderGeometry(.15, .15, .11, 48), metal, 0, -.49)
    const cup = new THREE.Group()
    cup.position.set(side * 1.08, -.89, 0)
    cup.rotation.z = -side * (Math.PI / 2 - .18)
    cup.scale.x = 1.16
    head.add(cup)
    add(cup, casing, metal)
    add(cup, cushion, pad)
    add(cup, new THREE.CylinderGeometry(.5, .5, .08, 64), black, 0, -.18)
    for (const [radius, thickness, height, material] of [
      [.77, .026, -.153, black], [.786, .009, .09, trim],
      [.632, .018, .337, trim], [.605, .006, .341, black]
    ]) {
      add(cup, new THREE.TorusGeometry(radius, thickness, 10, 96), material, 0, height).rotation.x = Math.PI / 2
    }
    cup.add(perforations())
  }
  function render(degrees, color) {
    metal.color.set(color)
    head.rotation.y = degrees * Math.PI / 180 - .79
    renderer.render(scene, camera)
  }
  return {render}
}
