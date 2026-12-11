# Informe de Avances 4 — ObraAR

**Fecha de actualización:** 9 de diciembre de 2026

## 1. Resumen

ObraAR es una aplicación web educativa para configurar una vivienda 3D, practicar las etapas de construcción y consultar cantidades, presupuesto y duración estimada. Este cuarto informe registra los cambios recientes de presentación y accesibilidad, en especial la reorganización de la selección y ubicación de ventanas.

La interfaz ahora separa la configuración general del proyecto de las acciones para colocar ventanas. Estas acciones se presentan como tres tarjetas desplegables: distribución automática, ubicación con clic sobre el modelo 3D y selección guiada de fachada y lugar aproximado. Al abrir cada tarjeta se muestra cómo funciona y el botón correspondiente. Se mantiene la validación para evitar conflictos con esquinas, puertas y otras ventanas.

## 2. Cambios de interfaz

### 2.1. Encabezado y presentación

- Se centró el título principal y se mejoró su jerarquía visual.
- Se retiró del encabezado la frase que explicaba que los proyectos se guardan en el navegador.
- Las funciones destacadas se mantienen centradas debajo de la introducción.
- Se conservaron el enlace para saltar al contenido, el foco visible por teclado y la preferencia de movimiento reducido.

### 2.2. Configuración de ventanas

La cantidad de ventanas por piso se selecciona una sola vez en «Datos del proyecto». El máximo permitido se calcula según el largo de la vivienda. Si se modifican dimensiones o cantidades, las acciones de ubicación permanecen deshabilitadas hasta guardar la configuración.

La sección «Ubicación de las ventanas» está fuera de los datos generales del proyecto y presenta tres opciones:

1. **Distribuir automáticamente:** busca lugares disponibles en las fachadas y coloca todas las ventanas configuradas.
2. **Colocar en el modelo 3D:** permite seleccionar una ventana individual y hacer clic directamente sobre la pared deseada.
3. **Elegir ubicación:** despliega controles sencillos para seleccionar fachada y lugar aproximado, sin ingresar coordenadas ni porcentajes.

Cada opción explica su funcionamiento al desplegarse. Solo se muestra una opción a la vez. La distribución y la ubicación manual respetan la validación de esquinas, puerta principal y separación entre ventanas. Los costos de marcos, vidrio e instalación se actualizan con la configuración.

## 3. Cambios técnicos relacionados

- `index.html`: tarjetas desplegables con controles accesibles y sección de ventanas independiente.
- `src/styles.css`: presentación de tarjetas, estados abiertos, botones, controles y adaptación a pantallas pequeñas.
- `src/legacy-app.js`: apertura exclusiva de tarjetas, actualización de estados de disponibilidad y coordinación con la configuración guardada.
- `src/scene/house-scene.ts`: distribución automática, colocación en el modelo y selección guiada con la misma validación.
- `README.md`: instrucciones actualizadas sobre el flujo y las alternativas para ubicar ventanas.

## 4. Pruebas y verificaciones

- `npm run build`: compilación y verificación de TypeScript completadas correctamente después de los cambios.
- Se abrieron las tres opciones en el navegador y se confirmó que cada botón despliega su propia explicación y acción; al abrir otra, la anterior se cierra.
- Se probó la distribución automática y se confirmó el mensaje de resultado. También se activó y canceló el modo de colocación 3D sin errores de ejecución.
- Se comprobó la actualización del número de ventanas, la ubicación individual por fachada y el estado de los controles cuando hay cambios pendientes.
- Se verificó el límite de hasta ocho ventanas para una vivienda con largo máximo de 30 m.
- En vista móvil de 390 px, el ancho del documento quedó por debajo del ancho de la pantalla; no se observó desbordamiento horizontal.
- La compilación de Vite sigue mostrando la advertencia existente de que el bundle JavaScript supera 500 kB; no impide generar la versión de producción.

## 5. Alcance y consideraciones

- La distribución automática es paramétrica y no reemplaza el diseño arquitectónico ni la revisión profesional de iluminación, ventilación, privacidad y estructura.
- La selección guiada ofrece fachadas y lugares aproximados; la geometría valida colisiones, pero no sustituye un plano constructivo.
- El presupuesto continúa siendo editable y referencial para Ecuador. Debe actualizarse con proformas y condiciones reales del proyecto.
- La escena WebXR requiere navegador, visor y origen seguro compatibles. No se afirma una validación con visor físico en este informe.
- La aplicación no cambia por este informe sus reglas de cálculo de cantidades, precios o duración de obra.

## 6. Conclusión

La ubicación de ventanas quedó organizada como una tarea independiente de la configuración general. Los usuarios pueden elegir entre una distribución automática, la colocación directa en el modelo 3D o una selección guiada, con explicaciones desplegables dentro de cada opción. La compilación confirma que los cambios son compatibles con el proyecto; las cantidades, costos y diseños siguen siendo estimaciones educativas que requieren validación antes de construir.
