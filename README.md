# ObraAR

Aplicación web de estimación y práctica de construcción con modelo 3D a escala y entrada VR mediante WebXR.

## Requisitos

- Node.js 20.19+ o 22.12+.
- Un navegador WebGL moderno.
- Para VR: visor WebXR compatible (prioridad Meta Quest 2/3 y Meta Quest Browser) y origen seguro HTTPS. `localhost` es válido para probar en el mismo equipo; para abrirlo desde el visor en la red local se necesita HTTPS con un certificado confiable.

## Desarrollo

```powershell
npm install
npm run dev
```

Sin certificado, Vite sirve la aplicación por HTTP y WebXR solo estará disponible en `localhost`. Para conectarla a un visor por la red local, configura un certificado TLS confiable para el nombre o la IP que usarás en el visor:

```powershell
$env:OBRAAR_HTTPS_KEY = "C:\certificados\obraar-key.pem"
$env:OBRAAR_HTTPS_CERT = "C:\certificados\obraar-cert.pem"
npm run dev
```

Con esas variables, tanto `npm run dev` como `npm run preview` usan HTTPS. La aplicación no incluye certificados ni puede habilitar HTTPS público por sí sola: el certificado debe ser confiable para el visor y contener el nombre/IP de la URL; uno autofirmado no confiable no habilita WebXR de forma fiable. Para un enlace HTTPS público, publica la aplicación detrás de un hosting/proxy con certificado válido. No expongas el servidor de desarrollo en una red pública.

## Validación y compilación

```powershell
npm run typecheck
npm run build
npm run preview
```

## Estructura

- `src/domain/`: geometría paramétrica, reglas de cantidades y catálogo de costos. La configuración admite viviendas de 1–2 pisos y hasta 6 dormitorios por piso; las dimensiones inferiores a las necesarias para la distribución elegida se rechazan.
- `src/scene/`: escena Three.js, interacción de escritorio y sesión WebXR. La entrada interior se habilita al terminar la obra y mantiene translúcidas las paredes de corte. En vista interior, WASD gira la mirada de la cámara y las flechas desplazan al usuario; también se puede orientar la vista arrastrando el mouse. Espacio abre/cierra la puerta a la que se apunta de cerca, y el clic interactúa directamente con una hoja. La colisión impide atravesar muros y deja libre el paso cuando una puerta está abierta; el movimiento permite deslizarse junto a los obstáculos. En escaleras, la altura de paso sigue los peldaños y el descanso, y las barandas bloquean salidas inseguras. Al seleccionar un piso, el otro queda translúcido y las gradas permanecen visibles. En WebXR se usa la palanca izquierda para caminar y el gatillo del controlador para interactuar con las puertas. El botón «Ampliar casa» maximiza temporalmente la escena; Esc la restaura.
- `src/main.ts`: inicialización del renderizador y la escena.
- `src/legacy-app.js`: flujos existentes de práctica, reportes y presupuesto; se mantiene aislado para facilitar su migración por módulos.
- `src/styles.css`: estilos de la interfaz.
- `index.html`: punto de entrada de Vite.

## Accesibilidad y ubicación de ventanas

La página incluye un enlace para saltar al contenido, foco de teclado visible y respeto por la preferencia de movimiento reducido. Puedes usar «Distribuir ventanas automáticamente» para que la aplicación busque ubicaciones válidas, moverlas con un clic sobre una pared del modelo 3D o abrir la selección guiada de fachada y lugar aproximado. Las tres opciones aplican las mismas validaciones de distancia a esquinas, otras ventanas y puerta.

Los acabados de piso, colores de pintura y cantidad de ventanas por piso se pueden configurar; el máximo (0–8) se limita automáticamente según el largo de fachada. Para colocar ventanas, usa el panel «Ubicación de las ventanas»: distribúyelas automáticamente, coloca una en el modelo 3D o elige una ubicación guiada por fachada. Las ventanas se repiten en cada piso y no pueden invadir esquinas, otras ventanas ni la puerta principal. Una ventana frontal viene incluida por defecto. Marcos, vidrio e instalación se calculan según el número configurado. Las puertas interiores se calculan a partir de los dormitorios y baños. Los dormitorios se distribuyen en una zona privada con dimensiones paramétricas de al menos 2,6 m de ancho por 3 m de profundidad, y sus puertas dan a un espacio común de circulación. El número máximo aumenta según el largo disponible; se admiten hasta seis por piso si la vivienda cumple las medidas mínimas. El baño queda junto al área común y la zona de sala, comedor y cocina se organiza en el espacio restante. En dos niveles, la distribución añade dormitorios y baño arriba, mientras la cocina y sala se mantienen en planta baja; las cantidades de cubierta, escalera, acabados y materiales se ajustan a la configuración. El presupuesto de la etapa «Cubierta y acabados» incluye el hormigón, refuerzo, impermeabilización y drenaje de la cubierta. La opción de muebles y equipamiento opcional controla camas, armarios, sofá, mesa de centro, comedor y refrigeradora en el modelo y presupuesto sin reiniciar el avance. La escena usa texturas procedurales para muros, madera, hormigón y césped; residentes y perro recorren el interior, mientras peatones siguen rutas por las veredas. Al seleccionar un elemento 3D se muestran sus materiales, medidas y el valor referencial disponible. El vecindario rodea la vivienda con terreno continuo, calles en los cuatro lados, casas, jardines, árboles y colinas, además de cielo, sol y nubes. La duración estimada aumenta con el área construida, los pisos y los dormitorios, y la cuadrilla inicial se recomienda según el área total. Son estimaciones didácticas: no sustituyen planos, proformas ni una revisión estructural profesional. Sin las variables `OBRAAR_HTTPS_KEY` y `OBRAAR_HTTPS_CERT`, el servidor de desarrollo se inicia en HTTP; para WebXR desde un visor por red se requiere un certificado HTTPS que el visor confíe y cuyo nombre/IP corresponda a la URL. La locomoción y los controles WebXR requieren validación con un visor físico compatible. Los datos se guardan localmente en el navegador; esta versión no envía ni sincroniza proyectos con un servidor.

Para dos pisos, el hueco de la escalera se descuenta del área útil y sus peldaños, descansos y pasamanos se ajustan a la altura de muro configurada. El subtotal que muestra la inspección 3D refleja las cantidades y precios editables del presupuesto. La duración suma etapas secuenciales y redondea días y jornales por etapa. Como referencias para ventanas se usan los desgloses ecuatorianos CYPE FCL060 (ventana de aluminio de 120 × 120 cm) y LVP010 (vidrio incoloro de 4 mm), con montaje y colocación separados de los materiales; los demás precios iniciales siguen siendo orientativos y deben contrastarse con cotizaciones locales.
