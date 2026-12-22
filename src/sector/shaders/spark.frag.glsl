varying vec3 sparkColor;
varying float opacity;

void main() {
    float radius = length(gl_PointCoord - 0.5) * 2.0;
    float intensity = 1.0 - smoothstep(0.1, 1.0, radius);
    gl_FragColor = vec4(sparkColor, intensity * opacity);
}
