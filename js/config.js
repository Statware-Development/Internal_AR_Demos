/**
 * Configuración del catálogo. Este es el ÚNICO archivo que normalmente hay que tocar.
 *
 * - `index` es la posición de la imagen dentro del archivo .mind
 *   (orden en que se subieron al compilador de MindAR, empezando en 0).
 * - `model`: ruta al .glb (relativa a index.html). Si es null o el archivo no existe,
 *   se muestra el placeholder definido en `placeholder`.
 * - Globo de texto de cada página (todo es texto plano):
 *     title        Nombre del producto (o título, en la portada).
 *     description  Descripción del producto. Recomendado: 1 a 3 líneas (~150 caracteres).
 *     next         Aviso corto al pie del globo. Usa '' para ocultarlo.
 *     steps        (opcional) Lista de instrucciones numeradas; se usa en la portada.
 *     image        (opcional) Miniatura de la página, para que el usuario sepa cuál buscar.
 * - Unidades: el ancho del marcador mide 1. Un modelo con scale 0.5 mide ~la mitad del ancho de la hoja.
 */
export const CONFIG = {
  company: 'Tu Empresa',

  mindFile: './targets/targets.mind',

  // Cuántas hojas se pueden rastrear a la vez (1 = una a la vez).
  maxTrack: 1,

  // Estabilidad del tracking (valores por defecto de MindAR, salvo missTolerance).
  tracking: {
    filterMinCF: 0.0001,
    filterBeta: 1000,
    warmupTolerance: 5,
    missTolerance: 10,
  },

  // Suavizado adicional de la pose del marcador (0 = fija la pose, 1 = sin suavizado).
  poseSmoothing: {
    position: 0.25,
    rotation: 0.25,
  },

  texts: {
    loading: 'Preparando la cámara…',
    scanCover: 'Apunta la cámara a la portada del catálogo',
    scanNext: (name) => `Busca esta página en el catálogo y apunta la cámara: ${name}`,
    pagesToScan: 'Páginas que puedes escanear:',
    scanAgain: 'Apunta la cámara a cualquier página del catálogo',
    cameraDenied: 'Permite el acceso a la cámara en tu navegador y vuelve a intentarlo.',
    generic: 'Revisa tu conexión y que el archivo targets/targets.mind exista. Luego reintenta.',
  },

  targets: [
    {
      index: 0,
      id: 'portada',
      label: 'Portada',
      title: '¡Ahora descubre los productos!',
      description: '',
      steps: [
        'Pasa a la siguiente página',
        'Apunta a las fotos del producto',
        'Míralo en 3D y sigue avanzando',
      ],
      next: '',
      image: './targets/cat1.jpg',
      model: './models/portada.glb',
      placeholder: { type: 'torusKnot', color: 0x2ec4b6 },
      scale: 1,
      position: [0, 0, 0.25],   // x, y, z (z = altura sobre la hoja)
      rotation: [1.2, 0, 0],      // radianes
      // Hook opcional para animaciones personalizadas: (entry, delta, elapsed) => {}
      onUpdate: null,
    },
    {
      index: 1,
      id: 'pagina-1',
      label: '1',
      title: 'Producto 1',
      description: 'Descripción del producto 1. Escribe aquí sus características principales, usos y ventajas.',
      next: 'Pasa a la siguiente página para ver otro producto',
      image: './targets/cat2.jpg',
      model: './models/pedestal.glb',
      placeholder: { type: 'cone', color: 0xff9f1c },
      scale: 1,
      position: [0, 0, 0.25],
      rotation: [1.2, 3.1416, 0],
      onUpdate: null,
    },
    {
      index: 2,
      id: 'pagina-2',
      label: '2',
      title: 'Transformador Monofásico',
      description: 'Descripción del producto 2. Escribe aquí sus características principales, usos y ventajas.',
      next: 'Pasa a la siguiente página para ver otro producto',
      image: './targets/cat3.jpg',
      model: './models/monofasico.glb',
      placeholder: { type: 'cone', color: 0xe71d36 },
      scale: 1,
      position: [0, 0, 0.25],
      rotation: [1.2, 0, 0],
      onUpdate: null,
    },
    {
      index: 3,
      id: 'pagina-3',
      label: '3',
      title: 'Producto 3',
      description: 'Descripción del producto 3. Escribe aquí sus características principales, usos y ventajas.',
      next: 'Este es el último producto. Puedes volver a escanear cualquier página',
      image: './targets/cat4.jpg',
      model: './models/encapsulado.glb',
      placeholder: { type: 'cone', color: 0x5e60ce },
      scale: 1,
      position: [0, 0, 0.25],
      rotation: [1.2, 0, 0],
      onUpdate: null,
    },
  ],
};
