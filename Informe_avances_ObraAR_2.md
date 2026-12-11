# 1. Informe de Avances de ObraAR

**Fecha de actualización:** 2 de diciembre de 2026

## 2. Resumen

ObraAR permite practicar las cinco etapas principales de construcción y consultar cantidades de obra, presupuesto y duración estimada para una vivienda. En los avances anteriores se incorporaron datos editables, guardado en el navegador, simulación visual interactiva, administración de materiales y estimaciones de costos y tiempos.

En la actualización actual se amplió la vivienda 3D con divisiones interiores, habitaciones, baño, cocina, puertas, ventanas, mobiliario y acabados de piso. También se corrigió la ubicación de una ventana que coincidía con una columna estructural.

La práctica completa fue verificada con **34 de 34 acciones**, **5 de 5 etapas** y **100 % de avance**. La aplicación generó el reporte de finalización. Los presupuestos son estimaciones editables, no cotizaciones ni presupuestos constructivos definitivos.

## 3. Avances realizados

### 3.1. Interfaz y datos del proyecto

Se organizaron las secciones para facilitar el ingreso de información y la comprensión de la práctica. El usuario puede:

- Ingresar el nombre del proyecto, largo, ancho y altura de la vivienda.
- Definir el tamaño del grupo de trabajo.
- Guardar los datos en el navegador, recuperar la configuración guardada y restaurar los valores iniciales.
- Consultar las instrucciones y el consumo simulado de materiales para cada etapa.
- Practicar con guía o activar la opción sin guía y revisar verificaciones simuladas.

El replanteo utiliza las dimensiones guardadas y muestra progresivamente las esquinas y líneas de trazado.

### 3.2. Simulación visual y vivienda 3D

La práctica conserva sus cinco etapas:

1. Replanteo.
2. Cimentación.
3. Mampostería.
4. Confinamiento.
5. Enlucido y acabados.

La vivienda tridimensional usa dimensiones en metros. La referencia de **8 × 5 m** tiene **40 m²** de área y **2,6 m** de altura. El usuario puede orbitar, acercar, alejar y centrar el modelo; también puede mostrar u ocultar la cubierta para revisar el interior.

La distribución muestra dormitorio, baño y zona social abierta para sala, comedor y cocina:

| Espacio | Dimensiones de referencia | Área |
|---|---:|---:|
| Dormitorio | 3,44 × 2,60 m | 8,94 m² |
| Baño | 2,40 × 2,40 m | 5,76 m² |
| Zona social abierta | Sala, comedor y cocina | 25,30 m² aprox. |

Se representan cama, colchón, armario, ducha, inodoro, lavamanos, mueble y mesón de cocina, fregadero, cocina empotrable, refrigeradora, sofá, mesa de centro, comedor, luminarias y conexiones.

### 3.3. Puertas, ventanas, piso y cubierta

- Puerta principal: **0,80 × 2,05 m**.
- Dos puertas interiores: **0,70 × 2,05 m** cada una.
- Dos ventanas: **1,20 × 1,20 m** cada una.
- El piso representa una base de hormigón y permite seleccionar baldosa cerámica o cemento afinado y pulido.
- La cubierta plana se puede activar u ocultar para observar la distribución interior.
- **Corrección realizada hoy:** una columna estructural coincidía visualmente con parte de la ventana frontal. Se desplazó la ventana hacia el dormitorio para despejar la abertura sin cambiar las dimensiones de la casa ni retirar la columna.

### 3.4. Cantidades y materiales

El editor permite modificar los materiales, las cantidades netas, desperdicios, unidades y precios; también permite agregar o quitar renglones. El sistema calcula cantidades con desperdicio y aproxima a unidades de compra completas cuando corresponde, por ejemplo, sacos, bloques y barras.

El detalle de cantidades y el presupuesto utilizan los precios y cantidades configurados para evitar duplicar rubros que se desglosan por componentes. Las cantidades principales de cimentación, muros, enlucido, piso y cubierta se ajustan mediante reglas geométricas al guardar dimensiones. Son estimaciones y deben verificarse con el diseño de la vivienda.

### 3.5. Presupuesto y duración

El presupuesto contempla materiales y servicios, mano de obra y alquiler de maquinaria. Se pueden editar el jornal diario, los trabajadores por etapa, las horas-persona por actividad, la jornada diaria y los valores de alquiler. La duración se calcula con esos parámetros y el avance registrado. El detalle de la configuración de referencia se presenta en la sección 4.

### 3.6. Puertas, ventanas y otros elementos con costo

Se añadieron costos para puertas, ventanas, vidrio e instalación. También se incluyen costos de piso, pintura, cubierta e impermeabilización, instalaciones eléctricas y sanitarias, baño, cocina y mobiliario.

| Rubro | Cantidad | Precio unitario | Subtotal |
|---|---:|---:|---:|
| Puerta principal de laurel (materiales) | 1 unidad | $270,82 | $270,82 |
| Ventana de aluminio con persiana (materiales) | 2 unidades | $219,15 | $438,30 |
| Vidrio incoloro de 4 mm | 2,88 m² | $25,19/m² | $72,55 |
| Puerta interior completa | 2 unidades | $155,00 | $310,00 |
| Cerradura y herrajes interiores | 2 unidades | $24,00 | $48,00 |
| Instalación de puerta principal | 1 unidad | $55,00 | $55,00 |
| Instalación y sellado de ventanas | 2 unidades | $35,00 | $70,00 |
| Instalación de puertas interiores | 2 unidades | $35,00 | $70,00 |
| **Subtotal de estos rubros** | | | **$1.334,67** |

Estos precios son referenciales y editables. El costo de mobiliario, artefactos, acabados y demás partidas también se refleja en el presupuesto general.

### 3.7. Acceso a realidad virtual

La escena ofrece una entrada mediante WebXR, priorizando navegadores compatibles con Meta Quest 2/3 y Meta Quest Browser. Si el navegador no admite sesiones VR inmersivas, la interfaz lo indica. Para abrir desde un visor conectado por red se requiere HTTPS con certificado confiable. No se ha realizado una prueba con un visor físico.

## 4. Presupuesto inicial de referencia

Para una vivienda de **8 × 5 m**, con un grupo de **30 personas** y la planificación actual, se obtuvieron estos valores:

| Acabado del piso | Materiales y servicios | Mano de obra | Alquiler de equipos | Total estimado |
|---|---:|---:|---:|---:|
| Cemento afinado y pulido | $14.118,33 | $952,00 | $410,00 | **$15.480,33** |
| Baldosa cerámica | $14.715,43 | $952,00 | $410,00 | **$16.077,43** |

Solo se presupuesta el acabado de piso seleccionado. La duración estimada con los parámetros actuales es **11,33 días laborables**.

Para el acabado de cemento, el presupuesto por etapa es:

| Etapa | Materiales y servicios | Mano de obra | Equipos | Total |
|---|---:|---:|---:|---:|
| Replanteo | $100,37 | $112,00 | $0,00 | $212,37 |
| Cimentación | $584,35 | $168,00 | $115,00 | $867,35 |
| Mampostería | $2.773,05 | $280,00 | $135,00 | $3.188,05 |
| Confinamiento | $1.398,01 | $224,00 | $90,00 | $1.712,01 |
| Enlucido y acabados | $9.262,55 | $168,00 | $70,00 | $9.500,55 |
| **Total** | **$14.118,33** | **$952,00** | **$410,00** | **$15.480,33** |

Los valores iniciales son referencias editables para Ecuador. Pueden variar según proveedor, ciudad, transporte, impuestos y condiciones de obra; deben actualizarse con proformas.

## 5. Pruebas y verificaciones

- Se completaron las **34 acciones**, las **5 etapas** y el **100 %** de avance; el reporte final se generó correctamente.
- Se probó temporalmente una vivienda de **9 × 7 m** y se verificó la actualización del modelo, las medidas interiores y el presupuesto. Al terminar se restauraron los datos guardados de **8 × 5 m**.
- Se comprobó que cambiar entre baldosa y cemento actualiza el presupuesto; luego se restauró el acabado guardado.
- La corrección de la ventana se compiló correctamente con el chequeo de TypeScript y la compilación de producción.
- En el navegador de prueba no fue posible iniciar una sesión WebXR porque no admite VR inmersiva.

## 6. Alcance y consideraciones

- Los precios son referenciales y deben verificarse con proveedores de Ecuador.
- Las cantidades y dimensiones sirven como estimación visual y educativa; no reemplazan planos ni cálculos estructurales.
- Antes de construir, se deben validar distribución, estructura, instalaciones, cantidades, mano de obra, tarifas de alquiler y normativa local con profesionales.
- Los datos del proyecto se guardan en el navegador utilizado y no se sincronizan con un servidor.

## 7. Conclusión

Los avances reúnen la práctica de construcción por etapas, el ingreso y guardado de datos, la edición de materiales y planificación, y una vivienda 3D con dormitorio, baño, zona social, mobiliario, puertas, ventanas, cubierta y opciones de piso. Se incorporaron costos para los elementos representados, estimaciones de presupuesto y duración, controles de navegación y entrada WebXR. La ventana frontal también se reubicó para evitar que una columna estructural invada su abertura.

El sistema facilita revisar visualmente la distribución y consultar estimaciones ajustables. Las cantidades, precios y elementos estructurales deben validarse antes de utilizarlos para una obra.
