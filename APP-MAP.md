# APP-MAP — Internal AR Demos

Dos proyectos: demos en Unity (`Unity/`) y demos WebAR (`WebAR/`). Última revisión: 2026-12-17.

## WebAR / Catálogo AR — `WebAR/CatalogoAR/`
MindAR + Three.js. Al abrir, activa la cámara; al escanear la portada del catálogo aparece el modelo.
- Página, import map y contenedor `#ar-container` → `WebAR/CatalogoAR/index.html`
- Pantalla de carga (`#loading`), pista (`#hint`), tarjeta de producto (`#card`), progreso (`#progress`) → `WebAR/CatalogoAR/index.html` (estructura) y `WebAR/CatalogoAR/js/main.js` (comportamiento)
- Error de cámara: botón Reintentar (`#retry`) → `WebAR/CatalogoAR/js/main.js`
- Textos y modelos por página → `WebAR/CatalogoAR/js/config.js`
- Modelos de ejemplo → `WebAR/CatalogoAR/js/placeholders.js`
- Estilos → `WebAR/CatalogoAR/css/style.css`
- Para los reales: `.glb` en `WebAR/CatalogoAR/models/` y `.mind` en `WebAR/CatalogoAR/targets/`

## Unity — `Unity/`
- Catálogo (escena): `Unity/Assets/Catalogo/Catalogo.unity`; pasar de página con Siguiente / Anterior → `Unity/Assets/Catalogo/Scripts/CatalogoManager.cs`
- Escena de ejemplo → `Unity/Assets/Scenes/SampleScene.unity`
- Demo AR de plantilla (XR Interaction Toolkit) → `Unity/Assets/Samples/XR Interaction Toolkit/3.5.1/AR Starter Assets/ARDemoScene.unity`
- Menú y guía de la plantilla móvil → `Unity/Assets/MobileARTemplateAssets/Scripts/ARTemplateMenuManager.cs`, `Unity/Assets/MobileARTemplateAssets/Scripts/GoalManager.cs`
- Los archivos bajo `Unity/Assets/Samples/` y `Unity/Assets/MobileARTemplateAssets/` vienen del paquete de Unity; no los edites salvo que cambies la plantilla a propósito.
