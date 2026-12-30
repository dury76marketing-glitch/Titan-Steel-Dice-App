// Cube geometry shared by the die component and the final-face regression test.
export const SIDES = ["front", "right", "back", "left", "top", "bottom"];

// Rotation [x, y] that brings face index i to the front of the cube.
export const ORIENT = [[0, 0], [0, -90], [0, -180], [0, 90], [-90, 0], [90, 0]];

export const turn = (x, y, z) => `rotateX(${x}deg) rotateY(${y}deg) rotateZ(${z}deg)`;