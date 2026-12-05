// SOFT% — arranque: carga Three.js (módulos ES locales) y los scripts del juego en orden.
// Los scripts comparten el ámbito global; cada máquina/modo/fondo es un archivo que se registra solo.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
Object.assign(window,{MarchingCubes,THREE,EffectComposer,RenderPass,UnrealBloomPass,OutputPass,BokehPass,RoomEnvironment,mergeVertices,mergeGeometries});
export const FILES=["core/util.js", "core/haptics.js", "core/materials.js", "core/audio.js", "core/render.js", "scenes/studio.js", "core/wet.js", "core/colliders.js", "core/shapes.js", "core/softbody.js", "core/debris.js", "core/strands.js", "core/sparks.js","core/fluid.js", "core/jar.js", "core/puddle.js", "machines/common.js", "machines/hueco.js", "machines/rodillos.js", "machines/prensa.js", "machines/extrusora.js", "machines/cubos.js", "machines/hilo.js", "machines/amasar.js", "machines/embudo.js", "machines/encaje.js", "machines/manager.js", "core/sweep.js", "core/events.js", "core/flow.js", "ui/touch.js", "core/camera.js", "modes/replay.js", "modes/record.js", "core/post.js", "core/loop.js", "ui/previews.js","ui/ui.js", "ui/intro.js", "core/boot.js"];
for(const f of FILES){ const s=document.createElement('script'); s.src='js/'+f; s.async=false; s.onerror=()=>{ document.body.insertAdjacentHTML('beforeend','<pre style="position:fixed;top:0;color:red;z-index:99">No cargó '+f+'</pre>'); }; document.head.appendChild(s); }
