# Informe de Avances 3 — ObraAR

## 1. Resumen

ObraAR es una aplicación web para practicar etapas constructivas, configurar una vivienda tridimensional y consultar cantidades, costos y duración estimada. A lo largo de los avances se pasó de una simulación Canvas de una sola página a una aplicación organizada con Vite, TypeScript y Three.js, conservando el flujo de práctica y agregando una escena 3D interactiva.

Esta versión reúne el trabajo previo y las mejoras recientes: construcción visible por etapas, distribución interior configurable, selección de pisos y acabados, estimación editable de materiales y mano de obra, navegación por la vivienda, interacción con puertas, validación de dormitorios según las dimensiones y preparación de la escena para WebXR.

La práctica contiene cinco etapas y 34 acciones. En las pruebas funcionales reportadas se completaron las 34 acciones y se alcanzó el 100 % de avance. Los costos y tiempos son referenciales y editables; no sustituyen planos, cotizaciones ni revisión profesional.

## 2. Evolución y avances acumulados

### 2.1. Interfaz y datos del proyecto

La interfaz permite introducir y guardar información del proyecto, en lugar de depender únicamente de valores fijos. Incluye nombre, dimensiones, altura, cantidad de pisos, dormitorios por piso, acabados y datos de planificación.

Entre las mejoras realizadas están:

- Guardado y recuperación local de la configuración en el navegador.
- Restauración de valores iniciales y migración de configuraciones anteriores.
- Organización de los controles para reducir el amontonamiento de datos.
- Edición de materiales, cantidades, desperdicios, unidades y precios.
- Actualización del detalle de cantidades y del presupuesto con los datos editados.
- Indicaciones sobre las medidas válidas y el efecto de la configuración en la vivienda.

La información se conserva en el navegador donde se ingresó y no se sincroniza con un servidor.

### 2.2. Práctica de construcción por etapas

La simulación conserva cinco etapas constructivas:

1. Replanteo.
2. Cimentación.
3. Mampostería.
4. Confinamiento.
5. Enlucido y acabados.

El avance se representa progresivamente en la escena: la vivienda no aparece terminada desde el inicio. La práctica contempla **34 acciones en total** —4 de replanteo, 6 de cimentación, 10 de mampostería, 8 de confinamiento y 6 de acabados—. Al completar las acciones se actualiza el progreso y se genera el reporte final.

### 2.3. Vivienda 3D y distribución interior

La aplicación presenta una vivienda a escala métrica con divisiones interiores y elementos de referencia, como dormitorio, baño, área social, cocina, puertas, ventanas, mobiliario y artefactos sanitarios. La distribución y las cantidades asociadas se adaptan a las dimensiones configuradas mediante reglas paramétricas.

Para una configuración de referencia de 8 × 5 m, los informes previos documentaron estas medidas ilustrativas:

| Elemento | Dimensión de referencia |
|---|---:|
| Puerta principal | 0,80 × 2,05 m |
| Puertas interiores | 0,70 × 2,05 m |
| Ventanas | 1,20 × 1,20 m |
| Dormitorio | Aproximadamente 3,44 × 2,60 m |
| Baño | Aproximadamente 2,40 × 2,40 m |

Las proporciones se modifican según el proyecto; por eso estas medidas no deben interpretarse como dimensiones invariables para todas las configuraciones. También se corrigió la posición de una ventana que coincidía visualmente con una columna.

### 2.4. Pisos, habitaciones, escaleras y acabados

- Se puede configurar una vivienda de uno o dos pisos.
- La cantidad de dormitorios permitida depende del largo y del número de pisos; se pueden habilitar hasta seis dormitorios por piso cuando las dimensiones cumplen los mínimos establecidos.
- La configuración actual aplica el mismo número de dormitorios en cada piso.
- La vivienda de dos niveles incorpora una escalera y distribución superior; la zona social y la cocina se mantienen en planta baja.
- El usuario puede escoger acabados de piso (baldosa o cemento pulido) y colores separados para interiores y exteriores.
- Al seleccionar un piso, el otro queda translúcido para facilitar la inspección y las gradas permanecen visibles.
- El modelo incluye una cubierta que puede mostrarse u ocultarse para observar el interior.

### 2.5. Navegación interior e interacción con puertas

Se añadieron controles para recorrer la vivienda desde el interior:

- **WASD:** orientar la mirada de la cámara; A/D giran horizontalmente y W/S inclinan la vista.
- **Flechas:** avanzar, retroceder y desplazarse lateralmente.
- **Espacio:** abrir o cerrar la puerta hacia la que se apunta cuando está cerca.
- **Clic:** interactuar directamente con una puerta.
- **Escape:** salir del modo de vista ampliada.
- **WebXR:** se dispone de controles para interacción con el mando; la locomoción usa la palanca del visor.

Las puertas abiertas dejan libre el paso y las cerradas participan en las colisiones. El movimiento incluye deslizamiento junto a obstáculos para facilitar el recorrido. La escena también cuenta con una opción para ampliarla y restaurar después su tamaño.

### 2.6. Materiales, presupuesto y duración

El sistema permite editar los precios y cantidades de materiales, definir porcentajes de desperdicio y calcular cantidades de compra. Cuando se trata de materiales comercializados en unidades completas —por ejemplo, sacos o barras—, se redondean las cantidades necesarias a unidades enteras.

El presupuesto contempla materiales y servicios, mano de obra y alquiler de maquinaria. Se pueden ajustar jornales, cuadrillas, horas de trabajo, jornada y tarifas de alquiler. La cuadrilla inicial se recomienda según el área, y la duración estimada aumenta según el área construida, los pisos y los dormitorios.

Las cantidades, rendimientos y tiempos provienen de reglas de estimación didácticas. Aunque se adaptan a la configuración, deben validarse contra planos y condiciones reales de obra.

## 3. Presupuestos de referencia

Los siguientes valores corresponden a configuraciones distintas y no deben compararse como si fueran el mismo proyecto:

| Configuración documentada | Materiales y servicios | Mano de obra | Alquiler de equipos | Total estimado |
|---|---:|---:|---:|---:|
| Referencia anterior: vivienda de 8 × 5 m, acabado de cemento pulido | $14.118,33 | $952,00 | $410,00 | **$15.480,33** |
| Prueba posterior: vivienda de 12 × 5 m, dos pisos y tres dormitorios por piso | — | — | — | **Aproximadamente $38.505,09** |

El segundo total es el resultado referencial informado para una prueba de configuración; no se presenta un desglose actualizado por rubro. El presupuesto vigente se debe consultar en la aplicación después de revisar las dimensiones, los acabados, los precios y la planificación guardados.

Los valores iniciales son editables y orientativos para Ecuador. Pueden variar por ciudad, proveedor, transporte, impuestos, especificaciones y condiciones del sitio. No son una cotización ni un presupuesto constructivo definitivo.

## 4. Pruebas y verificaciones realizadas

- Se completó el flujo de **34 de 34 acciones**, las **5 de 5 etapas** y el **100 %** de avance en pruebas funcionales.
- Se verificó la actualización progresiva de la escena durante la práctica.
- Se probó una vivienda de dos pisos y tres dormitorios por piso.
- Se comprobaron restricciones de dormitorios para dimensiones insuficientes y la actualización de opciones disponibles.
- Se verificó la selección de piso y la transparencia del nivel no seleccionado, manteniendo las gradas visibles.
- Se probaron la interacción con una puerta y el paso por una abertura cuando la puerta está abierta.
- Se verificó el guardado y la recuperación local de configuraciones.
- Las verificaciones de compilación y tipos (`npm.cmd run build` y `npm.cmd run typecheck`) finalizaron correctamente en los cambios recientes.
- La compilación muestra una advertencia de Vite porque el bundle principal supera 500 kB; no impide completar la compilación.

Las comprobaciones de WebXR se realizaron desde navegador y código. **No se validó el recorrido con un visor físico**.

## 5. Alcance y limitaciones

- La escena es una representación visual y educativa; no es un plano arquitectónico, estructural ni de instalaciones aprobado.
- Las dimensiones de habitaciones, capacidades máximas y cantidades se generan mediante reglas paramétricas; deben revisarse para cada diseño.
- El número actual de dormitorios se repite en todos los pisos. No se configuran cantidades distintas por nivel.
- Los costos y rendimientos requieren actualización con cotizaciones y datos locales vigentes.
- El cálculo de personal y duración es orientativo y no contempla necesariamente todas las condiciones de una obra real.
- Los datos se almacenan localmente en el navegador; no hay sincronización entre dispositivos ni respaldo central.
- WebXR requiere un navegador y visor compatibles. Para abrir desde un visor conectado por red se necesita HTTPS con un certificado confiable que corresponda al nombre o IP utilizados.
- La configuración de HTTPS está preparada mediante las variables `OBRAAR_HTTPS_KEY` y `OBRAAR_HTTPS_CERT`, pero no se dispone de un certificado confiable configurado para la red ni se ha probado un visor real.

## 6. Conclusiones

Los avances consolidan una aplicación de práctica constructiva que permite ingresar datos, observar la vivienda crecer por etapas, configurar una distribución de uno o dos pisos y revisar estimaciones de materiales, presupuesto y duración. La navegación interior, la interacción con puertas, la visualización por niveles y la validación de dormitorios mejoran la exploración del modelo y hacen más coherente la relación entre dimensiones y distribución.

La herramienta resulta útil para fines académicos y para comparar escenarios configurables. Sin embargo, los resultados continúan siendo aproximaciones: antes de utilizar cantidades o costos para una obra se requiere validar el diseño, la normativa, la estructura, las instalaciones, los rendimientos y los precios con profesionales y proveedores.

## 7. Mejoras recomendadas

1. **Validación profesional del modelo:** revisar la distribución, accesibilidad, estructura, escaleras, instalaciones y normativa local con especialistas.
2. **Presupuesto actualizado:** contrastar precios, desperdicios, rendimientos, jornales y alquileres con proveedores y datos recientes de la zona.
3. **Habitaciones independientes por piso:** permitir que cada nivel tenga una cantidad y distribución propia de dormitorios y baños.
4. **Planos y medidas más detallados:** presentar cotas interiores, superficies por ambiente y vistas de planta que coincidan exactamente con la geometría 3D.
5. **Pruebas WebXR en hardware:** conectar un visor compatible, calibrar la escala y verificar desplazamiento, colisiones, puertas y transición entre pisos.
6. **Publicación HTTPS confiable:** configurar un certificado válido y comprobar el acceso desde la red del visor antes de afirmar que la conexión VR está habilitada.
7. **Pruebas automatizadas:** cubrir cálculos de cantidades, límites de dimensiones, selección de pisos, persistencia, colisiones y progresión de las etapas.
8. **Optimización del rendimiento:** analizar la advertencia del bundle superior a 500 kB y evaluar carga diferida o división de módulos.
9. **Gestión de proyectos:** incorporar exportación/importación de configuraciones y, si el alcance futuro lo requiere, respaldo o sincronización de datos.

## 8. Componentes principales del proyecto

- [src/domain/house-layout.ts](./src/domain/house-layout.ts): distribución, dimensiones, validaciones y cantidades paramétricas.
- [src/domain/cost-catalog.ts](./src/domain/cost-catalog.ts): catálogo de materiales y costos iniciales.
- [src/scene/house-scene.ts](./src/scene/house-scene.ts): modelo 3D, etapas, navegación, puertas y WebXR.
- [src/legacy-app.js](./src/legacy-app.js): configuración, persistencia, práctica, planificación y presupuesto.
- [index.html](./index.html) y [src/styles.css](./src/styles.css): estructura y presentación de la interfaz.
- [vite.config.ts](./vite.config.ts): configuración de desarrollo y HTTPS opcional.

