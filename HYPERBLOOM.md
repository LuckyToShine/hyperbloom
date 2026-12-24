# HyperBloom — guía de integración

HyperBloom es un block de HyperFrames que simula tinta orgánica (estilo Inku) con un único
fragment shader WebGL2. Cada frame es una función pura del progreso de la curva de aparición,
la semilla y los parámetros: hacer seek hacia delante o hacia atrás produce siempre los mismos
píxeles.

Archivos:

| Archivo | Rol |
| --- | --- |
| `compositions/hyperbloom.html` | El block (sub-composición). Lee la configuración y registra su timeline. |
| `scripts/hyperbloom-engine.js` | Motor WebGL2/GLSL y API `window.HyperBloom`. |
| `scripts/vendor/gsap.min.js`, `scripts/vendor/CustomEase.min.js` | GSAP 3.15 local (sin CDN). |

Para llevarlo a otro proyecto, copia esas cuatro rutas manteniendo la estructura
`compositions/` y `scripts/`.

## Montaje básico

```html
<div
  id="ink-intro"
  data-composition-id="ink-intro"
  data-composition-src="compositions/hyperbloom.html"
  data-start="0"
  data-duration="3.5"
  data-width="1920"
  data-height="1080"
  data-track-kind="graphics"
  data-mode="bloom"
  data-output="simulation"
></div>
```

- `id` y `data-composition-id` del host deben ser iguales y únicos por montaje.
- `data-duration` del host es la duración del slot en HyperFrames. La duración de la tinta
  se fija con `data-ink-duration` (si falta, la tinta dura todo el slot). Pasado ese tiempo la
  tinta queda completa y el video sigue avanzando hasta el final del slot.

## Parámetros

Orden de prioridad (de menor a mayor): valores por defecto, atributos `data-*` del host,
variables del montaje (`data-variable-values='{"mode":"path"}'`, mismas claves en camelCase) y,
solo si el block se abre como página suelta, query params (`?mode=path&color-mode=solid`).

| Atributo | Clave JSON | Valores | Defecto |
| --- | --- | --- | --- |
| `data-mode` | `mode` | `bloom`, `direction`, `path` | `bloom` |
| `data-direction` | `direction` | `up`, `down`, `left`, `right` o ángulo en grados (`"45"`, 90 = arriba) | `up` |
| `data-path` | `path` | `"x,y; x,y; ..."` normalizado (y hacia abajo) o un `d` SVG en 0..1 | lazo por defecto |
| `data-origin` | `origin` | `"x,y"` normalizado | `0.5,0.5` |
| `data-origin-x`, `data-origin-y` | `originX`, `originY` | 0..1 | — |
| `data-output` | `output` | `simulation`, `matte`, `transition` | `matte` |
| `data-color-mode` | `colorMode` | `multi`, `gradient`, `solid` | `multi` |
| `data-colors` | `colors` | lista hex, hasta 6 paradas repartidas uniformemente | `#4CE8FF,#B388FF,#FF7AC6,#FFAB91,#FFE680` |
| `data-color-start`, `data-color-end` | `colorStart`, `colorEnd` | hex (modo `gradient`) | `#4CE8FF`, `#FF7AC6` |
| `data-ink-color` | `inkColor` | hex (modo `solid`) | `#000000` |
| `data-use-gradient-colors` | `useGradientColors` | `true` suave, `false` bandas posterizadas | `true` |
| `data-bg-color` | `bgColor` | hex o `transparent` (alfa real) | `#000000` |
| `data-video-src` | `videoSrc` | ruta del MP4 (`./assets/1.mp4`) o `#id` de un `<video>` | — |
| `data-video-next` | `videoNext` | ruta o `#id` del video B (`transition`) | — |
| `data-video-offset` | `videoOffset` | segundos (solo uso standalone; en HyperFrames usa `data-media-start` del `<video>`) | `0` |
| `data-texture-strength` | `textureStrength` | 0..100: luminancia + bordes Sobel empujan el frente | `65` |
| `data-fringe` | `fringe` | 0..1 intensidad del halo de tinta en `matte`/`transition` | `0.25` |
| `data-fringe-width` | `fringeWidth` | ancho del halo (unidades de altura) | `0.035` |
| `data-turbulence` | `turbulence` | 0.2..2.5 | `1.15` |
| `data-warp-strength` | `warpStrength` | fuerza del domain warping de dos etapas | `2.6` |
| `data-scale` | `scale` | frecuencia base del FBM | `1.5` |
| `data-edge-detail` | `edgeDetail` | 0..1 filamentos capilares en el borde | `0.6` |
| `data-feather-band` | `featherBand` | banda donde actúa el detalle capilar | `0.08` |
| `data-spread` | `spread` | radio máximo (1 = cubre el cuadro) | `1.0` |
| `data-viscosity` | `viscosity` | 0..1: más alto = frente más suave y menos fracturado | `0.35` |
| `data-ramp-width` | `rampWidth` | profundidad de la rampa de color | `0.55` |
| `data-curve` | `curve` | cubic-bezier `"0.16,1,0.3,1"` (CustomEase) o ease GSAP (`power3.out`, `expo.inOut`, `none`) | `0.16,1,0.3,1` |
| `data-ink-duration` | `duration` | segundos | slot del host (3.0 fuera de HyperFrames) |
| `data-seed` | `seed` | entero | `42` |

## Videos

Los `<video>` van en la composición padre (no dentro del block), para que HyperFrames los
temporice y extraiga sus frames en el render. Ocúltalos con `opacity: 0`, nunca con
`display: none` ni `visibility: hidden`. El block los encuentra por `src`:

```html
<video id="src-a" class="clip" src="assets/1.mp4" data-start="7.5" data-duration="4"
       data-media-start="12" muted playsinline
       style="position:absolute;inset:0;width:100%;height:100%;opacity:0"></video>
```

El `data-start`/`data-duration` del video debe cubrir el slot del block. El runtime sincroniza
cada frame y lo sustituye dentro de `texImage2D` durante el render; el block espera a que el
frame esté decodificado antes de la captura.

## Ejemplos

Overlay transparente sobre otra escena:

```html
<div id="ink-overlay" data-composition-id="ink-overlay"
     data-composition-src="compositions/hyperbloom.html"
     data-start="2" data-duration="3" data-width="1920" data-height="1080"
     data-mode="direction" data-direction="left" data-output="simulation"
     data-color-mode="solid" data-ink-color="#FFFFFF" data-bg-color="transparent"
     style="z-index: 5"></div>
```

Matte reveal de un clip:

```html
<div id="ink-reveal" data-composition-id="ink-reveal"
     data-composition-src="compositions/hyperbloom.html"
     data-start="7.5" data-duration="4" data-width="1920" data-height="1080"
     data-mode="direction" data-direction="up" data-output="matte"
     data-video-src="./assets/1.mp4" data-texture-strength="80" data-fringe="0.3"
     data-ink-duration="3.4"></div>
```

Transición A→B:

```html
<div id="ink-ab" data-composition-id="ink-ab"
     data-composition-src="compositions/hyperbloom.html"
     data-start="11.5" data-duration="4.5" data-width="1920" data-height="1080"
     data-mode="bloom" data-origin="0.62,0.45" data-output="transition"
     data-video-src="./assets/2.mp4" data-video-next="./assets/3.mp4"
     data-fringe="0.45" data-ink-duration="3.6" data-curve="0.5,0,0.2,1"></div>
```

## API programática

Fuera de HyperFrames, carga `scripts/hyperbloom-engine.js` y dibuja en cualquier `<canvas>`:

```js
const inst = HyperBloom.createInstance(canvas, {
  mode: "path",
  path: "M0.1,0.9 C0.3,0.1 0.7,0.1 0.9,0.8",
  output: "matte",
  videoSrc: "assets/1.mp4", // el motor crea y sincroniza su propio <video>
  videoOffset: 12,
});
await HyperBloom.renderAtProgress(inst, 0.5, 1.25); // progreso con ease aplicado, tiempo en s
HyperBloom.updateParams(inst, { colorMode: "solid", inkColor: "#000000" });
const params = HyperBloom.parseConfig(someElement); // lee data-* de un elemento
```

Con un video creado por el motor, `renderAtProgress` hace seek a
`(videoOffset + tiempo) % duración`, espera `seeked` (con timeout de seguridad) y después sube
la textura. También acepta elementos ya existentes en `videoA` / `videoB`; esos nunca se mueven.
