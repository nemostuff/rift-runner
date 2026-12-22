uniform float uTime;
uniform float uProgress;
uniform float uOpacity;
uniform vec3 uColor;
varying vec2 vUv;

void main() {
    float radius = length(vUv * 2.0 - 1.0);
    float edgeWidth = max(fwidth(radius), 0.008);
    float rim = 1.0 - smoothstep(0.012, 0.022 + edgeWidth, abs(radius - 0.966));
    float wave = 0.5 * (1.0 - smoothstep(0.01, 0.075, abs(radius - uProgress * 0.94)));
    float glow = 0.04 * (1.0 - smoothstep(0.8, 0.98, radius));
    float brightness = 0.96 + 0.04 * sin(uTime * 11.0 + vUv.x * 14.0);
    gl_FragColor = vec4(uColor * brightness, (rim + wave + glow) * uOpacity);
    #include <colorspace_fragment>
}
