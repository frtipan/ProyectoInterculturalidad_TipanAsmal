    import { createAdditionalCostLines } from "./domain/cost-catalog.ts";
    import {
      createHouseLayout,
      getDefaultWindowPlacements,
      getCatalogQuantity,
      getMaximumBedrooms,
      getMinimumHouseLength,
      getMaximumWindowCount,
      getRecommendedCrew,
      getQuantityScale,
      getStaircaseLayout,
      getUsefulFloorArea,
      isMaterialForSelectedFloor
    } from "./domain/house-layout.ts";

    (function () {
      "use strict";
      const stages = [
        {
          name: "Replanteo", description: "Marca ejes, escuadras y dimensiones de la vivienda antes de iniciar la obra.",
          instruction: "Ubica las esquinas de la planta y verifica que los ejes estén a escuadra según las dimensiones configuradas.", actions: 4,
          materials: [
            { key: "stakes", name: "Estacas de madera", net: 24, amount: 26, requested: 26, unit: "u", waste: 5, unitPrice: 1.5 },
            { key: "battens", name: "Tira de madera para camillas", net: 40, amount: 42, requested: 42, unit: "m", waste: 5, unitPrice: 1.1 },
            { key: "nails", name: "Clavos", net: 1, amount: 1.05, requested: 1.05, unit: "kg", waste: 5, unitPrice: 3.5 },
            { key: "line", name: "Piola o hilo de nylon", net: 200, amount: 210, requested: 210, unit: "m", waste: 5, unitPrice: 0.08 },
            { key: "chalk", name: "Cal o tiza para marcar", net: 10, amount: 10.5, requested: 10.5, unit: "kg", waste: 5, unitPrice: 0.25 }
          ]
        },
        {
          name: "Cimentación", description: "Simula excavación y cimiento corrido bajo los muros de la vivienda.",
          instruction: "Avanza por tramos. La sección de la zanja y el cimiento se muestran como datos didácticos, no como diseño estructural.", actions: 6,
          materials: [
            { key: "excavation", name: "Excavación de zanja", net: 10.50, amount: 10.50, requested: 10.50, unit: "m³", waste: 0, unitPrice: 5.5 },
            { key: "spoil", name: "Retiro de material excavado", net: 10.50, amount: 13.125, requested: 13.125, unit: "m³", waste: 25, unitPrice: 7 },
            { key: "cyclopean", name: "Hormigón ciclópeo", net: 6.72, amount: 6.72, requested: 6.72, unit: "m³", waste: 5, budgetItem: false, budgetNote: "Volumen compuesto; se presupuestan sus materiales por separado." },
            { key: "concrete180", name: "Hormigón f’c 180", net: 4.03, amount: 4.03, requested: 4.03, unit: "m³", waste: 0, budgetItem: false, budgetNote: "Volumen calculado con cemento, arena y ripio incluidos abajo." },
            { key: "stone", name: "Piedra bola / cantera", net: 2.69, amount: 2.959, requested: 2.959, unit: "m³", waste: 10, unitPrice: 25 },
            { key: "cement", name: "Cemento (cimiento)", net: 26.21, amount: 27.52, requested: 28, unit: "sacos", waste: 5, unitPrice: 9.8 },
            { key: "sand", name: "Arena", net: 2.02, amount: 2.121, requested: 2.121, unit: "m³", waste: 5, unitPrice: 20 },
            { key: "gravel", name: "Ripio / grava", net: 3.43, amount: 3.602, requested: 3.602, unit: "m³", waste: 5, unitPrice: 24 },
            { key: "water", name: "Agua", net: 766, amount: 804, requested: 804, unit: "L", waste: 5, unitPrice: 0.003 }
          ]
        },
        {
          name: "Mampostería", description: "Levanta el contorno y las divisiones interiores del dormitorio, el baño y el área social.",
          instruction: "Forma las divisiones interiores y deja los pasos para las puertas. La propuesta incluye un dormitorio, un baño y una zona abierta de sala, comedor y cocina; revisa las cotas del plano y controla aplomo, nivel y juntas.", actions: 10,
          materials: [
            { key: "exterior", name: "Bloque 40 × 20 × 15 cm", net: 709, amount: 745, requested: 745, unit: "u", waste: 5, unitPrice: 1.3 },
            { key: "interior", name: "Bloque 40 × 20 × 10 cm", net: 351, amount: 369, requested: 369, unit: "u", waste: 5, unitPrice: 1.25 },
            { key: "mainDoor", name: "Puerta principal de laurel 0,80 × 2,05 m (materiales)", net: 1, amount: 1, requested: 1, unit: "u", waste: 0, unitPrice: 270.82 },
            { key: "windowFrames", name: "Ventana de aluminio 1,20 × 1,20 m con persiana (materiales)", net: 2, amount: 2, requested: 2, unit: "u", waste: 0, unitPrice: 219.15 },
            { key: "windowGlass", name: "Vidrio incoloro 4 mm para ventanas", net: 2.88, amount: 2.88, requested: 2.88, unit: "m²", waste: 0, unitPrice: 25.19 },
            { key: "mortar", name: "Mortero de pega 1 : 4", net: 1.31, amount: 1.50, requested: 1.50, unit: "m³", waste: 15, budgetItem: false, budgetNote: "Se presupuesta con cemento, arena y agua incluidos abajo." },
            { key: "cement", name: "Cemento (mortero de pega)", net: 9.66, amount: 11.11, requested: 12, unit: "sacos", waste: 15, unitPrice: 9.8 },
            { key: "sand", name: "Arena", net: 1.37, amount: 1.576, requested: 1.576, unit: "m³", waste: 15, unitPrice: 20 },
            { key: "water", name: "Agua", net: 365, amount: 420, requested: 420, unit: "L", waste: 15, unitPrice: 0.003 }
          ]
        },
        {
          name: "Confinamiento", description: "Practica los elementos de hormigón armado que confinan la mampostería.",
          instruction: "Completa sobrecimiento, 16 columnas, viga de amarre y dinteles según la geometría didáctica.", actions: 8,
          materials: [
            { key: "concrete210", name: "Hormigón f’c 210", net: 4.103, amount: 4.308, requested: 4.308, unit: "m³", waste: 5, budgetItem: false, budgetNote: "Volumen compuesto; sus materiales se presupuestan por separado." },
            { key: "cement", name: "Cemento (hormigón armado)", net: 30.77, amount: 32.31, requested: 33, unit: "sacos", waste: 5, unitPrice: 9.8 },
            { key: "sand", name: "Arena", net: 2.05, amount: 2.153, requested: 2.153, unit: "m³", waste: 5, unitPrice: 20 },
            { key: "gravel", name: "Ripio / grava", net: 3.28, amount: 3.444, requested: 3.444, unit: "m³", waste: 5, unitPrice: 24 },
            { key: "water", name: "Agua", net: 780, amount: 819, requested: 819, unit: "L", waste: 5, unitPrice: 0.003 },
            { key: "bars10", name: "Varilla Ø 10 mm (barras de 12 m)", net: 49.3, amount: 52, requested: 52, unit: "barras", waste: 5, unitPrice: 9.2 },
            { key: "bars8", name: "Varilla Ø 8 mm (barras de 12 m)", net: 40, amount: 42, requested: 42, unit: "barras", waste: 5, unitPrice: 6 },
            { key: "steel10", name: "Peso de acero Ø 10 mm", net: 364.9, amount: 383.1, requested: 383.1, unit: "kg", waste: 5, budgetItem: false, budgetNote: "Equivalencia en kg de las barras presupuestadas arriba." },
            { key: "steel8", name: "Peso de acero Ø 8 mm", net: 189.4, amount: 198.9, requested: 198.9, unit: "kg", waste: 5, budgetItem: false, budgetNote: "Equivalencia en kg de las barras presupuestadas arriba." },
            { key: "tieWire", name: "Alambre de amarre", net: 11.1, amount: 11.1, requested: 11.1, unit: "kg", waste: 0, unitPrice: 2.5 },
            { key: "formwork", name: "Encofrado (superficie de contacto)", net: 69.4, amount: 69.4, requested: 69.4, unit: "m²", waste: 0, budgetItem: false, budgetNote: "Superficie reutilizable; se presupuesta la madera necesaria abajo." },
            { key: "boards", name: "Tablero equivalente a comprar", net: 17.4, amount: 17.4, requested: 17.4, unit: "m²", waste: 0, unitPrice: 18 }
          ]
        },
        {
          name: "Cubierta y acabados", description: "Construye la cubierta, termina pisos, muros e instalaciones de la vivienda.",
          instruction: "Completa la losa e impermeabilización de la cubierta, aplica el acabado de piso elegido y termina muros e instalaciones. El costo de la cubierta forma parte de esta etapa y del presupuesto total. Las dimensiones estructurales son didácticas y deben ser revisadas por un profesional.", actions: 6,
          materials: [
            { key: "plasterArea", name: "Superficie de enlucido", net: 189.24, amount: 189.24, requested: 189.24, unit: "m²", waste: 0, budgetItem: false, budgetNote: "Área calculada; no se cobra como material." },
            { key: "plasterMortar", name: "Mortero 1 : 4", net: 2.839, amount: 3.264, requested: 3.264, unit: "m³", waste: 15, budgetItem: false, budgetNote: "Se presupuesta con cemento, arena y agua incluidos abajo." },
            { key: "cement", name: "Cemento (enlucido)", net: 21.01, amount: 24.16, requested: 25, unit: "sacos", waste: 15, unitPrice: 9.8 },
            { key: "sand", name: "Arena fina", net: 2.98, amount: 3.427, requested: 3.427, unit: "m³", waste: 15, unitPrice: 22 },
            { key: "water", name: "Agua", net: 795, amount: 914, requested: 914, unit: "L", waste: 15, unitPrice: 0.003 }
          ]
        }
      ];
      const additionalCostLines = createAdditionalCostLines();
      additionalCostLines.forEach(function (entry) {
        stages[entry.stageIndex].materials.push(entry.material);
      });
      const defaultProject = {
        name: "Vivienda 01", length: 8, width: 5, height: 2.6, floors: 1, bedrooms: 1, windowsPerFloor: 2,
        windowPlacements: getDefaultWindowPlacements({ length: 8, windowsPerFloor: 2 }),
        groupSize: 3, includeFurnishings: true
      };
      const project = Object.assign({}, defaultProject);
      let selectedWindowIndex = 0;
      let floorFinish = "tile";
      let exteriorPaintColor = "#f0ede3";
      let interiorPaintColor = "#e7d8bd";
      const paintColorNames = {
        "#f0ede3": "Blanco cálido",
        "#e7d8bd": "Beige claro",
        "#dce8df": "Verde suave"
      };
      const equipmentReferences = [
        "Sin alquiler: herramientas manuales de la cuadrilla.",
        "Concretera 2 días × $45 + plancha compactadora 1 día × $25.",
        "Concretera 3 días × $45.",
        "Concretera 2 días × $45.",
        "Concretera 1 día × $45 + escalera telescópica 1 día × $25."
      ];
      const defaultEquipmentCosts = [0, 115, 135, 90, 70];
      const defaultPlanning = {
        dailyWage: 28,
        stages: stages.map(function (_, index) {
          return {
            workers: getRecommendedCrew(defaultProject),
            personHoursPerAction: 8,
            hoursPerDay: 8,
            equipmentCost: defaultEquipmentCosts[index]
          };
        })
      };
      const planning = {
        dailyWage: defaultPlanning.dailyWage,
        stages: defaultPlanning.stages.map(function (item) { return Object.assign({}, item); })
      };
      const defaultMaterials = stages.map(function (stage) {
        return stage.materials.map(function (material) { return Object.assign({}, material); });
      });
      const introducedMaterialDefaults = [
        { stageIndex: 2, key: "mainDoor" },
        { stageIndex: 2, key: "windowFrames" },
        { stageIndex: 2, key: "windowGlass" }
      ].concat(additionalCostLines.map(function (entry) {
        return { stageIndex: entry.stageIndex, key: entry.material.key };
      }));
      const storageKey = "obraar-project-v1";
      const configurationVersion = 10;
      const optionalFurnishingKeys = new Set(["sofa", "coffeeTable", "diningSet", "bedSet", "wardrobe", "refrigerator"]);
      const state = {
        active: 0,
        progress: stages.map(function () { return 0; }),
        consumed: {},
        errors: 0
      };
      const canvas = document.getElementById("houseCanvas");
      const ctx = canvas.getContext("2d");
      const stagebar = document.getElementById("stagebar");
      const actionButton = document.getElementById("actionButton");
      const feedback = document.getElementById("feedback");
      const modeToggle = document.getElementById("modeToggle");
      const reportModal = document.getElementById("reportModal");
      const projectStatus = document.getElementById("projectStatus");
      const materialStatus = document.getElementById("materialStatus");
      const planningStatus = document.getElementById("planningStatus");
      const materialDrafts = [];
      let nextMaterialId = 1;
      let editorStageIndex = 0;
      let quantityActive = 0;
      const viewState = { rotation: 0, zoom: 1, panX: 0, panY: 0, pointerId: null, lastX: 0, lastY: 0 };
      let recalculateQuantitiesOnLoad = true;

      function currentStage() { return stages[state.active]; }
      function stageRatio(index) { return state.progress[index] / stages[index].actions; }
      function isEvaluation() { return document.body.classList.contains("evaluation"); }
      function consumptionId(stageIndex, material) { return stageIndex + ":" + material.key; }
      function reportMaterialId(material) { return material.key + ":" + material.unit; }
      function createMaterialKey() {
        let key;
        do {
          key = "custom-" + Date.now() + "-" + nextMaterialId++;
        } while (stages.some(function (stage) {
          return stage.materials.some(function (material) { return material.key === key; });
        }));
        return key;
      }
      function formatNumber(value) {
        return new Intl.NumberFormat("es-EC", { maximumFractionDigits: 2 }).format(value);
      }

      function formatMoney(value) {
        return new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(value);
      }

      function describePaintColor(color) {
        return paintColorNames[color.toLowerCase()] || color.toUpperCase();
      }

      function roundMoney(value) {
        return Math.round((value + Number.EPSILON) * 100) / 100;
      }

      function formatQuantity(value, unit) {
        const precision = ["u", "barras", "juego", "saco", "sacos"].includes(unit) ? 0 : unit === "m³" ? 3 : 2;
        return new Intl.NumberFormat("es-EC", { maximumFractionDigits: precision }).format(value);
      }

      function getInteriorLayout() {
        return createHouseLayout(project);
      }

      function updateLayoutSpecs() {
        const layout = getInteriorLayout();
        const bathroom = layout.bathroom;
        const staircase = project.floors > 1
          ? getStaircaseLayout(project.height, layout.social.width, layout.social.depth)
          : undefined;
        const totalArea = getUsefulFloorArea(project);
        const finishName = floorFinish === "tile" ? "baldosa cerámica" : "cemento afinado y pulido";
        document.getElementById("houseDimensions").textContent =
          "Vivienda: " + formatNumber(project.length) + " × " + formatNumber(project.width) +
          " m por planta · " + project.floors + (project.floors === 1 ? " piso" : " pisos") +
          " · área útil aproximada: " + formatNumber(totalArea) + " m² · altura total: " + formatNumber(project.height * project.floors) +
          " m · altura por piso: " + formatNumber(project.height) +
          " m. Dormitorios: " + project.bedrooms + " por piso (" + project.bedrooms * project.floors +
          " en total). Piso: " + finishName + ". Pintura exterior: " + describePaintColor(exteriorPaintColor) +
          "; interior: " + describePaintColor(interiorPaintColor) +
          ". Puerta principal: " +
          formatNumber(layout.mainDoorWidth) + " × " + formatNumber(layout.doorHeight) +
          " m. Ventanas: " + project.windowsPerFloor + " por piso (" + project.windowsPerFloor * project.floors +
          " en total), de " + formatNumber(layout.windowWidth) + " × " + formatNumber(layout.windowHeight) +
          " m. Puertas interiores: " + formatNumber(layout.interiorDoorWidth) +
          " × " + formatNumber(layout.doorHeight) + " m (" +
          ((project.bedrooms + 1) * project.floors) + " en total).";
        const bedroomDetails = layout.bedrooms.map(function (bedroom, index) {
          return '<div class="layout-room"><strong>Dormitorio ' + (index + 1) + ' · cama y armario</strong><span>' +
            formatNumber(bedroom.width) + " × " + formatNumber(bedroom.depth) + " m · " +
            formatNumber(bedroom.area) + " m² por piso</span></div>";
        }).join("");
        document.getElementById("houseLayoutDetails").innerHTML = bedroomDetails +
          '<div class="layout-room"><strong>Baño · ducha, inodoro y lavamanos</strong><span>' +
          formatNumber(bathroom.width) + " × " + formatNumber(bathroom.depth) + " m · " +
          formatNumber(bathroom.area) + " m² por piso</span></div>" +
          '<div class="layout-room"><strong>Área social abierta</strong><span>Sala, comedor, cocina y circulación · ' +
          formatNumber(layout.social.area) + " m² por piso</span></div>" +
          (staircase
            ? '<div class="layout-room"><strong>Grada en U · dos tramos</strong><span>' +
              staircase.stepsPerFlight * 2 + " contrahuellas · altura " +
              formatNumber(staircase.riserHeight) + " m · huella " +
              formatNumber(staircase.treadDepth) + " m · descanso " +
              formatNumber(staircase.landingDepth) + " m</span></div>"
            : "");
      }

      function drawFloorTiles(length, depth, point) {
        const step = Math.max(length, depth) > 24 ? 2 : 1;
        ctx.save();
        ctx.strokeStyle = "rgba(132, 119, 101, .22)";
        ctx.lineWidth = .7;
        ctx.beginPath();
        for (let x = step; x < length; x += step) {
          const start = point(x, 0, 1.5);
          const end = point(x, depth, 1.5);
          ctx.moveTo(start[0], start[1]);
          ctx.lineTo(end[0], end[1]);
        }
        for (let y = step; y < depth; y += step) {
          const start = point(0, y, 1.5);
          const end = point(length, y, 1.5);
          ctx.moveTo(start[0], start[1]);
          ctx.lineTo(end[0], end[1]);
        }
        ctx.stroke();
        ctx.restore();
      }

      function drawRoomLabel(title, detail, x, y, scale, point) {
        const position = point(x, y, 9);
        const titleSize = Math.max(8, 9 * scale);
        const detailSize = Math.max(7, 8 * scale);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "700 " + titleSize + "px system-ui";
        const titleWidth = ctx.measureText(title).width;
        ctx.font = "500 " + detailSize + "px system-ui";
        const detailWidth = ctx.measureText(detail).width;
        const boxWidth = Math.max(titleWidth, detailWidth) + 12;
        const boxHeight = titleSize + detailSize + 10;
        ctx.fillStyle = "rgba(255, 255, 255, .86)";
        ctx.strokeStyle = "rgba(116, 132, 117, .55)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(position[0] - boxWidth / 2, position[1] - boxHeight / 2, boxWidth, boxHeight, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#35483a";
        ctx.font = "700 " + titleSize + "px system-ui";
        ctx.fillText(title, position[0], position[1] - detailSize * .45);
        ctx.fillStyle = "#59665b";
        ctx.font = "500 " + detailSize + "px system-ui";
        ctx.fillText(detail, position[0], position[1] + titleSize * .55);
        ctx.restore();
      }

      function drawInteriorFurnishings(layout, scale, point, polygon) {
        function floorRect(x, y, width, depth, fill, stroke) {
          polygon([
            [x, y, 3], [x + width, y, 3],
            [x + width, y + depth, 3], [x, y + depth, 3]
          ], fill, stroke);
        }
        const bedroom = layout.bedroom;
        const bathroom = layout.bathroom;
        const bedWidth = Math.min(1.45, bedroom.width * .55);
        const bedDepth = Math.min(1.95, bedroom.depth * .62);
        const bedX = bedroom.width * .08;
        const bedY = bedroom.depth * .08;
        floorRect(bedX, bedY, bedWidth, bedDepth, "#c8a9a0", "#8e7770");
        floorRect(bedX + bedWidth * .08, bedY + bedDepth * .08, bedWidth * .84, bedDepth * .2, "#f5eee3", "#c5b9a8");
        floorRect(bedX + bedWidth * .1, bedY + bedDepth * .34, bedWidth * .8, bedDepth * .58, "#d5b9af", "#ad9187");

        const bathY = bedroom.depth;
        floorRect(bathroom.width * .08, bathY + bathroom.depth * .08,
          bathroom.width * .36, bathroom.depth * .3, "#c5dedc", "#809d99");
        floorRect(bathroom.width * .62, bathY + bathroom.depth * .14,
          bathroom.width * .25, bathroom.depth * .17, "#f8f7f2", "#a9aaa2");
        floorRect(bathroom.width * .12, bathY + bathroom.depth * .72,
          bathroom.width * .34, bathroom.depth * .12, "#f8f7f2", "#a9aaa2");
        const doorWidth = layout.interiorDoorWidth;
        const bedroomDoorCenter = bedroom.depth * .68;
        floorRect(bedroom.width - Math.min(.55, bedroom.width * .2),
          bedroomDoorCenter - doorWidth / 2, Math.min(.55, bedroom.width * .2), .045, "#9d704b", "#76543a");
        const bathroomDoorCenter = bedroom.depth + bathroom.depth * .56;
        floorRect(bathroom.width - Math.min(.55, bathroom.width * .25),
          bathroomDoorCenter - doorWidth / 2, Math.min(.55, bathroom.width * .25), .045, "#9d704b", "#76543a");

        const socialWidth = Math.max(0, project.length - bedroom.width);
        floorRect(bedroom.width + socialWidth * .57, project.width * .12,
          Math.min(1.65, socialWidth * .34), Math.min(.78, project.width * .15), "#9eafa0", "#697d6d");
        floorRect(bedroom.width + socialWidth * .13, project.width * .43,
          Math.min(1.15, socialWidth * .26), Math.min(.75, project.width * .14), "#b58f6e", "#836b52");
        floorRect(project.length - Math.min(2.1, project.length * .27),
          project.width - Math.min(.65, project.width * .12),
          Math.min(2.1, project.length * .27), Math.min(.65, project.width * .12), "#b99570", "#816c53");

        drawRoomLabel("DORMITORIO",
          formatNumber(bedroom.width) + " × " + formatNumber(bedroom.depth) + " m",
          bedroom.width * .5, bedroom.depth * .78, scale, point);
        drawRoomLabel("BAÑO",
          formatNumber(bathroom.width) + " × " + formatNumber(bathroom.depth) + " m",
          bathroom.width * .52, bathY + bathroom.depth * .84, scale, point);
        drawRoomLabel("ÁREA SOCIAL",
          "sala · comedor · cocina",
          bedroom.width + socialWidth * .54, project.width * .58, scale, point);
      }

      function parseWaste(value, fallback) {
        const parsed = typeof value === "number" ? value : Number.parseFloat(String(value).replace(",", "."));
        return Number.isFinite(parsed) && parsed >= 0 && parsed <= 100 ? parsed : fallback;
      }

      function calculateMaterialQuantities(net, waste, unit) {
        const rawAmount = net * (1 + waste / 100);
        if (["u", "barras", "juego", "saco", "sacos"].includes(unit)) {
          const wholeUnits = Math.ceil(rawAmount - Number.EPSILON);
          return { amount: wholeUnits, requested: wholeUnits };
        }
        const amountPrecision = unit === "m³" ? 3 : unit === "L" ? 0 : 2;
        const factor = Math.pow(10, amountPrecision);
        const amount = Math.round((rawAmount + Number.EPSILON) * factor) / factor;
        const requested = unit === "u" || unit === "barras" || unit === "sacos"
          ? Math.ceil(rawAmount - Number.EPSILON)
          : amount;
        return { amount: amount, requested: requested };
      }

      function escapeHtml(value) {
        return String(value).replace(/[&<>"']/g, function (character) {
          return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
        });
      }

      function updateProjectDisplay() {
        document.getElementById("projectName").value = project.name;
        document.getElementById("projectLength").value = project.length;
        document.getElementById("projectWidth").value = project.width;
        document.getElementById("projectHeight").value = project.height;
        document.getElementById("projectFloors").value = project.floors;
        document.getElementById("projectBedrooms").value = project.bedrooms;
        document.getElementById("projectWindows").value = project.windowsPerFloor;
        updateWindowPlacementControls();
        updateMinimumLengthHelp();
        document.getElementById("groupSize").value = project.groupSize;
        document.getElementById("floorFinish").value = floorFinish;
        document.getElementById("includeFurnishings").checked = project.includeFurnishings;
        document.getElementById("exteriorPaintColor").value = exteriorPaintColor;
        document.getElementById("interiorPaintColor").value = interiorPaintColor;
        document.title = project.name + " | ObraAR";
        updateLayoutSpecs();
      }

      function resizeWindowPlacements(placements, dimensions) {
        const defaults = getDefaultWindowPlacements({
          length: dimensions.length,
          windowsPerFloor: dimensions.windowsPerFloor
        });
        const values = Array.isArray(placements) ? placements : [];
        const candidates = defaults.map(function (fallback, index) {
          const placement = values[index];
          const validWall = placement && ["front", "back", "left", "right"].indexOf(placement.wall) !== -1;
          return validWall && Number.isFinite(placement.position) && placement.position >= 0 && placement.position <= 1
            ? { wall: placement.wall, position: placement.position }
            : fallback;
        });
        return createHouseLayout(Object.assign({}, dimensions, {
          windowPlacements: candidates
        })).windowPlacements;
      }

      function updateWindowPlacementControls() {
        const selector = document.getElementById("windowToEdit");
        const button = document.getElementById("editWindowPlacement");
        const placements = Array.isArray(project.windowPlacements) ? project.windowPlacements : [];
        selector.replaceChildren();
        placements.forEach(function (_, index) {
          const option = document.createElement("option");
          option.value = String(index);
          option.textContent = "Ventana " + (index + 1);
          selector.appendChild(option);
        });
        if (placements.length) {
          selectedWindowIndex = Math.min(selectedWindowIndex, placements.length - 1);
          selector.value = String(selectedWindowIndex);
          updateWindowPlacementForm();
        } else {
          selectedWindowIndex = 0;
        }
        updateWindowPlacementControlAvailability();
      }

      function updateWindowPlacementForm() {
        const placement = project.windowPlacements[selectedWindowIndex];
        if (!placement) return;
        document.getElementById("windowPlacementWall").value = placement.wall;
        const presets = [30, 50, 70];
        const nearestPreset = presets.reduce(function (nearest, preset) {
          return Math.abs(preset / 100 - placement.position) < Math.abs(nearest / 100 - placement.position)
            ? preset
            : nearest;
        }, presets[0]);
        document.getElementById("windowPlacementPosition").value = String(nearestPreset);
      }

      function updateWindowPlacementControlAvailability() {
        const hasPendingDimensions = Number(document.getElementById("projectLength").value) !== project.length ||
          Number(document.getElementById("projectWidth").value) !== project.width ||
          Number(document.getElementById("projectHeight").value) !== project.height ||
          Number(document.getElementById("projectFloors").value) !== project.floors ||
          Number(document.getElementById("projectBedrooms").value) !== project.bedrooms ||
          Number(document.getElementById("projectWindows").value) !== project.windowsPerFloor;
        const hasWindows = project.windowPlacements.length > 0;
        const disabled = !hasWindows || hasPendingDimensions;
        [
          "windowToEdit",
          "autoPlacementToggle",
          "modelPlacementToggle",
          "editWindowPlacement",
          "autoPlaceWindows",
          "manualPlacementToggle",
          "applyWindowPlacement",
          "windowPlacementWall",
          "windowPlacementPosition"
        ].forEach(function (id) {
          document.getElementById(id).disabled = disabled;
        });
        if (disabled) {
          ["autoPlacementToggle", "modelPlacementToggle", "manualPlacementToggle"].forEach(function (id) {
            const button = document.getElementById(id);
            button.setAttribute("aria-expanded", "false");
            document.getElementById(button.getAttribute("aria-controls")).hidden = true;
          });
        }
        if (hasPendingDimensions) {
          document.getElementById("windowPlacementHelp").textContent = "Guarda los datos del proyecto para aplicar los cambios antes de colocar las ventanas.";
          window.dispatchEvent(new Event("obraar:cancel-window-placement"));
        } else if (!hasWindows) {
          document.getElementById("windowPlacementHelp").textContent = "Elige al menos una ventana por piso para habilitar estas opciones.";
        } else {
          document.getElementById("windowPlacementHelp").textContent = "Para colocar una ventana tú mismo, selecciónala arriba y haz clic en una pared visible del modelo 3D. No hagas clic en el suelo ni en el techo.";
        }
      }

      function updateMinimumLengthHelp() {
        const bedrooms = Number(document.getElementById("projectBedrooms").value);
        const floors = Number(document.getElementById("projectFloors").value);
        const length = Number(document.getElementById("projectLength").value);
        const maximumBedrooms = getMaximumBedrooms(length, floors);
        const validBedroomCount = Number.isInteger(bedrooms) && bedrooms >= 1 && bedrooms <= 6 ? bedrooms : 1;
        const minimum = getMinimumHouseLength(validBedroomCount, floors);
        const lengthInput = document.getElementById("projectLength");
        lengthInput.min = minimum;
        Array.from(document.getElementById("projectBedrooms").options).forEach(function (option) {
          option.disabled = Number(option.value) > maximumBedrooms;
        });
        const validLength = Number.isFinite(length) && length >= 6 && length <= 30;
        const maximumWindows = validLength ? getMaximumWindowCount(length) : 8;
        const windowsSelect = document.getElementById("projectWindows");
        Array.from(windowsSelect.options).forEach(function (option) {
          option.disabled = Number(option.value) > maximumWindows;
        });
        if (validLength && Number(windowsSelect.value) > maximumWindows) {
          windowsSelect.value = String(maximumWindows);
        }
        document.getElementById("windowHelp").textContent = validLength
          ? maximumWindows === 0
            ? "No caben ventanas con este largo. Aumenta el largo de la casa."
            : "Puedes elegir de 0 a " + maximumWindows + (maximumWindows === 1 ? " ventana por piso." : " ventanas por piso.") +
              " Seleccionaste " + windowsSelect.value +
              (Number(windowsSelect.value) === 1 ? " ventana por piso. Guarda los datos para actualizar el modelo." : " ventanas por piso. Guarda los datos para actualizar el modelo.")
          : "Ingresa un largo válido para calcular cuántas ventanas caben.";
        document.getElementById("lengthHelp").textContent =
          "Para " + bedrooms + (bedrooms === 1 ? " dormitorio" : " dormitorios") +
          ", el largo mínimo es " + formatNumber(minimum) + " m.";
        document.getElementById("bedroomHelp").textContent =
          (bedrooms > maximumBedrooms
            ? "Largo insuficiente: con " + formatNumber(length) + " m caben hasta " + maximumBedrooms +
              (maximumBedrooms === 1 ? " dormitorio." : " dormitorios.") + " Aumenta el largo o reduce la cantidad."
            : bedrooms + (bedrooms === 1 ? " dormitorio por piso" : " dormitorios por piso") +
              " · " + bedrooms * floors + " en total para " + floors +
              (floors === 1 ? " piso." : " pisos.") +
              " Con estas medidas caben hasta " + maximumBedrooms +
              (maximumBedrooms === 1 ? " dormitorio por piso." : " dormitorios por piso."));
        updateWindowPlacementControlAvailability();
      }

      function isBudgetMaterial(material) {
        return material.budgetItem !== false && isSelectedMaterial(material);
      }

      function isSelectedMaterial(material) {
        if (!project.includeFurnishings && optionalFurnishingKeys.has(material.key)) return false;
        return isMaterialForSelectedFloor(material, floorFinish);
      }

      function syncProjectQuantities(updateStructuralMaterials) {
        const dimensions = {
          length: project.length,
          width: project.width,
          height: project.height,
          floors: project.floors,
          bedrooms: project.bedrooms,
          windowsPerFloor: project.windowsPerFloor,
          windowPlacements: project.windowPlacements,
          includeFurnishings: project.includeFurnishings
        };
        stages.forEach(function (stage, stageIndex) {
          stage.materials.forEach(function (material) {
            let net = getCatalogQuantity(material.key, dimensions);
            if (net === undefined && updateStructuralMaterials) {
              const scale = getQuantityScale(stageIndex, material.key, dimensions);
              const baseline = defaultMaterials[stageIndex].find(function (item) { return item.key === material.key; });
              if (scale !== undefined && baseline) net = baseline.net * scale;
            }
            if (!Number.isFinite(net)) return;
            const quantities = calculateMaterialQuantities(net, parseWaste(material.waste, 0), material.unit);
            material.net = net;
            material.amount = quantities.amount;
            material.requested = quantities.requested;
          });
          materialDrafts[stageIndex] = null;
        });
        const layout = getInteriorLayout();
        const mainDoor = stages[2].materials.find(function (material) { return material.key === "mainDoor"; });
        const windows = stages[2].materials.find(function (material) { return material.key === "windowFrames"; });
        const interiorDoor = stages[2].materials.find(function (material) { return material.key === "interiorDoors"; });
        const totalWindows = project.windowsPerFloor * project.floors;
        if (windows) windows.name = "Ventanas de aluminio (" + totalWindows +
          (totalWindows === 1 ? " unidad): " : " unidades): ") + formatNumber(layout.windowWidth) + " × " +
          formatNumber(layout.windowHeight) + " m (materiales)";
        if (mainDoor) mainDoor.name = "Puerta principal de laurel (1 unidad)" +
          " " + formatNumber(layout.mainDoorWidth) + " × " + formatNumber(layout.doorHeight) + " m (materiales)";
        if (interiorDoor) interiorDoor.name = "Puertas interiores (" + ((project.bedrooms + 1) * project.floors) +
          " unidades) " + formatNumber(layout.interiorDoorWidth) + " × " + formatNumber(layout.doorHeight) + " m";
      }

      function loadConfiguration() {
        try {
          const stored = localStorage.getItem(storageKey);
          if (!stored) return;
          const saved = JSON.parse(stored);
          const savedVersion = Number.isInteger(saved.version) ? saved.version : 1;
          recalculateQuantitiesOnLoad = savedVersion < configurationVersion;
          if (saved.floorFinish === "tile" || saved.floorFinish === "concrete") floorFinish = saved.floorFinish;
          const legacyPaint = typeof saved.paintColor === "string" && /^#[0-9a-f]{6}$/i.test(saved.paintColor)
            ? saved.paintColor
            : null;
          exteriorPaintColor = typeof saved.exteriorPaintColor === "string" && /^#[0-9a-f]{6}$/i.test(saved.exteriorPaintColor)
            ? saved.exteriorPaintColor
            : legacyPaint || exteriorPaintColor;
          interiorPaintColor = typeof saved.interiorPaintColor === "string" && /^#[0-9a-f]{6}$/i.test(saved.interiorPaintColor)
            ? saved.interiorPaintColor
            : legacyPaint || interiorPaintColor;
          if (saved.project && typeof saved.project.name === "string" &&
              saved.project.name.length <= 60 &&
              Number.isFinite(saved.project.length) && saved.project.length >= 6 && saved.project.length <= 30 &&
              Number.isFinite(saved.project.width) && saved.project.width >= 5 && saved.project.width <= 24 &&
              Number.isFinite(saved.project.height) && saved.project.height >= 2.4 && saved.project.height <= 4 &&
              Number.isInteger(saved.project.groupSize) && saved.project.groupSize >= 1 && saved.project.groupSize <= 30) {
            const bedrooms = Number.isInteger(saved.project.bedrooms) ? saved.project.bedrooms : 1;
            const floors = Number.isInteger(saved.project.floors) ? saved.project.floors : 1;
            const windowsPerFloor = Number.isInteger(saved.project.windowsPerFloor) &&
              saved.project.windowsPerFloor >= 0 &&
              saved.project.windowsPerFloor <= getMaximumWindowCount(saved.project.length)
              ? saved.project.windowsPerFloor
              : Math.min(defaultProject.windowsPerFloor, getMaximumWindowCount(saved.project.length));
            const groupSize = savedVersion < configurationVersion && saved.project.groupSize === 30
              ? defaultProject.groupSize
              : Math.min(8, saved.project.groupSize);
            if (bedrooms >= 1 && bedrooms <= getMaximumBedrooms(saved.project.length, floors) && floors >= 1 && floors <= 2 &&
                saved.project.length >= getMinimumHouseLength(bedrooms, floors)) {
              Object.assign(project, saved.project, {
                bedrooms: bedrooms,
                floors: floors,
                windowsPerFloor: windowsPerFloor,
                windowPlacements: resizeWindowPlacements(saved.project.windowPlacements, {
                  length: saved.project.length,
                  width: saved.project.width,
                  height: saved.project.height,
                  floors: floors,
                  bedrooms: bedrooms,
                  windowsPerFloor: windowsPerFloor
                }),
                groupSize: groupSize,
                includeFurnishings: typeof saved.project.includeFurnishings === "boolean"
                  ? saved.project.includeFurnishings
                  : true
              });
            }
          }
          if (saved.planning && Number.isFinite(saved.planning.dailyWage) &&
              saved.planning.dailyWage >= 0 && saved.planning.dailyWage <= 1000000 &&
              Array.isArray(saved.planning.stages)) {
            planning.dailyWage = savedVersion < 2 && saved.planning.dailyWage === 0
              ? defaultPlanning.dailyWage
              : saved.planning.dailyWage;
            saved.planning.stages.forEach(function (item, index) {
              if (!item || !planning.stages[index]) return;
              if (Number.isInteger(item.workers) && item.workers >= 1 && item.workers <= 200) planning.stages[index].workers = item.workers;
              if (Number.isFinite(item.personHoursPerAction) && item.personHoursPerAction > 0 && item.personHoursPerAction <= 200) {
                planning.stages[index].personHoursPerAction = item.personHoursPerAction;
              }
              if (Number.isFinite(item.hoursPerDay) && item.hoursPerDay > 0 && item.hoursPerDay <= 24) planning.stages[index].hoursPerDay = item.hoursPerDay;
              if (Number.isFinite(item.equipmentCost) && item.equipmentCost >= 0 && item.equipmentCost <= 1000000000) {
                planning.stages[index].equipmentCost = savedVersion < configurationVersion && item.equipmentCost === 0
                  ? defaultPlanning.stages[index].equipmentCost
                  : item.equipmentCost;
              }
            });
          }
          if (Array.isArray(saved.materials)) {
            saved.materials.forEach(function (materials, stageIndex) {
              if (!Array.isArray(materials) || !stages[stageIndex]) return;
              const loadedMaterials = materials.filter(function (material) {
                return material && typeof material.key === "string" && typeof material.name === "string" &&
                  typeof material.unit === "string" && Number.isFinite(material.amount) && material.amount >= 0;
              }).map(function (material) {
                const defaultMaterial = defaultMaterials[stageIndex].find(function (item) { return item.key === material.key; });
                const fallbackWaste = defaultMaterial ? parseWaste(defaultMaterial.waste, 0) : 0;
                const waste = savedVersion < 2 && defaultMaterial
                  ? fallbackWaste
                  : parseWaste(material.waste, fallbackWaste);
                const net = Number.isFinite(material.net) && material.net >= 0
                  ? material.net
                  : material.amount;
                const quantities = calculateMaterialQuantities(net, waste, material.unit);
                const storedPrice = Number.isFinite(material.unitPrice) && material.unitPrice >= 0 ? material.unitPrice : null;
                return Object.assign({}, material, {
                  net: net,
                  amount: quantities.amount,
                  requested: quantities.requested,
                  waste: waste,
                  reference: typeof material.reference === "string" ? material.reference : "",
                  budgetItem: typeof material.budgetItem === "boolean"
                    ? material.budgetItem
                    : defaultMaterial ? defaultMaterial.budgetItem !== false : true,
                  budgetNote: material.budgetNote || (defaultMaterial && defaultMaterial.budgetNote) || "",
                  unitPrice: savedVersion < 2 && defaultMaterial
                    ? storedPrice && storedPrice > 0 ? storedPrice : Number(defaultMaterial.unitPrice) || 0
                    : storedPrice === null ? Number(defaultMaterial && defaultMaterial.unitPrice) || 0 : storedPrice
                });
              });
              if (savedVersion < configurationVersion) {
                introducedMaterialDefaults.forEach(function (entry) {
                  if (entry.stageIndex !== stageIndex || loadedMaterials.some(function (material) { return material.key === entry.key; })) return;
                  const defaultMaterial = defaultMaterials[stageIndex].find(function (material) { return material.key === entry.key; });
                  if (defaultMaterial) loadedMaterials.push(Object.assign({}, defaultMaterial));
                });
              }
              stages[stageIndex].materials = loadedMaterials;
            });
          }
        } catch (error) {
          console.error("No se pudo cargar la configuración local de ObraAR.", error);
          projectStatus.textContent = "No se pudieron cargar los datos guardados; se usan los valores iniciales.";
        }
      }

      function saveConfiguration(statusElement, successMessage) {
        try {
          localStorage.setItem(storageKey, JSON.stringify({
            version: configurationVersion,
            project: project,
            floorFinish: floorFinish,
            paintColor: exteriorPaintColor,
            exteriorPaintColor: exteriorPaintColor,
            interiorPaintColor: interiorPaintColor,
            materials: stages.map(function (stage) { return stage.materials; }),
            planning: planning
          }));
          statusElement.textContent = successMessage;
          return true;
        } catch (error) {
          console.error("No se pudo guardar la configuración local de ObraAR.", error);
          statusElement.textContent = "No se pudo guardar en este navegador. Revisa sus permisos de almacenamiento.";
          return false;
        }
      }

      function aggregateMaterials() {
        const totals = {};
        stages.forEach(function (stage, stageIndex) {
          currentStageMaterials(stageIndex).forEach(function (material) {
            if (!isBudgetMaterial(material)) return;
            const id = material.key + ":" + material.unit;
            if (!totals[id]) totals[id] = { name: material.name, amount: 0, unit: material.unit };
            totals[id].amount += material.requested;
          });
        });
        return Object.keys(totals).map(function (id) { return totals[id]; });
      }

      function currentStageMaterials(stageIndex) {
        const stage = stages[stageIndex];
        const drafts = materialDrafts[stageIndex];
        if (!drafts) return stage.materials;
        const informative = stage.materials.filter(function (material) { return material.budgetItem === false; });
        const updated = drafts.map(function (draft) {
          const previous = stage.materials.find(function (material) { return material.key === draft.key; });
          const net = Number(draft.net);
          const waste = Number(draft.waste);
          const unit = String(draft.unit || "");
          const unitPrice = Number(draft.unitPrice);
          if (!Number.isFinite(net) || net < 0 || !Number.isFinite(waste) || waste < 0 || waste > 100 ||
              !unit || !Number.isFinite(unitPrice) || unitPrice < 0) return previous || null;
          const quantities = calculateMaterialQuantities(net, waste, unit);
          return Object.assign({}, previous || {}, draft, {
            net: net,
            amount: quantities.amount,
            requested: quantities.requested,
            unit: unit,
            unitPrice: unitPrice,
            waste: waste,
            budgetItem: true
          });
        }).filter(Boolean);
        return informative.concat(updated);
      }

      function renderMaterialEditor() {
        const stageIndex = Number(document.getElementById("materialStage").value || 0);
        editorStageIndex = stageIndex;
        const materials = materialDrafts[stageIndex] || stages[stageIndex].materials.filter(function (material) {
          return material.budgetItem !== false;
        });
        const container = document.getElementById("materialEditor");
        container.innerHTML = "";
        const table = document.createElement("table");
        table.className = "data-table";
        table.innerHTML = "<thead><tr><th>Material</th><th>Cantidad neta</th><th>Desperdicio (%)</th><th>Cantidad para obra</th><th>Compra calculada</th><th>Unidad</th><th>Precio unitario (USD)</th><th>Subtotal (USD)</th><th></th></tr></thead>";
        const body = document.createElement("tbody");
        materials.forEach(function (material) {
          const row = document.createElement("tr");
          row.dataset.key = material.key;
          [
            { value: material.name, field: "name", type: "text", label: "Nombre del material" },
            { value: Number.isFinite(Number(material.net)) ? material.net : material.amount, field: "net", type: "number", label: "Cantidad neta sin desperdicio", min: "0", step: "any" },
            { value: parseWaste(material.waste, 0), field: "waste", type: "number", label: "Desperdicio en porcentaje", min: "0", max: "100", step: "0.1" },
            { output: "amount", label: "Cantidad para obra" },
            { output: "purchase", label: "Compra calculada" },
            { value: material.unit, field: "unit", type: "text", label: "Unidad" },
            { value: Number.isFinite(Number(material.unitPrice)) ? material.unitPrice : 0, field: "unitPrice", type: "number", label: "Precio unitario en dólares", min: "0", step: "0.01" },
            { output: "subtotal", label: "Subtotal en dólares" }
          ].forEach(function (item) {
            const cell = document.createElement("td");
            if (item.output) {
              cell.dataset.output = item.output;
              row.appendChild(cell);
              return;
            }
            const input = document.createElement("input");
            input.type = item.type;
            input.dataset.field = item.field;
            input.setAttribute("aria-label", item.label);
            input.value = item.value;
            if (item.min) input.min = item.min;
            if (item.max) input.max = item.max;
            if (item.step) input.step = item.step;
            cell.appendChild(input);
            row.appendChild(cell);
          });
          function updatePreview() {
            const net = Number(row.querySelector('[data-field="net"]').value);
            const waste = Number(row.querySelector('[data-field="waste"]').value);
            const unit = row.querySelector('[data-field="unit"]').value;
            const price = Number(row.querySelector('[data-field="unitPrice"]').value);
            if (!Number.isFinite(net) || net < 0 || !Number.isFinite(waste) || waste < 0 || waste > 100 ||
                !Number.isFinite(price) || price < 0 || !unit) {
              row.querySelector('[data-output="amount"]').textContent = "—";
              row.querySelector('[data-output="purchase"]').textContent = "—";
              row.querySelector('[data-output="subtotal"]').textContent = "—";
              return;
            }
            const quantities = calculateMaterialQuantities(net, waste, unit);
            row.querySelector('[data-output="amount"]').textContent = formatQuantity(quantities.amount, unit);
            row.querySelector('[data-output="purchase"]').textContent = formatQuantity(quantities.requested, unit);
            row.querySelector('[data-output="subtotal"]').textContent = formatMoney(roundMoney(quantities.requested * price));
          }
          row.addEventListener("input", updatePreview);
          updatePreview();
          const actionCell = document.createElement("td");
          const remove = document.createElement("button");
          remove.type = "button";
          remove.className = "remove-material";
          remove.textContent = "Eliminar";
          remove.setAttribute("aria-label", "Eliminar " + material.name);
          remove.addEventListener("click", function () {
            row.remove();
            captureMaterialDraft();
            renderQuantityDetails();
            renderSavings();
            renderBudget();
            materialStatus.textContent = "Material marcado para eliminar. Guarda los cambios para aplicarlo.";
          });
          actionCell.appendChild(remove);
          row.appendChild(actionCell);
          body.appendChild(row);
        });
        table.appendChild(body);
        container.appendChild(table);
        if (!materials.length) container.textContent = "No hay materiales presupuestables en esta etapa. Agrega uno para empezar.";
      }

      function captureMaterialDraft() {
        const stageIndex = editorStageIndex;
        const rows = Array.from(document.querySelectorAll("#materialEditor tbody tr"));
        materialDrafts[stageIndex] = rows.map(function (row) {
          const draft = { key: row.dataset.key };
          row.querySelectorAll("[data-field]").forEach(function (input) {
            draft[input.dataset.field] = input.value;
          });
          return draft;
        });
      }

      function renderMaterialStageOptions() {
        const select = document.getElementById("materialStage");
        select.innerHTML = "";
        stages.forEach(function (stage, index) {
          const option = document.createElement("option");
          option.value = index;
          option.textContent = String(index + 1).padStart(2, "0") + " · " + stage.name;
          select.appendChild(option);
        });
      }

      function renderQuantityDetails() {
        const tabs = document.getElementById("quantityTabs");
        tabs.innerHTML = "";
        stages.forEach(function (stage, index) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "quantity-tab" + (index === quantityActive ? " active" : "");
          button.textContent = String(index + 1).padStart(2, "0") + " · " + stage.name;
          button.addEventListener("click", function () {
            quantityActive = index;
            renderQuantityDetails();
          });
          tabs.appendChild(button);
        });
        const stageMaterials = currentStageMaterials(quantityActive);
        const rows = stageMaterials.map(function (material) {
          const base = formatQuantity(Number.isFinite(material.net) ? material.net : material.amount, material.unit);
          const target = formatQuantity(material.amount, material.unit);
          const requested = formatQuantity(material.requested, material.unit);
          const waste = formatNumber(parseWaste(material.waste, 0)) + " %";
          const isBudgeted = isBudgetMaterial(material);
          const notSelected = material.floorFinish && !isBudgeted;
          const note = isBudgeted ? "" : '<br><span class="table-note">' +
            escapeHtml(notSelected ? "Acabado alternativo; no se suma con el piso seleccionado." : material.budgetNote || "Dato de cálculo; no se cobra por separado.") + "</span>";
          const unitPrice = material.budgetItem === false ? "Incluido abajo" : formatMoney(Number(material.unitPrice) || 0);
          const subtotal = isBudgeted ? formatMoney(roundMoney(material.requested * (Number(material.unitPrice) || 0))) : "—";
          return "<tr><td>" + escapeHtml(material.name) + note + "</td><td>" + base + "</td><td>" + waste + "</td><td>" + target + "</td><td>" + requested + "</td><td>" + escapeHtml(material.unit) + "</td><td>" + unitPrice + "</td><td>" + subtotal + "</td></tr>";
        }).join("");
        document.getElementById("quantityTable").innerHTML =
          '<table class="data-table"><thead><tr><th>Material</th><th>Cantidad neta</th><th>Desperdicio</th><th>Cantidad para la obra</th><th>Cantidad para presupuesto</th><th>Unidad</th><th>Precio unitario</th><th>Subtotal</th></tr></thead><tbody>' + rows + "</tbody></table>";
      }

      function renderSavings() {
        const count = project.groupSize;
        const totals = aggregateMaterials().filter(function (item) {
          return Number.isFinite(item.amount) && item.amount > 0;
        });
        const rows = totals.map(function (item) {
          return "<tr><td>" + escapeHtml(item.name) + "</td><td>" + formatQuantity(item.amount, item.unit) + " " + escapeHtml(item.unit) + "</td><td>" + formatQuantity(item.amount * count, item.unit) + " " + escapeHtml(item.unit) + "</td></tr>";
        }).join("");
        document.getElementById("savingsTable").innerHTML =
          '<table class="data-table savings-table"><thead><tr><th>Material</th><th>Para una vivienda</th><th>Para ' + count + (count === 1 ? " persona" : " personas") + "</th></tr></thead><tbody>" + rows + "</tbody></table>";
        document.getElementById("groupMaterialsSummary").textContent =
          "Cálculo para " + count + (count === 1 ? " persona" : " personas");
        document.getElementById("groupMaterialsDetailSummary").textContent =
          totals.length + (totals.length === 1 ? " material" : " materiales");
      }

      function renderPlanningTable() {
        document.getElementById("dailyWage").value = planning.dailyWage;
        const crew = getRecommendedCrew(project);
        document.getElementById("crewRecommendation").textContent =
          "Cuadrilla inicial sugerida para " + formatNumber(getUsefulFloorArea(project)) +
          " m² totales: " + crew + (crew === 1 ? " persona" : " personas") +
          " por etapa. Se recalcula al guardar la vivienda; puedes ajustar cada etapa aquí.";
        const rows = stages.map(function (stage, index) {
          const item = planning.stages[index];
          return "<tr><td>" + escapeHtml(stage.name) + "</td>" +
            '<td><input id="workers-' + index + '" type="number" min="1" max="200" step="1" required value="' + item.workers + '" aria-label="Personas trabajando a la vez en ' + escapeHtml(stage.name) + '"></td>' +
            '<td><input id="personHours-' + index + '" type="number" min="0.25" max="200" step="0.25" required value="' + item.personHoursPerAction + '" aria-label="Horas-persona totales por actividad en ' + escapeHtml(stage.name) + '"></td>' +
            '<td><input id="hoursPerDay-' + index + '" type="number" min="0.25" max="24" step="0.25" required value="' + item.hoursPerDay + '" aria-label="Horas de trabajo por persona al día en ' + escapeHtml(stage.name) + '"></td>' +
            '<td><input id="equipmentCost-' + index + '" type="number" min="0" max="1000000000" step="0.01" required value="' + item.equipmentCost + '" aria-label="Alquiler total de equipos para ' + escapeHtml(stage.name) + '"><span class="field-help">' + equipmentReferences[index] + '</span></td>' +
            '<td id="stageTotalDays-' + index + '">—</td><td id="stageRemainingDays-' + index + '">—</td></tr>';
        }).join("");
        document.getElementById("planningTable").innerHTML =
          '<table class="data-table planner-table"><thead><tr><th>Etapa</th><th>Personas trabajando a la vez</th><th>Horas-persona por actividad</th><th>Horas de trabajo por persona al día</th><th>Alquiler de equipos de la etapa (USD)</th><th>Días para toda la etapa</th><th>Días que faltan</th></tr></thead><tbody>' + rows + "</tbody></table>";
      }

      function readPlanningForm() {
        let valid = true;
        const readNumber = function (input, accepts) {
          const value = Number(input.value);
          const inputValid = input.value.trim() !== "" && Number.isFinite(value) &&
            accepts(value) && input.checkValidity();
          input.setAttribute("aria-invalid", String(!inputValid));
          if (!inputValid) valid = false;
          return inputValid ? value : 0;
        };
        const dailyWage = readNumber(document.getElementById("dailyWage"), function (value) {
          return value >= 0 && value <= 1000000;
        });
        const stagePlans = [];
        for (let index = 0; index < stages.length; index++) {
          const workers = readNumber(document.getElementById("workers-" + index), function (value) {
            return Number.isInteger(value) && value >= 1 && value <= 200;
          });
          const personHoursPerAction = readNumber(document.getElementById("personHours-" + index), function (value) {
            return value > 0 && value <= 200;
          });
          const hoursPerDay = readNumber(document.getElementById("hoursPerDay-" + index), function (value) {
            return value > 0 && value <= 24;
          });
          const equipmentCost = readNumber(document.getElementById("equipmentCost-" + index), function (value) {
            return value >= 0 && value <= 1000000000;
          });
          stagePlans.push({
            workers: workers,
            personHoursPerAction: personHoursPerAction,
            hoursPerDay: hoursPerDay,
            equipmentCost: equipmentCost
          });
        }
        return valid ? { dailyWage: dailyWage, stages: stagePlans } : null;
      }

      function calculateEstimate(currentPlanning) {
        let totalMaterials = 0;
        let totalLabor = 0;
        let totalEquipment = 0;
        let totalDays = 0;
        let remainingDays = 0;
        let unpricedMaterials = 0;
        const stageEstimates = stages.map(function (stage, index) {
          const item = currentPlanning.stages[index];
          let materialCost = 0;
          currentStageMaterials(index).forEach(function (material) {
            if (!isBudgetMaterial(material)) return;
            const price = Number.isFinite(material.unitPrice) && material.unitPrice >= 0 ? material.unitPrice : 0;
            const purchaseQuantity = Number.isFinite(material.requested) ? material.requested : material.amount;
            materialCost += roundMoney(purchaseQuantity * price);
            if (purchaseQuantity > 0 && price === 0) unpricedMaterials += 1;
          });
          const workloadScale = (getUsefulFloorArea(project) / 40) *
            (1 + (project.bedrooms - 1) * 0.08);
          const personHours = stage.actions * item.personHoursPerAction * workloadScale;
          const stageDays = personHours / (item.workers * item.hoursPerDay);
          const laborCost = roundMoney(Math.ceil(stageDays) * item.workers * currentPlanning.dailyWage);
          const daysLeft = Math.max(0, stage.actions - state.progress[index]) * item.personHoursPerAction *
            workloadScale / (item.workers * item.hoursPerDay);
          const equipmentCost = roundMoney(item.equipmentCost);
          totalMaterials += materialCost;
          totalLabor += laborCost;
          totalEquipment += equipmentCost;
          totalDays += Math.ceil(stageDays);
          remainingDays += Math.ceil(daysLeft);
          return {
            materialCost: materialCost,
            laborCost: laborCost,
            equipmentCost: equipmentCost,
            totalCost: materialCost + laborCost + equipmentCost,
            totalDays: Math.ceil(stageDays),
            remainingDays: Math.ceil(daysLeft)
          };
        });
        return {
          stages: stageEstimates,
          totalMaterials: totalMaterials,
          totalLabor: totalLabor,
          totalEquipment: totalEquipment,
          totalDays: totalDays,
          remainingDays: remainingDays,
          unpricedMaterials: unpricedMaterials
        };
      }

      function dispatchSceneEstimate() {
        const subtotal = function (stageIndex, keys) {
          let total = 0;
          currentStageMaterials(stageIndex).forEach(function (material) {
            if (!keys.includes(material.key) || !isBudgetMaterial(material)) return;
            const quantity = Number(material.requested);
            const price = Number(material.unitPrice);
            if (Number.isFinite(quantity) && quantity >= 0 && Number.isFinite(price) && price >= 0) {
              total += roundMoney(quantity * price);
            }
          });
          return roundMoney(total);
        };
        window.dispatchEvent(new CustomEvent("obraar:estimate", {
          detail: {
            roofMaterials: subtotal(4, ["roofConcrete", "roofReinforcement", "roofWaterproofing", "roofDrainage"]),
            staircaseMaterials: subtotal(3, ["stairConcrete", "stairRailing"])
          }
        }));
      }

      function renderBudget() {
        dispatchSceneEstimate();
        const currentPlanning = readPlanningForm();
        if (!currentPlanning) {
          document.getElementById("budgetSummary").textContent = "Corrige los campos marcados; el presupuesto y los días se actualizarán cuando todos sean válidos.";
          document.getElementById("budgetTable").replaceChildren();
          stages.forEach(function (_, index) {
            document.getElementById("stageTotalDays-" + index).textContent = "—";
            document.getElementById("stageRemainingDays-" + index).textContent = "—";
          });
          return;
        }
        const estimate = calculateEstimate(currentPlanning);
        const rows = stages.map(function (stage, index) {
          const item = estimate.stages[index];
          const totalCell = document.getElementById("stageTotalDays-" + index);
          const remainingCell = document.getElementById("stageRemainingDays-" + index);
          if (totalCell) totalCell.textContent = formatNumber(item.totalDays);
          if (remainingCell) remainingCell.textContent = formatNumber(item.remainingDays);
          return "<tr><td>" + escapeHtml(stage.name) + "</td><td>" + formatMoney(item.materialCost) + "</td><td>" + formatMoney(item.laborCost) +
            "</td><td>" + formatMoney(item.equipmentCost) + "</td><td><strong>" + formatMoney(item.totalCost) + "</strong></td></tr>";
        }).join("");
        document.getElementById("budgetTable").innerHTML =
          '<table class="data-table"><thead><tr><th>Etapa</th><th>Materiales y servicios</th><th>Mano de obra</th><th>Alquiler de equipos</th><th>Total estimado</th></tr></thead><tbody>' + rows +
          '<tr><td><strong>Total del proyecto</strong></td><td><strong>' + formatMoney(estimate.totalMaterials) + "</strong></td><td><strong>" + formatMoney(estimate.totalLabor) +
          "</strong></td><td><strong>" + formatMoney(estimate.totalEquipment) + "</strong></td><td><strong>" + formatMoney(estimate.totalMaterials + estimate.totalLabor + estimate.totalEquipment) + "</strong></td></tr></tbody></table>";
        document.getElementById("budgetSummary").innerHTML =
          "<div><span>Presupuesto estimado</span><strong>" + formatMoney(estimate.totalMaterials + estimate.totalLabor + estimate.totalEquipment) + "</strong></div>" +
          "<div><span>Materiales y servicios</span><strong>" + formatMoney(estimate.totalMaterials) + "</strong></div>" +
          "<div><span>Mano de obra</span><strong>" + formatMoney(estimate.totalLabor) + "</strong></div>" +
          "<div><span>Alquiler de equipos</span><strong>" + formatMoney(estimate.totalEquipment) + "</strong></div>" +
          "<div><span>Días para toda la obra / días que faltan</span><strong>" + formatNumber(estimate.totalDays) + " / " + formatNumber(estimate.remainingDays) + " días</strong></div>" +
          ((estimate.unpricedMaterials || currentPlanning.dailyWage === 0)
            ? '<div><span>Costos sin ingresar</span><strong>' +
              (estimate.unpricedMaterials ? estimate.unpricedMaterials + " materiales" : "") +
              (estimate.unpricedMaterials && currentPlanning.dailyWage === 0 ? " · " : "") +
              (currentPlanning.dailyWage === 0 ? "jornal en $0" : "") + "</strong></div>" : "");
      }

      function savePlanning() {
        const updatedPlanning = readPlanningForm();
        if (!updatedPlanning) {
          planningStatus.textContent = "Revisa los datos: el jornal y los equipos deben ser ≥ 0; personas de 1 a 200; horas-persona > 0; jornada mayor que 0 y hasta 24 h.";
          return;
        }
        planning.dailyWage = updatedPlanning.dailyWage;
        planning.stages = updatedPlanning.stages;
        const saved = saveConfiguration(planningStatus, "Presupuesto y cuadrillas guardados en este navegador.");
        if (!saved) planningStatus.textContent += " Los valores siguen activos hasta cerrar esta pestaña.";
        renderBudget();
      }

      function renderStages() {
        stagebar.innerHTML = "";
        stages.forEach(function (stage, index) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "stage-button" + (index === state.active ? " active" : "") + (stageRatio(index) === 1 ? " done" : "");
          button.disabled = index > 0 && stageRatio(index - 1) < 1;
          button.setAttribute("aria-current", index === state.active ? "step" : "false");
          button.innerHTML = '<span class="stage-number">' + (stageRatio(index) === 1 ? "✓" : String(index + 1).padStart(2, "0")) + '</span><span class="stage-label">' + stage.name + '</span>';
          button.addEventListener("click", function () { state.active = index; quantityActive = index; feedback.textContent = ""; render(); });
          stagebar.appendChild(button);
        });
      }

      function renderDetails() {
        const stage = currentStage();
        const done = state.progress[state.active];
        document.getElementById("phaseTitle").textContent = stage.name;
        document.getElementById("phaseCount").textContent = done + " / " + stage.actions + " acciones";
        document.getElementById("phaseDescription").textContent = stage.description;
        const instructionText = state.active === 0
          ? "Este plano usa las medidas guardadas del proyecto: " + formatNumber(project.length) + " m de largo × " + formatNumber(project.width) + " m de ancho. Si cambiaste las medidas arriba, primero pulsa “Guardar datos del proyecto”. Luego pulsa “Marcar esquina " + ["A", "B", "C", "D"][Math.min(done, 3)] + "”: cada acción coloca una estaca en el plano y une las esquinas."
          : stage.instruction;
        const evaluationMode = isEvaluation();
        document.getElementById("instructionTitle").textContent = evaluationMode ? "Práctica sin guía" : "Guía de práctica";
        document.getElementById("instruction").textContent = evaluationMode
          ? "Realiza la actividad sin instrucciones paso a paso. Las verificaciones no realizadas se registran como observaciones."
          : instructionText;
        const selectedMaterials = stage.materials.filter(isSelectedMaterial);
        document.getElementById("stageMaterialCount").textContent = selectedMaterials.length
          ? selectedMaterials.length + (selectedMaterials.length === 1 ? " material" : " materiales")
          : "Sin materiales";
        document.getElementById("stageMaterials").innerHTML = selectedMaterials.length ? selectedMaterials.map(function (material) {
          const used = state.consumed[consumptionId(state.active, material)] || 0;
          return '<div class="material-row"><span>' + escapeHtml(material.name) + '</span><strong>' + formatQuantity(used, material.unit) + " / " + formatQuantity(material.amount, material.unit) + " " + escapeHtml(material.unit) + '<em>compra: ' + formatQuantity(material.requested, material.unit) + " " + escapeHtml(material.unit) + " · desperdicio: " + formatNumber(parseWaste(material.waste, 0)) + " %</em></strong></div>";
        }).join("") : '<div class="material-row"><span>Sin consumo material</span><strong>Solo trazado<em>replanteo virtual</em></strong></div>';
        const completed = state.progress.reduce(function (sum, value, index) { return sum + (value === stages[index].actions ? 1 : 0); }, 0);
        const progress = stages.reduce(function (sum, stage, index) { return sum + stageRatio(index); }, 0) / stages.length;
        document.getElementById("overallProgress").textContent = Math.round(progress * 100) + "%";
        document.getElementById("overallFill").style.width = (progress * 100) + "%";
        document.getElementById("completedStages").textContent = completed + " de 5";
        actionButton.textContent = done === stage.actions
          ? state.active === stages.length - 1 ? "Ver informe final" : "Continuar: " + stages[state.active + 1].name
          : state.active === 0
            ? "Marcar esquina " + ["A", "B", "C", "D"][done]
            : done === 0 ? "Iniciar práctica" : "Completar acción " + (done + 1);
        actionButton.disabled = false;
        renderQuantityDetails();
        renderBudget();
      }

      function dispatchSceneState() {
        window.dispatchEvent(new CustomEvent("obraar:state", {
          detail: {
            project: {
              name: project.name,
              length: project.length,
              width: project.width,
              height: project.height,
              floors: project.floors,
              bedrooms: project.bedrooms,
              windowsPerFloor: project.windowsPerFloor,
              windowPlacements: project.windowPlacements.map(function (placement) {
                return { wall: placement.wall, position: placement.position };
              }),
              includeFurnishings: project.includeFurnishings
            },
            active: state.active,
            progress: state.progress.slice(),
            floorFinish: floorFinish,
            exteriorPaintColor: exteriorPaintColor,
            interiorPaintColor: interiorPaintColor
          }
        }));
      }

      function render() {
        renderStages();
        renderDetails();
        drawHouse();
        dispatchSceneState();
      }

      function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawHouse();
      }

      function drawHouse() {
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (!width || !height) return;
        ctx.clearRect(0, 0, width, height);
        const length = project.length;
        const depth = project.width;
        const cos = Math.cos(viewState.rotation);
        const sin = Math.sin(viewState.rotation);
        function groundPoint(x, y) {
          const rotatedX = x * cos - y * sin;
          const rotatedY = x * sin + y * cos;
          return { x: (rotatedX - rotatedY) * .92, y: (rotatedX + rotatedY) * .34 };
        }
        const corners = [[0, 0], [length, 0], [length, depth], [0, depth]].map(function (item) {
          return groundPoint(item[0], item[1]);
        });
        const minX = Math.min.apply(null, corners.map(function (item) { return item.x; }));
        const maxX = Math.max.apply(null, corners.map(function (item) { return item.x; }));
        const minY = Math.min.apply(null, corners.map(function (item) { return item.y; }));
        const maxY = Math.max.apply(null, corners.map(function (item) { return item.y; }));
        const projectedHeight = maxY - minY + project.height * 1.25;
        const unit = Math.min((width - 56) / (maxX - minX), (height - 56) / projectedHeight) * viewState.zoom;
        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY - project.height * 1.25) / 2;
        const wallH = project.height * unit * 1.25;
        const detailScale = Math.max(.7, Math.min(1.3, unit / 28));
        function point(x, y, z) {
          const projected = groundPoint(x, y);
          return [
            width / 2 + (projected.x - centerX) * unit + viewState.panX,
            height / 2 + (projected.y - z / unit - centerY) * unit + viewState.panY
          ];
        }
        function polygon(points, color, stroke) {
          ctx.beginPath();
          points.forEach(function (p, i) { const v = point(p[0], p[1], p[2]); if (i === 0) ctx.moveTo(v[0], v[1]); else ctx.lineTo(v[0], v[1]); });
          ctx.closePath(); ctx.fillStyle = color; ctx.fill();
          if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, detailScale); ctx.stroke(); }
        }
        const foundation = stageRatio(1);
        const masonry = stageRatio(2);
        const confinement = stageRatio(3);
        const plaster = stageRatio(4);
        const layout = getInteriorLayout();
        ctx.save();
        ctx.shadowColor = "rgba(35, 54, 41, .18)";
        ctx.shadowBlur = 16 * detailScale;
        ctx.shadowOffsetY = 9 * detailScale;
        polygon([[0, 0, 0], [length, 0, 0], [length, depth, 0], [0, depth, 0]],
          foundation > 0 ? "#e9e1d3" : "#e1e8dc", foundation > 0 ? "#c5b8a5" : "#c5d0c3");
        ctx.restore();
        if (foundation > 0) {
          polygon([[0, 0, 1], [layout.bedroom.width, 0, 1],
            [layout.bedroom.width, layout.bedroom.depth, 1], [0, layout.bedroom.depth, 1]], "#ddc9ae", "#c5b396");
          polygon([[0, layout.bedroom.depth, 1], [layout.bathroom.width, layout.bedroom.depth, 1],
            [layout.bathroom.width, depth, 1], [0, depth, 1]], "#d5e0dc", "#b4c6bf");
          drawFloorTiles(length, depth, point);
        }
        const wallColor = plaster > 0 ? "#dfd6c6" : "#c89a6b";
        const wallTop = wallH * (masonry > 0 ? Math.max(.12, masonry) : (foundation > 0 ? .08 : 0));
        const partitionX = layout.bedroom.width;
        if (wallTop > 0) {
          function drawWall(start, end, fill, stroke, cutaway) {
            const wallLength = Math.hypot(end[0] - start[0], end[1] - start[1]);
            polygon([
              [start[0], start[1], 0],
              [end[0], end[1], 0],
              [end[0], end[1], wallTop],
              [start[0], start[1], wallTop]
            ], fill, stroke);
            drawBlockLines(wallTop, masonry, detailScale, wallLength, start, end, point, cutaway ? .15 : .62);
            drawWallCap(start, end, wallTop, point, detailScale);
          }
          function drawPartition(start, end) {
            const height = Math.min(wallTop, 1.15 * unit);
            polygon([
              [start[0], start[1], 0], [end[0], end[1], 0],
              [end[0], end[1], height], [start[0], start[1], height]
            ], "#cdbda8", "#8e7c68");
            const topStart = point(start[0], start[1], height);
            const topEnd = point(end[0], end[1], height);
            ctx.save();
            ctx.strokeStyle = "#806f5e";
            ctx.lineWidth = Math.max(1, detailScale);
            ctx.beginPath();
            ctx.moveTo(topStart[0], topStart[1]);
            ctx.lineTo(topEnd[0], topEnd[1]);
            ctx.stroke();
            ctx.restore();
          }
          const sideColor = plaster > 0 ? "#d4cbbd" : "#b9875e";
          drawWall([0, depth], [length, depth], wallColor, "#9d7657");
          drawWall([0, 0], [0, depth], sideColor, "#967151");
          const cutawayFront = masonry > 0 ? "rgba(223, 214, 198, .24)" : wallColor;
          const cutawaySide = masonry > 0 ? "rgba(212, 203, 189, .24)" : sideColor;
          const cutawayStroke = masonry > 0 ? "rgba(120, 99, 78, .45)" : "#9d7657";
          drawWall([0, 0], [length, 0], cutawayFront, cutawayStroke, masonry > 0);
          drawWall([length, 0], [length, depth], cutawaySide, cutawayStroke, masonry > 0);
          if (masonry > 0) {
            const doorWidth = layout.interiorDoorWidth;
            const bedroomDoorCenter = layout.bedroom.depth * .68;
            const bedroomDoorStart = Math.max(0, bedroomDoorCenter - doorWidth / 2);
            const bedroomDoorEnd = Math.min(layout.bedroom.depth, bedroomDoorCenter + doorWidth / 2);
            drawPartition([partitionX, 0], [partitionX, bedroomDoorStart]);
            drawPartition([partitionX, bedroomDoorEnd], [partitionX, layout.bedroom.depth]);
            drawPartition([0, layout.bedroom.depth], [partitionX, layout.bedroom.depth]);

            const bathroomDoorCenter = layout.bedroom.depth + layout.bathroom.depth * .56;
            const bathroomDoorStart = Math.max(layout.bedroom.depth, bathroomDoorCenter - doorWidth / 2);
            const bathroomDoorEnd = Math.min(depth, bathroomDoorCenter + doorWidth / 2);
            drawPartition([layout.bathroom.width, layout.bedroom.depth], [layout.bathroom.width, bathroomDoorStart]);
            drawPartition([layout.bathroom.width, bathroomDoorEnd], [layout.bathroom.width, depth]);
          }
          if (confinement > 0) drawColumns(wallTop, confinement, detailScale, length, depth, layout, point);
          if (masonry > 0) drawOpenings(length, depth, wallTop, unit, detailScale, point, polygon);
          if (plaster === 1) {
            const roofTop = wallTop + 3 * detailScale;
            ctx.save();
            polygon([
              [0, 0, roofTop],
              [length, 0, roofTop],
              [length, depth, roofTop],
              [0, depth, roofTop]
            ], "rgba(100, 124, 107, .18)", "#617765");
            ctx.strokeStyle = "rgba(255, 255, 255, .4)";
            ctx.lineWidth = Math.max(1, detailScale);
            const roofStart = point(length / 2, 0, roofTop);
            const roofEnd = point(length / 2, depth, roofTop);
            ctx.beginPath();
            ctx.moveTo(roofStart[0], roofStart[1]);
            ctx.lineTo(roofEnd[0], roofEnd[1]);
            ctx.stroke();
            ctx.restore();
          }
          if (masonry > 0) drawInteriorFurnishings(layout, detailScale, point, polygon);
        }
        if (state.active === 0 && state.progress[0] > 0) {
          drawReplanteo(state.progress[0], length, depth, point, detailScale);
        }
        drawDimensionLabel(formatNumber(length) + " m", ...point(length / 2, -.3, 0), detailScale);
        drawDimensionLabel(formatNumber(depth) + " m", ...point(length + .3, depth / 2, 0), detailScale);
      }

      function drawReplanteo(progress, length, depth, point, scale) {
        const corners = [[0, 0], [length, 0], [length, depth], [0, depth]];
        const labels = ["A", "B", "C", "D"];
        const count = Math.min(corners.length, progress);
        ctx.save();
        ctx.setLineDash([5 * scale, 4 * scale]);
        ctx.strokeStyle = "#d18b3f";
        ctx.lineWidth = Math.max(1.5, 1.5 * scale);
        for (let index = 0; index < count - 1; index++) {
          const start = point(corners[index][0], corners[index][1], 0);
          const end = point(corners[index + 1][0], corners[index + 1][1], 0);
          ctx.beginPath();
          ctx.moveTo(start[0], start[1]);
          ctx.lineTo(end[0], end[1]);
          ctx.stroke();
        }
        if (count === corners.length) {
          const start = point(corners[3][0], corners[3][1], 0);
          const end = point(corners[0][0], corners[0][1], 0);
          ctx.beginPath();
          ctx.moveTo(start[0], start[1]);
          ctx.lineTo(end[0], end[1]);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        corners.slice(0, count).forEach(function (corner, index) {
          const base = point(corner[0], corner[1], 0);
          const top = point(corner[0], corner[1], 22 * scale);
          const markerRadius = 7 * scale;
          ctx.fillStyle = "#bd7934";
          ctx.fillRect(base[0] - 2.5 * scale, top[1], 5 * scale, base[1] - top[1]);
          ctx.strokeStyle = "#76502f";
          ctx.lineWidth = Math.max(1, scale);
          ctx.strokeRect(base[0] - 2.5 * scale, top[1], 5 * scale, base[1] - top[1]);
          ctx.beginPath();
          ctx.arc(base[0], top[1] - markerRadius, markerRadius, 0, Math.PI * 2);
          ctx.fillStyle = "#fffaf0";
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#76502f";
          ctx.font = "700 " + Math.max(9, 10 * scale) + "px system-ui";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(labels[index], base[0], top[1] - markerRadius);
        });
        ctx.restore();
      }

      function changeView(action) {
        if (action === "rotate-left") viewState.rotation -= Math.PI / 12;
        if (action === "rotate-right") viewState.rotation += Math.PI / 12;
        if (action === "zoom-in") viewState.zoom = Math.min(1.5, viewState.zoom + .1);
        if (action === "zoom-out") viewState.zoom = Math.max(.7, viewState.zoom - .1);
        if (action === "reset") {
          viewState.rotation = 0;
          viewState.zoom = 1;
          viewState.panX = 0;
          viewState.panY = 0;
        }
        drawHouse();
      }

      function updateViewPan(dx, dy) {
        viewState.panX = Math.max(-canvas.clientWidth * .28, Math.min(canvas.clientWidth * .28, viewState.panX + dx));
        viewState.panY = Math.max(-canvas.clientHeight * .28, Math.min(canvas.clientHeight * .28, viewState.panY + dy));
        drawHouse();
      }

      function drawBlockLines(wallTop, ratio, scale, edgeLength, start, end, point, opacity) {
        if (ratio < .12) return;
        const dpr = window.devicePixelRatio || 1;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.strokeStyle = "rgba(102, 72, 49, " + opacity + ")";
        ctx.lineWidth = Math.max(.7, scale * .8);
        const rows = Math.max(2, Math.round(8 * ratio));
        const columns = Math.max(3, Math.round(edgeLength / .55));
        function edgePoint(distance, z) {
          const progress = distance / edgeLength;
          return point(
            start[0] + (end[0] - start[0]) * progress,
            start[1] + (end[1] - start[1]) * progress,
            z
          );
        }
        for (let row = 0; row <= rows; row++) {
          const z = wallTop * row / rows;
          const a = edgePoint(0, z);
          const b = edgePoint(edgeLength, z);
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
          if (row === 0) continue;
          const offset = row % 2 ? .5 : 0;
          for (let column = 0; column <= columns; column++) {
            const distance = edgeLength * (column + offset) / columns;
            if (distance > edgeLength) continue;
            const lower = edgePoint(distance, z - wallTop / rows);
            const upper = edgePoint(distance, z);
            ctx.beginPath(); ctx.moveTo(lower[0], lower[1]); ctx.lineTo(upper[0], upper[1]); ctx.stroke();
          }
        }
        ctx.restore();
      }

      function drawWallCap(start, end, wallTop, point, scale) {
        const frontStart = point(start[0], start[1], wallTop);
        const frontEnd = point(end[0], end[1], wallTop);
        ctx.save();
        ctx.strokeStyle = "#8b6a4f";
        ctx.lineWidth = Math.max(1.2, scale * 1.4);
        ctx.beginPath();
        ctx.moveTo(frontStart[0], frontStart[1]);
        ctx.lineTo(frontEnd[0], frontEnd[1]);
        ctx.stroke();
        ctx.restore();
      }

      function drawColumns(wallTop, ratio, scale, length, depth, layout, point) {
        const positions = [
          [0, 0], [layout.bedroom.width, 0], [length, 0],
          [layout.bedroom.width, layout.bedroom.depth], [0, layout.bedroom.depth],
          [layout.bathroom.width, layout.bedroom.depth], [layout.bathroom.width, depth],
          [0, depth], [length, depth]
        ];
        const amount = Math.ceil(positions.length * ratio);
        positions.slice(0, amount).forEach(function (item) {
          const position = point(item[0], item[1], 0);
          const x = position[0];
          const y = position[1];
          ctx.fillStyle = "#728b7d";
          ctx.fillRect(x - 3.5 * scale, y - wallTop, 7 * scale, wallTop);
          ctx.strokeStyle = "#536d60";
          ctx.lineWidth = Math.max(.7, scale);
          ctx.strokeRect(x - 3.5 * scale, y - wallTop, 7 * scale, wallTop);
        });
      }

      function drawOpenings(length, depth, wallTop, unit, scale, point, polygon) {
        const availableHeight = wallTop / unit;
        if (availableHeight < .7) return;

        const doorWidth = Math.min(.8, length * .2);
        const doorX = Math.min(length * .68, length - doorWidth - .08);
        const doorHeight = Math.min(2.05, project.height * .9, availableHeight);
        polygon([
          [doorX, 0, 0],
          [doorX + doorWidth, 0, 0],
          [doorX + doorWidth, 0, doorHeight * unit],
          [doorX, 0, doorHeight * unit]
        ], "#51463b", "#f0e7d8");
        const doorInset = Math.min(.07, doorWidth * .12);
        polygon([
          [doorX + doorInset, 0, .05 * unit],
          [doorX + doorWidth - doorInset, 0, .05 * unit],
          [doorX + doorWidth - doorInset, 0, Math.max(.06, doorHeight - .06) * unit],
          [doorX + doorInset, 0, Math.max(.06, doorHeight - .06) * unit]
        ], "#a87750", "#76543a");
        const knob = point(doorX + doorWidth * .8, 0, Math.min(doorHeight * .52, doorHeight - .12) * unit);
        ctx.beginPath();
        ctx.arc(knob[0], knob[1], Math.max(2, 2 * scale), 0, Math.PI * 2);
        ctx.fillStyle = "#e6c982";
        ctx.fill();

        const sill = .72;
        const windowHeight = Math.min(1.2, project.height * .47, availableHeight - sill - .08);
        if (windowHeight < .28) return;
        const frontWidth = Math.min(1.2, length * .18);
        const frontX = Math.min(length * .22, length - frontWidth - .1);
        drawWindow(
          [[frontX, 0], [frontX + frontWidth, 0]],
          sill * unit, (sill + windowHeight) * unit, scale, point, polygon
        );
        const sideWidth = Math.min(1.2, Math.max(.4, depth - .2));
        const sideY = Math.min(depth * .68, depth - sideWidth - .1);
        drawWindow(
          [[length, sideY], [length, sideY + sideWidth]],
          sill * unit, (sill + windowHeight) * unit, scale, point, polygon
        );
      }

      function drawWindow(edge, bottom, top, scale, point, polygon) {
        const first = edge[0];
        const second = edge[1];
        polygon([
          [first[0], first[1], bottom],
          [second[0], second[1], bottom],
          [second[0], second[1], top],
          [first[0], first[1], top]
        ], "#eee8d8", "#665b4d");
        const margin = Math.min(.08, Math.abs(second[0] - first[0] || second[1] - first[1]) * .12);
        const glassBottom = bottom + margin * scale;
        const glassTop = top - margin * scale;
        const glassStart = first[0] === second[0]
          ? [first[0], first[1] + margin]
          : [first[0] + margin, first[1]];
        const glassEnd = first[0] === second[0]
          ? [second[0], second[1] - margin]
          : [second[0] - margin, second[1]];
        polygon([
          [glassStart[0], glassStart[1], glassBottom],
          [glassEnd[0], glassEnd[1], glassBottom],
          [glassEnd[0], glassEnd[1], glassTop],
          [glassStart[0], glassStart[1], glassTop]
        ], "#91bfc1", "#617b78");

        const centerX = (glassStart[0] + glassEnd[0]) / 2;
        const centerY = (glassStart[1] + glassEnd[1]) / 2;
        const lower = point(centerX, centerY, glassBottom);
        const upper = point(centerX, centerY, glassTop);
        ctx.strokeStyle = "#edf0e3";
        ctx.lineWidth = Math.max(1.4, scale * 1.4);
        ctx.beginPath();
        ctx.moveTo(lower[0], lower[1]);
        ctx.lineTo(upper[0], upper[1]);
        ctx.stroke();
        const left = point(glassStart[0], glassStart[1], (glassBottom + glassTop) / 2);
        const right = point(glassEnd[0], glassEnd[1], (glassBottom + glassTop) / 2);
        ctx.beginPath();
        ctx.moveTo(left[0], left[1]);
        ctx.lineTo(right[0], right[1]);
        ctx.stroke();
      }

      function drawDimensionLabel(text, x, y, scale) {
        ctx.save();
        ctx.font = "700 " + Math.max(10, 11 * scale) + "px system-ui";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const paddingX = 7 * scale;
        const labelWidth = ctx.measureText(text).width + paddingX * 2;
        const labelHeight = 19 * scale;
        ctx.fillStyle = "rgba(255, 255, 255, .94)";
        ctx.strokeStyle = "#dce5dc";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x - labelWidth / 2, y - labelHeight / 2, labelWidth, labelHeight, 6 * scale);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#506755";
        ctx.fillText(text, x, y);
        ctx.restore();
      }

      function addConsumption(stage, stageIndex, fraction) {
        currentStageMaterials(stageIndex).forEach(function (material) {
          if (!isSelectedMaterial(material)) return;
          const amount = material.amount / stage.actions * fraction;
          const id = consumptionId(stageIndex, material);
          state.consumed[id] = (state.consumed[id] || 0) + amount;
        });
      }

      function advance() {
        const stage = currentStage();
        if (state.progress[state.active] >= stage.actions) {
          if (state.active < stages.length - 1) {
            state.active += 1;
            quantityActive = state.active;
            feedback.textContent = "";
            feedback.className = "feedback";
            render();
          } else {
            openReport();
          }
          return;
        }
        const replanteoCorners = ["A", "B", "C", "D"];
        const corner = state.active === 0 ? replanteoCorners[state.progress[0]] : "";
        const checks = Array.from(document.querySelectorAll(".quality-check"));
        if (isEvaluation() && checks.some(function (check) { return !check.checked; })) {
          state.errors += 1;
          addConsumption(stage, state.active, 1);
          feedback.textContent = state.active === 0
            ? "Esquina " + corner + " marcada. Revisa nivel y alineación; faltó una verificación."
            : "Observación registrada: faltó una verificación. El consumo sigue el presupuesto referencial, que ya contempla los desperdicios indicados.";
          feedback.className = "feedback error";
        } else {
          addConsumption(stage, state.active, 1);
          feedback.textContent = state.active === 0
            ? "Esquina " + corner + " marcada en el plano. " + (corner === "D" ? "Ya cerraste el trazado." : "Continúa con la esquina " + replanteoCorners[state.progress[0] + 1] + ".")
            : "Acción registrada. ¡Buen trabajo!";
          feedback.className = "feedback";
        }
        state.progress[state.active] += 1;
        if (state.progress[state.active] === stage.actions) {
          feedback.textContent = state.active === stages.length - 1
            ? "Vivienda completada. Abriendo reporte…"
            : state.active === 0
              ? "Replanteo completo: las cuatro esquinas quedaron marcadas usando las medidas guardadas. Ya puedes continuar con Cimentación."
              : "Etapa completada. Ya puedes continuar con la siguiente.";
          if (state.active === stages.length - 1) window.setTimeout(openReport, 500);
        }
        renderStages();
        renderDetails();
        drawHouse();
        dispatchSceneState();
      }

      function resetStage() {
        state.active = 0;
        quantityActive = 0;
        state.progress = stages.map(function () { return 0; });
        state.consumed = {};
        state.errors = 0;
        document.querySelectorAll(".quality-check").forEach(function (check) { check.checked = false; });
        feedback.textContent = "Obra reiniciada. El avance y los consumos se han puesto a cero.";
        render();
      }

      function saveProjectData() {
        const name = document.getElementById("projectName").value.trim();
        const length = Number(document.getElementById("projectLength").value);
        const width = Number(document.getElementById("projectWidth").value);
        const height = Number(document.getElementById("projectHeight").value);
        const floors = Number(document.getElementById("projectFloors").value);
        const bedrooms = Number(document.getElementById("projectBedrooms").value);
        const windowsPerFloor = Number(document.getElementById("projectWindows").value);
        const groupSize = Number(document.getElementById("groupSize").value);
        if (!name || name.length > 60 || !Number.isFinite(length) || length < getMinimumHouseLength(bedrooms, floors) || length > 30 ||
            !Number.isFinite(width) || width < 5 || width > 24 || !Number.isFinite(height) ||
            height < 2.4 || height > 4 || !Number.isInteger(floors) || floors < 1 || floors > 2 ||
            !Number.isInteger(bedrooms) || bedrooms < 1 || bedrooms > getMaximumBedrooms(length, floors) ||
            !Number.isInteger(windowsPerFloor) || windowsPerFloor < 0 || windowsPerFloor > getMaximumWindowCount(length) ||
            !Number.isInteger(groupSize) || groupSize < 1 || groupSize > 8) {
          projectStatus.textContent = "Revisa los datos: largo mínimo " +
            formatNumber(getMinimumHouseLength(Number.isInteger(bedrooms) && bedrooms >= 1 && bedrooms <= 6 ? bedrooms : 1, floors)) +
            " m para esa cantidad de dormitorios (máximo 30 m), ancho de 5 a 24 m, altura de 2,4 a 4 m, 1–2 pisos, ventanas según el largo disponible (máximo " +
            getMaximumWindowCount(length) + " por piso), dormitorios por piso según largo y cantidad de niveles, y práctica grupal de 1–8 personas.";
          return;
        }
        Object.assign(project, {
          name: name,
          length: length,
          width: width,
          height: height,
          floors: floors,
          bedrooms: bedrooms,
          windowsPerFloor: windowsPerFloor,
          windowPlacements: resizeWindowPlacements(project.windowPlacements, {
            length: length,
            width: width,
            height: height,
            floors: floors,
            bedrooms: bedrooms,
            windowsPerFloor: windowsPerFloor
          }),
          groupSize: groupSize
        });
        const recommendedCrew = getRecommendedCrew(project);
        planning.stages.forEach(function (item) { item.workers = recommendedCrew; });
        syncProjectQuantities(true);
        updateProjectDisplay();
        renderMaterialEditor();
        renderPlanningTable();
        resetStage();
        renderSavings();
        renderBudget();
        const saved = saveConfiguration(projectStatus, "Datos guardados. La práctica se reinició para usar la nueva configuración.");
        if (!saved) projectStatus.textContent += " Los datos siguen activos hasta cerrar esta pestaña.";
      }

      function saveStageMaterials() {
        const stageIndex = Number(document.getElementById("materialStage").value || 0);
        const stage = stages[stageIndex];
        const rows = Array.from(document.querySelectorAll("#materialEditor tbody tr"));
        const materials = [];
        for (let index = 0; index < rows.length; index++) {
          const row = rows[index];
          const getValue = function (field) { return row.querySelector('[data-field="' + field + '"]').value.trim(); };
          const name = getValue("name");
          const net = Number(getValue("net"));
          const waste = Number(getValue("waste"));
          const unit = getValue("unit");
          const unitPrice = Number(getValue("unitPrice"));
          if (!name || !Number.isFinite(net) || net < 0 || net > 1000000000 || !Number.isFinite(waste) ||
              waste < 0 || waste > 100 || !Number.isFinite(unitPrice) || unitPrice < 0 ||
              unitPrice > 1000000000 || !unit || name.length > 80 || unit.length > 20) {
            materialStatus.textContent = "Revisa los datos: cantidad neta y precio deben ser ≥ 0; desperdicio entre 0 % y 100 %; nombre y unidad obligatorios.";
            row.querySelector('[data-field="name"]').focus();
            return;
          }
          const previous = stage.materials.find(function (material) { return material.key === row.dataset.key; });
          const quantities = calculateMaterialQuantities(net, waste, unit);
          materials.push(Object.assign({}, previous || {}, {
            key: row.dataset.key,
            name: name,
            net: net,
            amount: quantities.amount,
            requested: quantities.requested,
            unit: unit,
            unitPrice: unitPrice,
            waste: waste,
            budgetItem: true
          }));
        }
        const includedInOtherLines = stage.materials.filter(function (material) { return material.budgetItem === false; });
        stage.materials = includedInOtherLines.concat(materials);
        materialDrafts[stageIndex] = materials.map(function (material) { return Object.assign({}, material); });
        resetStage();
        renderSavings();
        renderQuantityDetails();
        renderMaterialEditor();
        renderBudget();
        const saved = saveConfiguration(materialStatus, "Materiales, desperdicios y precios guardados. El presupuesto usa estos mismos valores.");
        if (!saved) materialStatus.textContent += " Los cambios siguen activos hasta cerrar esta pestaña.";
      }

      function restoreDefaults() {
        if (!window.confirm("¿Restaurar los datos y materiales iniciales? Se borrarán los cambios guardados.")) return;
        Object.assign(project, defaultProject);
        floorFinish = "tile";
        exteriorPaintColor = "#f0ede3";
        interiorPaintColor = "#e7d8bd";
        planning.dailyWage = defaultPlanning.dailyWage;
        planning.stages = defaultPlanning.stages.map(function (item) { return Object.assign({}, item); });
        stages.forEach(function (stage, index) {
          stage.materials = defaultMaterials[index].map(function (material) { return Object.assign({}, material); });
          materialDrafts[index] = null;
        });
        syncProjectQuantities(true);
        document.getElementById("materialStage").value = "0";
        updateProjectDisplay();
        renderPlanningTable();
        resetStage();
        renderSavings();
        renderMaterialEditor();
        projectStatus.textContent = "";
        materialStatus.textContent = "";
        planningStatus.textContent = "";
        renderBudget();
        if (saveConfiguration(projectStatus, "Se restauraron y guardaron los datos iniciales.")) {
          materialStatus.textContent = "Materiales iniciales restaurados.";
        }
      }

      function openReport() {
        const total = Object.values(state.consumed).reduce(function (sum, value) { return sum + value; }, 0);
        const reportPlanning = readPlanningForm();
        const estimate = reportPlanning ? calculateEstimate(reportPlanning) : null;
        const uniqueMaterials = [];
        const seen = {};
        const totalsByKey = {};
        const basesByKey = {};
        stages.forEach(function (stage, stageIndex) {
          currentStageMaterials(stageIndex).forEach(function (material) {
            const id = consumptionId(stageIndex, material);
            const reportId = reportMaterialId(material);
            totalsByKey[reportId] = (totalsByKey[reportId] || 0) + (state.consumed[id] || 0);
            basesByKey[reportId] = (basesByKey[reportId] || 0) + material.amount;
            if (!seen[reportId]) {
              seen[reportId] = true;
              uniqueMaterials.push(material);
            }
          });
        });
        const rows = uniqueMaterials.filter(function (material) {
          return isBudgetMaterial(material) && totalsByKey[reportMaterialId(material)] > 0;
        }).map(function (material) {
          const reportId = reportMaterialId(material);
          return "<tr><td>" + escapeHtml(material.name) + "</td><td>" + formatQuantity(totalsByKey[reportId], material.unit) + " " + escapeHtml(material.unit) + "</td><td>" + formatQuantity(basesByKey[reportId], material.unit) + " " + escapeHtml(material.unit) + "</td></tr>";
        }).join("");
        document.getElementById("reportTitle").textContent = "Reporte · " + project.name;
        document.getElementById("reportSummary").innerHTML =
          '<div><span>Acciones completadas</span><strong>' + stages.reduce(function (sum, stage, index) { return sum + state.progress[index]; }, 0) + " / " + stages.reduce(function (sum, stage) { return sum + stage.actions; }, 0) + '</strong></div>' +
          '<div><span>Vivienda</span><strong>' + project.floors + (project.floors === 1 ? " piso" : " pisos") +
              " · " + project.bedrooms * project.floors + (project.bedrooms * project.floors === 1 ? " dormitorio" : " dormitorios") + '</strong></div>' +
          '<div><span>Observaciones</span><strong>' + state.errors + '</strong></div>' +
          '<div><span>Materiales registrados</span><strong>' + (total ? "Sí" : "No") + '</strong></div>' +
          '<div><span>Presupuesto estimado</span><strong>' + (estimate ? formatMoney(estimate.totalMaterials + estimate.totalLabor + estimate.totalEquipment) : "No disponible") + '</strong></div>' +
          '<div><span>Días laborables estimados</span><strong>' + (estimate ? formatNumber(estimate.totalDays) + " · pendientes: " + formatNumber(estimate.remainingDays) : "No disponible") + '</strong></div>' +
          '<div class="report-materials"><h3>Presupuesto por etapa</h3>' +
          (estimate ? '<table class="data-table"><thead><tr><th>Etapa</th><th>Materiales y servicios</th><th>Mano de obra</th><th>Alquiler de equipos</th><th>Total</th></tr></thead><tbody>' +
            stages.map(function (stage, index) {
              const item = estimate.stages[index];
              return "<tr><td>" + escapeHtml(stage.name) + "</td><td>" + formatMoney(item.materialCost) + "</td><td>" + formatMoney(item.laborCost) +
                "</td><td>" + formatMoney(item.equipmentCost) + "</td><td>" + formatMoney(item.totalCost) + "</td></tr>";
            }).join("") + "</tbody></table>" : "<p>Completa los datos de personal y jornada para calcular el presupuesto.</p>") +
          '<h3>Material consumido</h3><table class="data-table"><thead><tr><th>Material consumido</th><th>Consumo acumulado</th><th>Base de etapa completa</th></tr></thead><tbody>' + rows +
          "</tbody></table><p class=\"notice\">Reporte del proyecto " + escapeHtml(project.name) + ". Cantidades basadas en los datos guardados en esta sesión; validar con el docente y la normativa local.</p></div>";
        reportModal.classList.add("open");
      }

      function downloadReport() {
        const reportPlanning = readPlanningForm();
        const estimate = reportPlanning ? calculateEstimate(reportPlanning) : null;
        const allMaterials = [];
        const seen = {};
        const totalsByKey = {};
        const basesByKey = {};
        stages.forEach(function (stage, stageIndex) {
          currentStageMaterials(stageIndex).forEach(function (material) {
            const id = consumptionId(stageIndex, material);
            const reportId = reportMaterialId(material);
            totalsByKey[reportId] = (totalsByKey[reportId] || 0) + (state.consumed[id] || 0);
            basesByKey[reportId] = (basesByKey[reportId] || 0) + material.amount;
            if (isBudgetMaterial(material) && !seen[reportId]) {
              seen[reportId] = true;
              allMaterials.push(material);
            }
          });
        });
        const rows = [
          ["Reporte de práctica ObraAR", project.name],
          ["Fecha", new Date().toLocaleString("es-EC")],
          ["Dimensiones", formatNumber(project.length) + " × " + formatNumber(project.width) + " m por piso"],
          ["Pisos", project.floors],
          ["Dormitorios", project.bedrooms + " por piso · " + project.bedrooms * project.floors + " total"],
          ["Altura de muros", formatNumber(project.height) + " m"],
          ["Acabado del piso", floorFinish === "tile" ? "Baldosa cerámica" : "Cemento afinado y pulido"],
          ["Pintura exterior", describePaintColor(exteriorPaintColor)],
          ["Pintura interior", describePaintColor(interiorPaintColor)],
          ["Modo", isEvaluation() ? "Evaluación" : "Guiado"],
          ["Acciones completadas", stages.reduce(function (sum, stage, index) { return sum + state.progress[index]; }, 0) + " / " + stages.reduce(function (sum, stage) { return sum + stage.actions; }, 0)],
          ["Observaciones registradas", state.errors],
          ["Presupuesto estimado (USD)", estimate ? formatNumber(estimate.totalMaterials + estimate.totalLabor + estimate.totalEquipment) : "No disponible"],
          ["Duración estimada (días laborables)", estimate ? formatNumber(estimate.totalDays) : "No disponible"],
          ["Duración pendiente (días laborables)", estimate ? formatNumber(estimate.remainingDays) : "No disponible"],
          [],
          ["Presupuesto por etapa", "Materiales y servicios (USD)", "Mano de obra (USD)", "Alquiler de equipos (USD)", "Total (USD)"]
        ];
        if (estimate) {
          stages.forEach(function (stage, index) {
            const item = estimate.stages[index];
            rows.push([stage.name, formatNumber(item.materialCost), formatNumber(item.laborCost), formatNumber(item.equipmentCost), formatNumber(item.totalCost)]);
          });
        }
        rows.push([], 
          ["Material", "Cantidad consumida", "Unidad", "Base de etapa completa"]
        );
        allMaterials.forEach(function (material) {
          const reportId = reportMaterialId(material);
          if (totalsByKey[reportId]) rows.push([material.name, formatQuantity(totalsByKey[reportId], material.unit), material.unit, formatQuantity(basesByKey[reportId], material.unit)]);
        });
        rows.push([], ["Nota", "Duraciones didácticas estimadas a partir de las horas configuradas y el personal por etapa. Validar costos, rendimientos y normativa local."]);
        const csv = "\uFEFF" + rows.map(function (row) { return row.map(function (value) { return '"' + String(value).replace(/"/g, '""') + '"'; }).join(";"); }).join("\r\n");
        const link = document.createElement("a");
        const downloadUrl = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        link.href = downloadUrl;
        link.download = "reporte-obraar.csv";
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(function () { URL.revokeObjectURL(downloadUrl); }, 1000);
      }

      actionButton.addEventListener("click", advance);
      document.getElementById("resetButton").addEventListener("click", resetStage);
      document.getElementById("saveProject").addEventListener("click", saveProjectData);
      document.getElementById("windowToEdit").addEventListener("change", function (event) {
        selectedWindowIndex = Number(event.currentTarget.value) || 0;
        updateWindowPlacementForm();
      });
      document.querySelectorAll(".window-placement-choice").forEach(function (button) {
        button.addEventListener("click", function () {
          const expanded = button.getAttribute("aria-expanded") !== "true";
          document.querySelectorAll(".window-placement-choice").forEach(function (otherButton) {
            otherButton.setAttribute("aria-expanded", "false");
            document.getElementById(otherButton.getAttribute("aria-controls")).hidden = true;
          });
          button.setAttribute("aria-expanded", String(expanded));
          document.getElementById(button.getAttribute("aria-controls")).hidden = !expanded;
          window.dispatchEvent(new Event("obraar:cancel-window-placement"));
        });
      });
      window.addEventListener("obraar:window-placement", function (event) {
        const detail = event.detail;
        if (!detail || !Array.isArray(detail.placements) ||
            detail.placements.length !== project.windowsPerFloor ||
            detail.placements.some(function (placement) {
              return !placement || ["front", "back", "left", "right"].indexOf(placement.wall) === -1 ||
                !Number.isFinite(placement.position) || placement.position < 0 || placement.position > 1;
            })) {
          console.error("Se recibió una ubicación de ventana no válida desde la escena 3D.", detail);
          projectStatus.textContent = "No se pudo guardar la ubicación: revisa la ventana elegida e inténtalo de nuevo.";
          return;
        }
        project.windowPlacements = resizeWindowPlacements(detail.placements, project);
        syncProjectQuantities(false);
        updateWindowPlacementControls();
        renderMaterialEditor();
        renderBudget();
        dispatchSceneState();
        saveConfiguration(projectStatus, "Ubicación de ventanas guardada; marcos, vidrio e instalación mantienen el total configurado.");
      });
      document.getElementById("saveMaterials").addEventListener("click", saveStageMaterials);
      document.getElementById("savePlanning").addEventListener("click", savePlanning);
      function saveFinishSelection() {
        floorFinish = document.getElementById("floorFinish").value === "concrete" ? "concrete" : "tile";
        syncProjectQuantities(false);
        updateLayoutSpecs();
        renderMaterialEditor();
        resetStage();
        renderSavings();
        saveConfiguration(projectStatus, "Acabado del piso guardado junto con sus cantidades y costo.");
      }
      document.getElementById("floorFinish").addEventListener("change", saveFinishSelection);
      document.getElementById("includeFurnishings").addEventListener("change", function (event) {
        project.includeFurnishings = event.currentTarget.checked;
        dispatchSceneState();
        renderBudget();
        saveConfiguration(projectStatus, project.includeFurnishings
          ? "Muebles y equipamiento opcional incluidos en el modelo y presupuesto."
          : "Muebles y equipamiento opcional excluidos del modelo y presupuesto.");
      });
      document.getElementById("projectBedrooms").addEventListener("change", updateMinimumLengthHelp);
      document.getElementById("projectFloors").addEventListener("change", updateMinimumLengthHelp);
      document.getElementById("projectWindows").addEventListener("change", updateMinimumLengthHelp);
      document.getElementById("projectWidth").addEventListener("input", updateWindowPlacementControlAvailability);
      document.getElementById("projectHeight").addEventListener("input", updateWindowPlacementControlAvailability);
      document.getElementById("projectLength").addEventListener("input", updateMinimumLengthHelp);
      function savePaintSelection() {
        exteriorPaintColor = document.getElementById("exteriorPaintColor").value;
        interiorPaintColor = document.getElementById("interiorPaintColor").value;
        updateLayoutSpecs();
        dispatchSceneState();
        saveConfiguration(projectStatus, "Colores de fachada e interior guardados y aplicados al modelo.");
      }
      document.getElementById("exteriorPaintColor").addEventListener("change", savePaintSelection);
      document.getElementById("interiorPaintColor").addEventListener("change", savePaintSelection);
      document.getElementById("planningTable").addEventListener("input", function () {
        planningStatus.textContent = "Cambios pendientes de guardar.";
        renderBudget();
      });
      document.getElementById("dailyWage").addEventListener("input", function () {
        planningStatus.textContent = "Cambios pendientes de guardar.";
        renderBudget();
      });
      document.getElementById("restoreDefaults").addEventListener("click", restoreDefaults);
      document.getElementById("materialStage").addEventListener("change", function () {
        captureMaterialDraft();
        quantityActive = Number(document.getElementById("materialStage").value || 0);
        materialStatus.textContent = "";
        renderQuantityDetails();
        renderMaterialEditor();
        renderSavings();
        renderBudget();
      });
      document.getElementById("materialEditor").addEventListener("input", function () {
        captureMaterialDraft();
        renderQuantityDetails();
        renderSavings();
        renderBudget();
        materialStatus.textContent = "Vista previa actualizada. Guarda esta etapa para aplicar las cantidades y el presupuesto.";
      });
      document.getElementById("addMaterial").addEventListener("click", function () {
        const stageIndex = Number(document.getElementById("materialStage").value || 0);
        captureMaterialDraft();
        if (!materialDrafts[stageIndex]) materialDrafts[stageIndex] = [];
        materialDrafts[stageIndex].push({
          key: createMaterialKey(),
          name: "Nuevo material",
          net: 0,
          amount: 0,
          requested: 0,
          unit: "u",
          unitPrice: 0,
          waste: 0,
          budgetItem: true
        });
        renderMaterialEditor();
        materialStatus.textContent = "Edita el nuevo material y guarda los cambios.";
      });
      modeToggle.addEventListener("click", function () {
        document.body.classList.toggle("evaluation");
        const unguided = isEvaluation();
        modeToggle.setAttribute("aria-pressed", String(unguided));
        modeToggle.textContent = unguided ? "Volver a la guía" : "Practicar sin guía";
        modeToggle.title = unguided ? "Vuelve a mostrar las instrucciones de cada etapa" : "Oculta las instrucciones para practicar sin guía";
        modeToggle.nextElementSibling.textContent = unguided
          ? "Vuelve a mostrar las instrucciones de cada etapa."
          : "Oculta las instrucciones y muestra las verificaciones.";
        renderDetails();
      });
      document.getElementById("closeReport").addEventListener("click", function () { reportModal.classList.remove("open"); });
      document.getElementById("downloadReport").addEventListener("click", downloadReport);
      reportModal.addEventListener("click", function (event) { if (event.target === reportModal) reportModal.classList.remove("open"); });
      document.querySelectorAll("[data-view]").forEach(function (button) {
        button.addEventListener("click", function () { changeView(button.dataset.view); });
      });
      canvas.addEventListener("pointerdown", function (event) {
        viewState.pointerId = event.pointerId;
        viewState.lastX = event.clientX;
        viewState.lastY = event.clientY;
        canvas.classList.add("dragging");
        canvas.setPointerCapture(event.pointerId);
      });
      canvas.addEventListener("pointermove", function (event) {
        if (viewState.pointerId !== event.pointerId) return;
        const dx = event.clientX - viewState.lastX;
        const dy = event.clientY - viewState.lastY;
        viewState.lastX = event.clientX;
        viewState.lastY = event.clientY;
        updateViewPan(dx, dy);
      });
      function stopViewDrag(event) {
        if (viewState.pointerId !== event.pointerId) return;
        viewState.pointerId = null;
        canvas.classList.remove("dragging");
      }
      canvas.addEventListener("pointerup", stopViewDrag);
      canvas.addEventListener("pointercancel", stopViewDrag);
      canvas.addEventListener("wheel", function (event) {
        event.preventDefault();
        changeView(event.deltaY < 0 ? "zoom-in" : "zoom-out");
      }, { passive: false });
      window.addEventListener("resize", resizeCanvas);
      window.addEventListener("obraar:request-estimate", dispatchSceneEstimate);
      window.addEventListener("obraar:request-state", dispatchSceneState);
      loadConfiguration();
      if (recalculateQuantitiesOnLoad) syncProjectQuantities(true);
      updateProjectDisplay();
      renderMaterialStageOptions();
      renderMaterialEditor();
      renderPlanningTable();
      renderSavings();
      render();
      resizeCanvas();
    }());

