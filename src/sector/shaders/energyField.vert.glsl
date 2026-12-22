uniform float uTime;
uniform float uProgress;
varying vec2 vUv;

void main() {
    vUv = uv;
    vec3 point = position;
    point.z += 0.018 * sin(uTime * 8.0 + point.x * 12.0) * uProgress;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
}
