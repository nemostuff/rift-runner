attribute float size;
varying vec3 sparkColor;
varying float opacity;

void main() {
    sparkColor = color;
    opacity = min(1.0, size * 12.0);

    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    float projectedSize = size * 650.0 / max(1.0, -viewPosition.z);
    gl_PointSize = clamp(projectedSize, 0.0, 18.0);
    gl_Position = projectionMatrix * viewPosition;
}
