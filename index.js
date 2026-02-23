const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d');

let width = 0;
let height = 0;
function sizeCanvas() {
    canvas.width = canvas.offsetWidth * window.devicePixelRatio;
    width = canvas.width;
    canvas.height = canvas.offsetHeight * window.devicePixelRatio;
    height = canvas.height;
}

sizeCanvas();
window.addEventListener('resize', sizeCanvas);

const points = [];
const pointCount = 10000;
const pressureGrid = [];
const pressureGridSize = 50;
const pressureGradient = []
let epsilon = 0.001;

for (let y = 0; y < pressureGridSize; y++) {
    pressureGrid.push([]);
    for (let x = 0; x < pressureGridSize; x++) {
        pressureGrid[y].push({
            value: 0,
            gradient: {
                x: 0,
                y: 0,
            }
        });
    }
}

for (let i = 0; i < pointCount; i++) {
    points.push({
        x: 0.5 + 0.5 * Math.random(),
        y: Math.random(),
        vx: 0,
        vy: 0,
    });
}

function pointToPressureSquare({x, y}) {
    return {
        pressureX: Math.floor(x * pressureGridSize),
        pressureY: Math.floor(y * pressureGridSize),
    };
}

let highestPressure = 0;
function updatePressure() {
    for (let y = 0; y < pressureGridSize; y++) {
        for (let x = 0; x < pressureGridSize; x++) {
            pressureGrid[y][x] = {
                value: 0,
                gradient: {
                    x: 0,
                    y: 0,
                }
            };
        }
    }
    highestPressure = 0;

    const P = 0.003; // pressure multiplier
    for (let i = 0; i < points.length; i++) {
        const {pressureX, pressureY} = pointToPressureSquare(points[i]);

        pressureGrid[pressureY][pressureX].value += P / points.length;

        // update highest pressure
        highestPressure = Math.max(highestPressure, pressureGrid[pressureY][pressureX].value);
    }

    for (let y = 0; y < pressureGridSize; y++) {
        for (let x = 0; x < pressureGridSize; x++) {
            if (pressureGrid[y][x] > 0) {
                pressureGrid[y][x] -= P / points.length;
            }
        }
    }

    const kernelSize = 11;
    for (let y = 0; y < pressureGridSize; y++) {
        for (let x = 0; x < pressureGridSize; x++) {
            const self = pressureGrid[y][x];
            for (let ky = -1 * Math.floor(kernelSize / 2); ky < kernelSize / 2; ky++) {
                if (ky == 0) continue;
                if (y + ky < 0 || y + ky > pressureGridSize - 1) continue;
                for (let kx = -1 * Math.floor(kernelSize / 2); kx < kernelSize / 2; kx++) {
                    if (kx == 0) continue;
                    if (x + kx < 0 || x + kx > pressureGridSize - 1) continue;
                    const target = pressureGrid[y + ky][x + kx];
                    self.gradient.x += (self.value - target.value) / kx;
                    self.gradient.y += (self.value - target.value) / ky;
                }
            }
        }
    }
}

function updatePoints() {
    // gravity
    const gravAccel = -0.00003;
    for (let i = 0; i < points.length; i++) {
        points[i].vy += gravAccel;
    }

    // viscosity
    const R = 0.001;
    for (let i = 0; i < points.length; i++) {
        points[i].vx -= points[i].vx * R;
        points[i].vy -=  points[i].vy * R;
    }

    // point repulsion
    // const K = 0.0000001;
    // for (let i = 0; i < points.length; i++) {
    //     const {x: x1, y: y1} = points[i];
    //     for (let j = 0; j < i; j++) {
    //         const {x: x2, y: y2} = points[j];
    //         const distance2 = Math.pow(x1 - x2, 2) + Math.pow(y1 - y2, 2);
    //         if (i == 0) console.log(distance2);

    //         if (distance2 == 0) continue;

    //         const to2X = x2 - x1;
    //         const to2Y = y2 - y1;

    //         points[i].vx -= K * to2X / distance2;
    //         points[i].vy -= K * to2Y / distance2;
    //         points[j].vx += K * to2X / distance2;
    //         points[j].vy += K * to2Y / distance2;
    //     }
    // }

    // const W = 0.0000000001; // wall repulsion
    // for (let i = 0; i < points.length; i++) {
    //     points[i].vx += W / Math.pow(points[i].x, 2);
    //     points[i].vx -= W / Math.pow(1 - points[i].x, 2);
    //     points[i].vy += W / Math.pow(points[i].y, 2);
    //     points[i].vy -= W / Math.pow(1 - points[i].y, 2);
    // }

    // pressure repulsion
    for (let i = 0; i < points.length; i++) {
        const {x: pointX, y: pointY} = points[i];

        const {pressureX, pressureY} = pointToPressureSquare(points[i]);
        const pressure = pressureGrid[pressureY][pressureX];

        
        points[i].vx += pressure.gradient.x;
        points[i].vy += pressure.gradient.y;
        // const pressure = pressureGrid[pressureY][pressureX];
        // const pressureCenterX = (pressureX + 0.5) / pressureGridSize;
        // const pressureCenterY = (pressureY + 0.5) / pressureGridSize;

        // const toPointX = pointX - pressureCenterX;
        // const toPointY = pointY - pressureCenterY;
        // const distance2 = Math.pow(toPointX, 2) + Math.pow(toPointY, 2);
        // if (distance2 == 0) continue;

        // if (pressureX == 0 && toPointX < 0 || pressureX == pressureGridSize - 1 && toPointX > 0) {
        //     points[i].vx -= pressure * toPointX / distance2;
        // } else {
        //     points[i].vx += pressure * toPointX / distance2;
        // }

        // if (pressureY == 0 && toPointY < 0 || pressureY == pressureGridSize - 1 && toPointY > 0) {
        //     points[i].vy -= pressure * toPointY / distance2;
        // } else {
        //     points[i].vy += pressure * toPointY / distance2;
        // }
    }

    // apply velocity
    for (let i = 0; i < points.length; i++) {
        const {x, y, vx, vy} = points[i];
        points[i].x = Math.min(1 - epsilon, Math.max(epsilon, x + vx));
        points[i].y = Math.min(1 - epsilon, Math.max(epsilon, y + vy));

        if (points[i].x <= 2 * epsilon || points[i].x >= (1 - 2 * epsilon)) {
            points[i].vx = 0;
        }
        if (points[i].y <= 2 * epsilon || points[i].y >= (1 - 2 * epsilon)) {
            points[i].vy = 0;
        }
    }
}

function coordToScreen({x, y}) {
    const minDim = Math.min(canvas.width, canvas.height) * 0.6;

    return {
        screenX: (width / 2) - (minDim / 2) + (minDim * x),
        screenY: (height / 2) + (minDim / 2) - (minDim * y),
    }
}

function draw(t) {
    requestAnimationFrame(draw);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // pressure map
    // for (let y = 0; y < pressureGridSize; y++) {
    //     for (let x = 0; x < pressureGridSize; x++) {
    //         const pressure = pressureGrid[y][x];
    //         ctx.fillStyle = `rgb(${(pressure.value / highestPressure) * 128}, 0, 0)`;

    //         const startCoord = coordToScreen({x: x / pressureGridSize, y: y / pressureGridSize});
    //         const endCoord = coordToScreen({x: (x+1) / pressureGridSize, y: (y+1) / pressureGridSize});

    //         ctx.fillRect(startCoord.screenX, endCoord.screenY, endCoord.screenX - startCoord.screenX, startCoord.screenY - endCoord.screenY);
    //     }
    // }

    // for (let y = 0; y < pressureGridSize; y++) {
    //     for (let x = 0; x < pressureGridSize; x++) {
    //         const pressure = pressureGrid[y][x];
    //         const startCoord = coordToScreen({x: x / pressureGridSize, y: y / pressureGridSize});
    //         const endCoord = coordToScreen({x: (x+1) / pressureGridSize, y: (y+1) / pressureGridSize});

    //         ctx.strokeStyle = '#f00';
    //         ctx.lineWidth = 5;
    //         const lineLength = 1000000;
    //         ctx.beginPath();
    //         ctx.moveTo((startCoord.screenX + endCoord.screenX) / 2, (startCoord.screenY + endCoord.screenY) / 2);
    //         ctx.lineTo((startCoord.screenX + endCoord.screenX) / 2 + pressure.gradient.x * lineLength, (startCoord.screenY + endCoord.screenY) / 2 - pressure.gradient.y * lineLength);
    //         ctx.stroke();
    //     }
    // }

    ctx.fillStyle = '#8ad6a6ff';
    const pointRad = 3;
    for (let i = 0; i < points.length; i++) {
        const point = points[i];
        const {screenX, screenY} = coordToScreen({x: point.x, y: point.y});

        ctx.beginPath();
        ctx.arc(screenX, screenY, pointRad, 0, Math.PI * 2);
        ctx.fill();
    }

    updatePressure();
    updatePoints();
}

requestAnimationFrame(draw);
