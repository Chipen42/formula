const BACKGROUND = "#101010"
const FOREGROUND = "#50FF50"

const game = document.getElementById("game")
game.width = 800
game.height = 800
const ctx = game.getContext("2d")

function clear() {
    ctx.fillStyle = BACKGROUND
    ctx.fillRect(0, 0, game.width, game.height)
}

function line(p1, p2) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = FOREGROUND
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
}

function screen(p) {
    // -1..1 => 0..2 => 0..1 => 0..w
    return {
        x: (p.x * zoom + 1)/2*game.width,
        y: (1 - (p.y * zoom + 1)/2)*game.height,
    }
}

function project({x, y, z}) {
    return {
        x: x/z,
        y: y/z,
    }
}

function translate_z({x, y, z}, dz) {
    return {x, y, z: z + dz};
}

function rotate_xz({x, y, z}, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return {
        x: x*c-z*s,
        y,
        z: x*s+z*c,
    };
}

function rotate_yz({x, y, z}, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return {
        x,
        y: y*c-z*s,
        z: y*s+z*c,
    };
}

const dz = 1;
const minZoom = 0.35;
const maxZoom = 4;
const rotationSpeed = Math.PI / 4;
const autoRotateButton = document.getElementById("auto-rotate");
const resetViewButton = document.getElementById("reset-view");
let zoom = 1;
let autoRotate = false;
let animationFrame = null;
let previousTime = null;
const dragSensitivity = 0.01;
let yaw = 0;
let pitch = 0;
let drag = null;

function draw() {
    clear();
    const vertices = vs.map(v =>
        screen(project(translate_z(rotate_yz(rotate_xz(v, yaw), pitch), dz)))
    );
    for (const f of fs) {
        for (let i = 0; i < f.length; ++i) {
            line(vertices[f[i]], vertices[f[(i+1)%f.length]]);
        }
    }
}

game.addEventListener("pointerdown", e => {
    if (e.button !== 0 || drag) return;
    drag = {id: e.pointerId, x: e.clientX, y: e.clientY};
    game.setPointerCapture(e.pointerId);
});

game.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return;
    yaw += (e.clientX - drag.x)*dragSensitivity;
    pitch -= (e.clientY - drag.y)*dragSensitivity;
    drag.x = e.clientX;
    drag.y = e.clientY;
    draw();
});

game.addEventListener("lostpointercapture", e => {
    if (drag && e.pointerId === drag.id) drag = null;
});

game.addEventListener("wheel", e => {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? game.clientHeight : 1;
    zoom = Math.max(minZoom, Math.min(maxZoom, zoom * Math.exp(-e.deltaY * unit * 0.001)));
    draw();
}, {passive: false});

function frame(time) {
    if (!autoRotate) return;
    if (previousTime !== null && !drag) {
        const dt = Math.min((time - previousTime) / 1000, 0.1);
        yaw += rotationSpeed * dt;
        draw();
    }
    previousTime = time;
    animationFrame = requestAnimationFrame(frame);
}

function setAutoRotate(enabled) {
    autoRotate = enabled;
    autoRotateButton.setAttribute("aria-pressed", String(enabled));
    autoRotateButton.textContent = enabled ? "Stop auto rotate" : "Auto rotate";
    if (animationFrame !== null) cancelAnimationFrame(animationFrame);
    animationFrame = null;
    previousTime = null;
    if (enabled) animationFrame = requestAnimationFrame(frame);
}

autoRotateButton.addEventListener("click", () => setAutoRotate(!autoRotate));

resetViewButton.addEventListener("click", () => {
    setAutoRotate(false);
    yaw = 0;
    pitch = 0;
    zoom = 1;
    draw();
});

draw();
