# Informe de avances — ObraAR

## Resumen

ObraAR se convirtió de una página HTML aislada en una aplicación web con Vite, TypeScript y Three.js. Incluye una vivienda tridimensional parametrizada, práctica guiada de cinco etapas, distribución interior, costos editables, cálculo de duración y entrada a realidad virtual mediante WebXR.

La práctica completa se verificó con **34 de 34 acciones**, **5 de 5 etapas**, **100 % de avance** y generación del reporte final. La experiencia VR requiere un navegador compatible y un origen seguro; no se probó con un visor físico.

## Aplicación y modelo 3D

- El proyecto tiene estructura de aplicación web: `src/domain/` contiene geometría y catálogo de costos; `src/scene/` contiene la escena; Vite sirve y compila la aplicación.
- El modelo usa dimensiones en metros y permite orbitar, acercar, alejar, centrar y alternar la cubierta.
- La vivienda de referencia mide **8 × 5 m**, tiene **40 m²** de planta y **2,6 m** de altura.
- Incluye dormitorio, baño y zona social abierta, con puertas interiores y principal, ventanas, mobiliario, instalaciones y cubierta.
- Medidas de referencia para 8 × 5 m: dormitorio **3,44 × 2,60 m**; baño **2,40 × 2,40 m**; zona social **25,30 m²**. Puerta principal **0,80 × 2,05 m**; dos puertas interiores **0,70 × 2,05 m**; dos ventanas **1,20 × 1,20 m**.
- El piso admite baldosa cerámica o cemento afinado y pulido. En la prueba descrita abajo se mantuvo el cemento, que era el acabado guardado en el navegador; en una configuración nueva se ofrece baldosa inicialmente.
- El selector de cubierta permite mostrarla u ocultarla para revisar la distribución.

## Costos y duración

El catálogo contiene rubros para los elementos visibles: mampostería, puertas, ventanas, vidrio, instalación, piso, pintura, instalaciones eléctricas y sanitarias, cubierta, cocina, baño y mobiliario. El acabado de piso no seleccionado se excluye del presupuesto. Se pueden editar cantidades, desperdicios y precios; también se pueden editar cuadrilla, jornal, horas de trabajo y alquiler de equipos.

Estimación referencial para 8 × 5 m, grupo de 30 personas y configuración de trabajo actual:

| Acabado del piso | Materiales y servicios | Mano de obra | Alquiler de equipos | Total estimado |
|---|---:|---:|---:|---:|
| Cemento afinado y pulido (acabado guardado durante la prueba) | $14.118,33 | $952,00 | $410,00 | **$15.480,33** |
| Baldosa cerámica (opción alternativa) | $14.715,43 | $952,00 | $410,00 | **$16.077,43** |

Con los parámetros de planificación actuales, la duración estimada es **11,33 días laborables**. Para el acabado de cemento, el presupuesto por etapa es:

| Etapa | Materiales y servicios | Mano de obra | Equipos | Total |
|---|---:|---:|---:|---:|
| Replanteo | $100,37 | $112,00 | $0,00 | $212,37 |
| Cimentación | $584,35 | $168,00 | $115,00 | $867,35 |
| Mampostería | $2.773,05 | $280,00 | $135,00 | $3.188,05 |
| Confinamiento | $1.398,01 | $224,00 | $90,00 | $1.712,01 |
| Enlucido y acabados | $9.262,55 | $168,00 | $70,00 | $9.500,55 |
| **Total** | **$14.118,33** | **$952,00** | **$410,00** | **$15.480,33** |

Los valores iniciales son editables y referenciales para Ecuador; no constituyen una cotización. Pueden variar por ciudad, proveedor, transporte, impuestos, especificaciones y condiciones de obra. Las cantidades se ajustan a las dimensiones mediante reglas geométricas de estimación, no mediante planos constructivos.

## Realidad virtual

- La escena utiliza WebXR y ofrece entrada a una sesión VR inmersiva, con prioridad de compatibilidad para Meta Quest 2/3 y Meta Quest Browser.
- La interfaz informa si el navegador puede iniciar una sesión y muestra un control deshabilitado cuando no hay soporte disponible.
- WebXR necesita HTTPS al conectarse desde un visor por red; `localhost` sirve para probar en el mismo equipo.
- En el navegador usado para esta verificación no hubo soporte de sesión VR. La conexión con un Meta Quest físico queda pendiente de prueba.

## Verificaciones realizadas

- `npm run typecheck` y `npm run build`: correctos.
- Recorrido completo de la práctica: **34/34 acciones**, **5/5 etapas**, **100 %**, **0 observaciones** y reporte final generado. Luego se reinició la práctica para dejarla lista.
- Se probó temporalmente una vivienda de **9 × 7 m**: se actualizaron las cotas de los espacios, el modelo y el presupuesto. Al terminar, se restauraron los datos guardados de **8 × 5 m**.
- Se cambió temporalmente el acabado a baldosa y se comprobó el cambio del presupuesto; al terminar se restauró el acabado concreto guardado en el navegador.
- El navegador de prueba no permitió comprobar una sesión VR real.
- Vite avisa que el bundle JavaScript supera 500 kB sin comprimir (aprox. **646 kB**, **164 kB** comprimido). La compilación finaliza correctamente.

## Alcance y puesta en marcha

La escena es una herramienta visual y educativa; no es un plano aprobado ni un cálculo estructural. Antes de construir, un profesional debe verificar distribución, estructura, instalaciones, cantidades, precios y normativa local. Los precios deben contrastarse con proformas actuales.

Los datos se guardan en el almacenamiento local del navegador y no se sincronizan con un servidor. Para ejecutar la aplicación:

```powershell
npm install
npm run dev
```

En Meta Quest se debe publicar o servir la aplicación bajo HTTPS con un certificado confiable.
