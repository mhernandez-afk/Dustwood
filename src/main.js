 import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let selectedBlock = null;
let selectedBlocks = [];
function addSelectionOutline(block) {
  const edges = new THREE.EdgesGeometry(
    new THREE.BoxGeometry(1, 1, 1)
  );

  const outlineMaterial = new THREE.LineBasicMaterial({
    color: 0xff2222
  });

  const outline = new THREE.LineSegments(
    edges,
    outlineMaterial
  );

  
  block.add(outline);

  block.userData.selectionOutline = outline;
}
const moveGizmo = new THREE.Group();
moveGizmo.visible = false;
const gizmoMaterials = {
  x: new THREE.MeshBasicMaterial({ color: 0xff3333 }),
  y: new THREE.MeshBasicMaterial({ color: 0x33ff33 }),
  z: new THREE.MeshBasicMaterial({ color: 0x3388ff })
};

function createGizmoArrow(direction, material) {
  const arrow = new THREE.ArrowHelper(
    direction,
    new THREE.Vector3(0, 0, 0),
    3,
    material.color.getHex()
  );

  moveGizmo.add(arrow);
  return arrow;
}

const gizmoX = createGizmoArrow(
  new THREE.Vector3(1, 0, 0),
  gizmoMaterials.x
);

const gizmoY = createGizmoArrow(
  new THREE.Vector3(0, 1, 0),
  gizmoMaterials.y
);

const gizmoZ = createGizmoArrow(
  new THREE.Vector3(0, 0, 1),
  gizmoMaterials.z
);

let activeTool = "select";
let moveMode = "free";
window.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "g") {
    moveMode = "free";
    console.log("Move mode: Free");
  }

  if (event.key.toLowerCase() === "w") {
    moveMode = "gizmo";
    console.log("Move mode: Gizmo");
  }
});
// Create the 3D scene
const scene = new THREE.Scene();
scene.add(moveGizmo);
scene.background = new THREE.Color(0x87ceeb);

// Create the camera
const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

camera.position.set(15, 15, 15);
camera.lookAt(0, 0, 0);


// Create the renderer
const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: "low-power"
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(1);
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0, 0);
// Lighting
const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.set(5, 10, 5);
scene.add(sunlight);

scene.add(new THREE.AmbientLight(0xffffff, 0.5));
// Building grid
const grid = new THREE.GridHelper(30, 30, 0x555555, 0x777777);
grid.position.y = 0.02;
scene.add(grid);
// Create the ground
const groundGeometry = new THREE.PlaneGeometry(30, 30);
const groundMaterial = new THREE.MeshStandardMaterial({
  color: 0x9b7545
});

const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.rotation.x = -Math.PI / 2;
ground.position.y = 0;
scene.add(ground);

// Animation loop
// =================================
// DUSTWOOD BLOCK BUILDING SYSTEM
// =================================

let blockCount = 0;

// Create the Add Block button
const addBlockButton = document.createElement("button");

addBlockButton.textContent = "＋ Add Block";

addBlockButton.style.position = "fixed";
addBlockButton.style.top = "75px";
addBlockButton.style.left = "20px";
addBlockButton.style.padding = "12px 22px";
addBlockButton.style.fontSize = "16px";
addBlockButton.style.fontWeight = "bold";
addBlockButton.style.background = "#8b5e34";
addBlockButton.style.color = "white";
addBlockButton.style.border = "2px solid #51351f";
addBlockButton.style.borderRadius = "6px";
addBlockButton.style.cursor = "pointer";
addBlockButton.style.zIndex = "10";

document.body.appendChild(addBlockButton);

// Snap a position to the nearest grid point
function snapToGrid(value, size = 1) {
  return Math.round(value - size / 2) + size / 2;
}

// Create a block when the button is clicked
addBlockButton.addEventListener("click", () => {
if (blockCount >= 25) return;


  const geometry = new THREE.BoxGeometry(1, 1, 1);

  const material = new THREE.MeshStandardMaterial({
    color: 0xb58b55
  });

  const block = new THREE.Mesh(geometry, material);
  block.userData.size = {
  width: 1,
  height: 1,
  depth: 1
};
block.userData.isBuildBlock = true;
  // Arrange blocks in rows
  const x = (blockCount % 5) - 2;
  const z = Math.floor(blockCount / 5) - 2;

  block.position.set(
    snapToGrid(x),
    0.5,
    snapToGrid(z)
  );

  scene.add(block);

  blockCount++;

  console.log("Blocks created:", blockCount);
  // =================================
// DUSTWOOD SELECTION + MOVE TOOL
// =================================

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();


let isDragging = false;

const groundPlane = new THREE.Plane(
  new THREE.Vector3(0, 1, 0),
  0
);

const intersection = new THREE.Vector3();
const dragOffset = new THREE.Vector3();

// Update mouse coordinates
function updateMouse(event) {
  const rect = renderer.domElement.getBoundingClientRect();

  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);
}

// Select and start dragging a block
renderer.domElement.addEventListener("pointerdown", (event) => {
  updateMouse(event);

  const blocks = scene.children.filter(
    object => object.userData.isBuildBlock
  );

  const hits = raycaster.intersectObjects(blocks);

  if (hits.length > 0) {
    if (selectedBlock) {
      selectedBlock.material.emissive.setHex(0x000000);
    }

    selectedBlock = hits[0].object;

if (!selectedBlock.userData.selectionOutline) {
  addSelectionOutline(selectedBlock);
}

selectedBlock.material.emissive.setHex(0xffff00);

    console.log("Selected block!");

    // Only allow dragging in Move Mode
    if (activeTool === "move") {
      raycaster.ray.intersectPlane(groundPlane, intersection);

      dragOffset.subVectors(
        selectedBlock.position,
        intersection
      );

      isDragging = true;
      controls.enabled = false;
    }

  } else {
    if (selectedBlock) {
      selectedBlock.material.emissive.setHex(0x000000);
    }

    selectedBlock = null;
  }
});

// Move the selected block
renderer.domElement.addEventListener("pointermove", (event) => {
  if (!isDragging || !selectedBlock) return;

  updateMouse(event);

  if (raycaster.ray.intersectPlane(groundPlane, intersection)) {
    selectedBlock.position.x = snapToGrid(
  intersection.x + dragOffset.x,
  selectedBlock.userData.size.width
);

selectedBlock.position.z = snapToGrid(
  intersection.z + dragOffset.z,
  selectedBlock.userData.size.depth
);
  }
});

// Stop dragging
window.addEventListener("pointerup", () => {
  isDragging = false;
  controls.enabled = true;
});

window.addEventListener("pointercancel", () => {
  isDragging = false;
  controls.enabled = true;
});
});
// =================================
 // DUSTWOOD STRETCH TOOL
 // =================================

// =================================
// DUSTWOOD STRETCH PROPERTIES
// =================================

const stretchPanel = document.createElement("div");

stretchPanel.style.position = "fixed";
stretchPanel.style.top = "70px";
stretchPanel.style.left = "15px";
stretchPanel.style.background = "#493321";
stretchPanel.style.padding = "12px";
stretchPanel.style.borderRadius = "8px";
stretchPanel.style.display = "none";
stretchPanel.style.gap = "8px";
stretchPanel.style.zIndex = "20";

stretchPanel.style.flexDirection = "row";

document.body.appendChild(stretchPanel);
function createStretchButton(label, axis, amount) {
  const button = document.createElement("button");
  button.textContent = label;

  button.style.padding = "8px";
  button.style.background = "#765333";
  button.style.color = "white";
  button.style.border = "none";
  button.style.borderRadius = "5px";
  button.style.cursor = "pointer";

  button.addEventListener("click", () => {
    if (!selectedBlock) {
      console.log("Select a block first!");
      return;
    }

    const size = selectedBlock.userData.size;
    const newSize = Math.max(1, size[axis] + amount);

    size[axis] = newSize;

    const scaleAxis = {
      width: "x",
      height: "y",
      depth: "z"
    };

    selectedBlock.scale[scaleAxis[axis]] = newSize;

    if (axis === "height") {
      selectedBlock.position.y = newSize / 2;
    }

    if (axis === "width") {
      selectedBlock.position.x = snapToGrid(selectedBlock.position.x, newSize);
    }

    if (axis === "depth") {
      selectedBlock.position.z = snapToGrid(selectedBlock.position.z, newSize);
    }
  });

  stretchPanel.appendChild(button);
}
createStretchButton("Width +", "width", 1);
createStretchButton("Width -", "width", -1);

createStretchButton("Height +", "height", 1);
createStretchButton("Height -", "height", -1);

createStretchButton("Depth +", "depth", 1);
createStretchButton("Depth -", "depth", -1);
// =================================
// DUSTWOOD TOP TOOLBAR
// =================================

const toolbar = document.createElement("div");

toolbar.style.position = "fixed";
toolbar.style.top = "0";
toolbar.style.left = "0";
toolbar.style.width = "100%";
toolbar.style.height = "60px";
toolbar.style.background = "#493321";
toolbar.style.display = "flex";
toolbar.style.alignItems = "center";
toolbar.style.gap = "8px";
toolbar.style.padding = "0 15px";
toolbar.style.boxSizing = "border-box";
toolbar.style.zIndex = "20";

document.body.appendChild(toolbar);

// Toolbar title
const editorTitle = document.createElement("span");

editorTitle.textContent = "DUSTWOOD STUDIO";
editorTitle.style.color = "white";
editorTitle.style.fontWeight = "bold";
editorTitle.style.marginRight = "20px";

toolbar.appendChild(editorTitle);

// Create toolbar buttons
function createToolButton(name) {
  const button = document.createElement("button");

  button.textContent = name;
  button.style.padding = "10px 14px";
  button.style.background = "#765333";
  button.style.color = "white";
  button.style.border = "2px solid #302015";
  button.style.borderRadius = "5px";
  button.style.cursor = "pointer";
  button.style.fontWeight = "bold";

  toolbar.appendChild(button);

  return button;
}

// Create our tools
const selectButton = createToolButton("Select");
const moveButton = createToolButton("Move");
function setActiveTool(tool) {
  activeTool = tool;

  // Reset button colors
selectButton.style.background = "#765333";
moveButton.style.background = "#765333";
stretchButton.style.background = "#765333";

stretchPanel.style.display = "none"; 
  

  // Highlight active tool
  if (tool === "select") {
    selectButton.style.background = "#c18a45";
  }

  if (tool === "move") {
    moveButton.style.background = "#c18a45";
  }

  if (tool === "stretch") {
    stretchButton.style.background = "#c18a45";
    stretchPanel.style.display = "flex";
  }

  console.log("Active tool:", activeTool);
  console.log("DUSTWOOD KEYBOARD SYSTEM LOADED");
}

selectButton.addEventListener("click", () => {
  setActiveTool("select");
});

moveButton.addEventListener("click", () => {
  setActiveTool("move");
});


const stretchButton = createToolButton("Stretch");
const modifyButton = createToolButton("Modify");
const duplicateButton = createToolButton("Duplicate");
const deleteButton = createToolButton("Delete");
deleteButton.addEventListener("click", () => {
  if (!selectedBlock) {
    console.log("Select a block first!");
    return;
  }

  scene.remove(selectedBlock);
  blockCount--;
  selectedBlock = null;

  console.log("Block deleted!");
});
stretchButton.addEventListener("click", () => {
  setActiveTool("stretch");
});


setActiveTool("select");
function animate() {
  requestAnimationFrame(animate);

  controls.update();
  renderer.render(scene, camera);
}

animate();
window.addEventListener("keydown", (event) => {
  console.log("KEY PRESSED:", event.key);
});