# SOFT% — ROADMAP

Objetivo único: que se sienta delicioso. Sin ganar, perder, puntajes ni tiempo.
Cada fase termina con commit + push → GitHub Actions genera un `.ipa` jugable (Actions → última ejecución → Artifacts → SOFT-unsigned).
Para retomar: "continúa con el ROADMAP" → seguir desde la primera casilla sin marcar.

## Fase 0 — Arquitectura
- [x] ROADMAP.md con todas las fases
- [x] `www/index.html` dividido en `www/js/` (`core/`, `machines/`, `modes/`, `scenes/`, `ui/`) + `www/css/app.css`
- [x] `js/main.js` (módulo ES) carga Three.js local (`www/lib`, sin CDN) y los scripts en orden; comparten el ámbito global (sin build, sin reescribir referencias)
- [x] Máquinas como plugins: un archivo por máquina con `registerMachine({ init/build, update(h), dispose, onTouch })`
- [ ] Registro de modos y fondos con la misma interfaz (`registerMode`, `registerScene`) — se crea en las fases 4 y 5

## Fase 1 — Rendimiento de roca (60 fps en iPhone)
- [x] `setPixelRatio(min(dpr,2))` + resolución dinámica (1,25–2)
- [x] Shaders precompilados con `compileAsync` + escena de calentamiento detrás de la intro
- [x] Geometrías y materiales compartidos; máquinas construidas una vez al inicio
- [x] Paso fijo con subpasos de 1/240 (máx. 3 pasos de 1/60 por frame), cero allocations en el bucle
- [x] Cuerpos que se duermen + fase amplia por cajas (AABB) de colisionadores
- [x] Máx. 3 objetos activos (el más viejo se derrite por el agujero); esquirlas en InstancedMesh (64), partículas 200 (128 chispas + 72 gotas)
- [x] Slider solo cambia parámetros (1 vez por frame); háptica máx. 1 cada 60 ms; audio con buses/reverb creados una vez y polifonía 8
- [x] Calidad adaptativa (>18 ms → resolución, bloom, partículas, sombras)
- [x] Overlay de debug oculto (5 toques en el título)
- [x] Nivel de calidad para MarchingCubes (`Q.mcRes` 32/28/22) en el orden pedido
- [x] Pool de fluido (400) + hash espacial → se hacen junto con la prensa (fase 3)

## Fase 2 — Interfaz súper simple
- [x] Barra inferior con 3 cosas: círculo con mini vista 3D del material → hoja de tarjetas grandes · SOLTAR grande · ícono de máquina
- [x] Tocar la escena vacía suelta; deslizar a los lados cambia de máquina
- [x] Slider grueso (≥44 pt) con "% SOFT" arriba; tick háptico cada 1 % y detent fuerte en 0/25/50/75/100
- [x] Un solo menú arriba a la derecha: modos, fondos, volumen, auto, laboratorio
- [x] Íconos en vez de texto, áreas táctiles ≥48 pt, botones squishy con resorte, sonido y háptica

## Fase 3 — Máquinas realistas (cada una con su técnica, siempre conserva volumen)
- [x] Prensa hidráulica: acero oscuro, tornillos, pistón de cromo, manómetro; aplasta → el exceso sale como fluido PBF/SPH con MarchingCubes (24–40 según calidad) → charco cohesivo que queda como mancha; 0 % explota y el manómetro salta
- [x] Extrusora tipo Play-Doh: émbolo con manivela que se empuja deslizando; moldes estrella/corazón/flor/espiral; tira continua (sweep sobre cuerda verlet 40–60 nodos) que se enrolla; die swell, punta redonda; duro se agrieta, blando se desparrama
- [x] Hilo cortador: marco tenso, alambre que baja con el dedo y se curva; corte real de malla por plano con tapa interior por material; mitades con jiggle; rebanar cada vez más fino
- [x] Cortador de cubos: rejilla tensa; el material la atraviesa poco a poco en columnas que se separan en cubitos imperfectos (caras de corte reales) uno por uno; la arena se desmorona
- [x] Rodillo de amasar: madera con mangos, mármol con harina; la masa se vuelve lámina (heightfield con grosor), bordes que se agrietan, rebote elástico, huella; cortador de galletas
- [x] Acabado fabricado: biseles, tornillos, PBR, sin bordes dentados

## Fase 4 — Modos nuevos (tarjeta animada en el menú)
- [ ] Línea de producción (estrella): encadenar hasta 3 máquinas en bucle infinito
- [ ] Materiales imposibles: fruta de vidrio, miel de cristal, espejo líquido, gelatina galaxia, lava que se enfría, arena que suena a vidrio
- [ ] Fundición: soplete que derrite (rojo → naranja → blanco), verter en moldes, enfriar con humo y "clac"
- [ ] Fábrica de caramelo: taffy puller + panal que se parte con snap
- [ ] Lavado a presión: limpiar residuos franja por franja con chorro
- [ ] Slime lab: amasar, glitter/abalorios/espuma; butter, cloud, crunchy, clear
- [ ] Squish beats: cuantizado a 90 BPM, loops de 4 compases por capas
- [ ] Gravedad cero: blobs que flotan, tiemblan y se fusionan
- [ ] Modo dormir: autoplay lento, brillo que baja, temporizador 15/30/60 min
- [ ] Objeto del día: objeto misterioso por semilla de fecha

## Fase 5 — Fondos (uno cargado a la vez, envmap generado al cargar)
- [ ] Estudio de mármol y oro mejorado (rayos de ventana)
- [ ] Piscina liminal (poolcore)
- [ ] Noche de lluvia neón
- [ ] Jardín zen japonés
- [ ] Taller industrial
- [ ] Pastelería pastel
- [ ] Geoda de cristal
- [ ] Islas en las nubes
- [ ] Fondo marino
- [ ] Estación espacial
- [ ] Extra: ciclo día/noche con la hora del teléfono

## Fase 6 — Pulido final
- [ ] Repaso de tirones, clipping, sonidos repetitivos y háptica descoordinada
- [ ] Pantalla de inicio: "SOFT%" de gelatina que tiembla al tocarlo + "Toca, aplasta, suelta"
- [ ] Grabar clip 9:16 (ocultar si no hay soporte)
- [ ] Ícono y splash finales
- [ ] Build verificado en GitHub Actions
