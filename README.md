# SOFT%

Juguete 3D de físicas suaves para iPhone, tipo ASMR: sin ganar, sin perder, sin niveles. Un objeto de gelatina, oro o miel cae por máquinas de mármol y oro, y el control deslizante 0–100 % cambia qué tan blando es (0 % se rompe en esquirlas, 100 % se vuelve líquido).

- **Juego:** `www/index.html` (un solo archivo) + Three.js local en `www/lib` (funciona sin internet).
- **App:** Capacitor (`com.soft.percent`), proyecto en `ios/`.

## Probar en el navegador
```
npm ci
npx http-server www -p 8090
```

## Generar el .ipa
Cada push a `main` corre **Actions → iOS build**. Al terminar, entra a la ejecución y baja `SOFT-unsigned` en **Artifacts** (para instalar con AltStore/Sideloadly).

Para un `.ipa` firmado (ad hoc), agrega en *Settings → Secrets → Actions*: `IOS_P12_BASE64`, `IOS_P12_PASSWORD`, `IOS_PROFILE_BASE64` e `IOS_TEAM_ID`. El job firmado solo corre si existen.

## Controles
Pellizca, estira, toca para abollar, presiona con la palma, lanza, corta con un deslizamiento rápido, limpia con dos dedos. Modo Zen: sal con tres dedos.
