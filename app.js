// ChronoPack - Lógica de Aplicación
// Control de Tiempos para Packing Frigorífico

// Configuración de Etapas del Proceso Totales en la Planta
const STAGES = {
  "1_ingreso_romana": { id: "1_ingreso_romana", name: "Portería Romana - Ingreso", label: "Romana In", order: 1 },
  "2_salida_romana_a_recepcion": { id: "2_salida_romana_a_recepcion", name: "Salida Romana hacia Recepción", label: "Hacia Recepción", order: 2 },
  "3_ingreso_recepcion": { id: "3_ingreso_recepcion", name: "Ingreso a Recepción", label: "Recepción In", order: 3 },
  "4_salida_recepcion": { id: "4_salida_recepcion", name: "Salida de Recepción", label: "Recepción Out", order: 4 },
  "5_ingreso_patio_carga": { id: "5_ingreso_patio_carga", name: "Ingreso Patio de Carga (Andén Fruta)", label: "Patio Fruta In", order: 5 },
  "6_salida_patio_carga": { id: "6_salida_patio_carga", name: "Salida de Patio de Carga", label: "Patio Fruta Out", order: 6 },
  "5_ingreso_patio_envases": { id: "5_ingreso_patio_envases", name: "Ingreso Patio de Envases", label: "Patio Bins In", order: 7 },
  "6_salida_patio_envases": { id: "6_salida_patio_envases", name: "Salida de Patio de Envases", label: "Patio Bins Out", order: 8 },
  "7_amarrado_carga": { id: "7_amarrado_carga", name: "Zona de Amarrado de Carga", label: "Amarrado", order: 9 },
  "8_ingreso_romana_salida": { id: "8_ingreso_romana_salida", name: "Romana - Pesaje Salida", label: "Romana Out", order: 10 },
  "9_salida_romana_final": { id: "9_salida_romana_final", name: "Salida Romana (Egreso Planta)", label: "Egreso", order: 11 }
};

// Mapa de Nombres de Tipos de Operación
const OPERATION_TYPES = {
  "carga_fruta": "Carga de Fruta Estándar",
  "cargar_envases": "Solo Cargar Envases",
  "dejar_envases": "Solo Dejar Envases",
  "dejar_fruta_cargar_envases": "Dejar Fruta y Cargar Envases"
};

// Rutas de Checkpoints por Tipo de Operación
const FLOWS = {
  "carga_fruta": [
    "1_ingreso_romana",
    "2_salida_romana_a_recepcion",
    "3_ingreso_recepcion",
    "4_salida_recepcion",
    "5_ingreso_patio_carga",
    "6_salida_patio_carga",
    "7_amarrado_carga",
    "8_ingreso_romana_salida",
    "9_salida_romana_final"
  ],
  "cargar_envases": [
    "1_ingreso_romana",
    "2_salida_romana_a_recepcion",
    "3_ingreso_recepcion",
    "4_salida_recepcion",
    "5_ingreso_patio_envases",
    "6_salida_patio_envases",
    "7_amarrado_carga",
    "8_ingreso_romana_salida",
    "9_salida_romana_final"
  ],
  "dejar_envases": [
    "1_ingreso_romana",
    "2_salida_romana_a_recepcion",
    "3_ingreso_recepcion",
    "4_salida_recepcion",
    "5_ingreso_patio_envases",
    "6_salida_patio_envases",
    "8_ingreso_romana_salida",
    "9_salida_romana_final"
  ],
  "dejar_fruta_cargar_envases": [
    "1_ingreso_romana",
    "2_salida_romana_a_recepcion",
    "3_ingreso_recepcion",
    "4_salida_recepcion",
    "5_ingreso_patio_carga",
    "6_salida_patio_carga",
    "5_ingreso_patio_envases",
    "6_salida_patio_envases",
    "7_amarrado_carga",
    "8_ingreso_romana_salida",
    "9_salida_romana_final"
  ]
};

// Datos del Estado de la Aplicación
let appState = {
  activeTrucks: [],  // Camiones actualmente dentro de la planta
  history: [],       // Camiones que ya salieron de la planta
  slaSettings: {     // Tiempos máximos por etapa en minutos
    "1_ingreso_romana": 15,
    "2_salida_romana_a_recepcion": 10,
    "3_ingreso_recepcion": 30,
    "4_salida_recepcion": 15,
    "5_ingreso_patio_carga": 120,
    "6_salida_patio_carga": 10,
    "5_ingreso_patio_envases": 60,
    "6_salida_patio_envases": 10,
    "7_amarrado_carga": 45,
    "8_ingreso_romana_salida": 10,
    "9_salida_romana_final": 15
  }
};

// Instancias Globales
let qrCodeGenerator = null;
let html5QrcodeScanner = null;

// Inicialización de la Aplicación al Cargar el DOM
document.addEventListener("DOMContentLoaded", () => {
  // Cargar datos desde localStorage
  loadStateFromLocalStorage();

  // Inicializar Iconos Lucide
  lucide.createIcons();

  // Iniciar Reloj del Sistema
  setInterval(updateSystemTime, 1000);
  updateSystemTime();

  // Iniciar Ticker de Actualización de Duraciones de Camiones (cada 10s)
  setInterval(() => {
    renderActiveTrucksTable();
    updateKPIs();
  }, 10000);

  // Configurar Navegación por Pestañas
  setupNavigation();

  // Configurar Controladores de Eventos
  setupEventListeners();

  // Renderizar Vistas Iniciales
  renderActiveTrucksTable();
  renderHistoryTable();
  updateKPIs();
  renderStagesAnalytics();
  populateSlaForm();
  updateSimulatorDropdown();
});

// === LOCAL STORAGE & PERSISTENCE ===
function saveStateToLocalStorage() {
  localStorage.setItem("chronopack_state", JSON.stringify(appState));
}

function loadStateFromLocalStorage() {
  const saved = localStorage.getItem("chronopack_state");
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed.activeTrucks) appState.activeTrucks = parsed.activeTrucks;
      if (parsed.history) appState.history = parsed.history;
      if (parsed.slaSettings) appState.slaSettings = { ...appState.slaSettings, ...parsed.slaSettings };
    } catch (e) {
      console.error("Error cargando base de datos local:", e);
    }
  }
}

// === SYSTEM TIME ===
function updateSystemTime() {
  const timeEl = document.getElementById("current-time");
  if (timeEl) {
    const now = new Date();
    timeEl.innerText = now.toLocaleString("es-CL", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });
  }
}

// === NAVIGATION ===
function setupNavigation() {
  const tabs = document.querySelectorAll(".nav-tab");
  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      // Quitar clase activa a todas las pestañas
      tabs.forEach(t => t.classList.remove("active"));
      // Ocultar todos los contenidos de pestaña
      document.querySelectorAll(".tab-content").forEach(content => {
        content.classList.remove("active");
      });

      // Activar la pestaña seleccionada
      tab.classList.add("active");
      const tabId = `tab-${tab.getAttribute("data-tab")}`;
      const contentEl = document.getElementById(tabId);
      if (contentEl) contentEl.classList.add("active");

      // Detener cámara si se cambia de la pestaña de operador
      if (tab.getAttribute("data-tab") !== "operador") {
        stopCameraScanner();
      } else {
        updateSimulatorDropdown(); // Mantener dropdown de operador fresco
      }
    });
  });
}

// === EVENT LISTENERS ===
function setupEventListeners() {
  // Formulario de Registro de Entrada
  const regForm = document.getElementById("registration-form");
  if (regForm) {
    regForm.addEventListener("submit", handleRegistration);
  }

  // Selector de Checkpoint del Operador
  const checkpointSelect = document.getElementById("op-checkpoint");
  if (checkpointSelect) {
    checkpointSelect.addEventListener("change", () => {
      handleCheckpointChange();
      updateSimulatorDropdown();
    });
  }

  // Cámara Escáner QR
  const btnStartCam = document.getElementById("btn-start-camera");
  if (btnStartCam) {
    btnStartCam.addEventListener("click", startCameraScanner);
  }
  const btnStopCam = document.getElementById("btn-stop-camera");
  if (btnStopCam) {
    btnStopCam.addEventListener("click", stopCameraScanner);
  }

  // Simulador de Escaneo
  const simSelect = document.getElementById("sim-truck-select");
  if (simSelect) {
    simSelect.addEventListener("change", handleSimulatorSelection);
  }
  const btnSimulate = document.getElementById("btn-simulate-scan");
  if (btnSimulate) {
    btnSimulate.addEventListener("click", triggerSimulatedScan);
  }

  // Procesamiento Manual
  const btnManual = document.getElementById("btn-manual-submit");
  if (btnManual) {
    btnManual.addEventListener("click", triggerManualScan);
  }

  // Guardar SLA Settings
  const slaForm = document.getElementById("sla-settings-form");
  if (slaForm) {
    slaForm.addEventListener("submit", handleSlaSave);
  }

  // Botón Generar Mock Data
  const btnMock = document.getElementById("btn-generate-mock-data");
  if (btnMock) {
    btnMock.addEventListener("click", generateMockData);
  }

  // Botón Reiniciar Base de Datos
  const btnReset = document.getElementById("btn-reset-database");
  if (btnReset) {
    btnReset.addEventListener("click", resetDatabase);
  }

  // Búsqueda de Camiones Activos
  const searchInput = document.getElementById("search-active-trucks");
  if (searchInput) {
    searchInput.addEventListener("input", renderActiveTrucksTable);
  }

  // Exportación a CSV
  const btnExport = document.getElementById("btn-export-csv");
  if (btnExport) {
    btnExport.addEventListener("click", exportHistoryToCSV);
  }

  // Cerrar Modal
  const btnCloseModal = document.getElementById("btn-close-modal");
  if (btnCloseModal) {
    btnCloseModal.addEventListener("click", closeModal);
  }
  const overlay = document.getElementById("modal-overlay");
  if (overlay) {
    overlay.addEventListener("click", closeModal);
  }
}

// === TRUCK REGISTRATION (QR GENERATION) ===
function handleRegistration(e) {
  e.preventDefault();

  const plateInput = document.getElementById("reg-plate");
  const driverInput = document.getElementById("reg-driver");
  const rutInput = document.getElementById("reg-rut");
  const carrierInput = document.getElementById("reg-carrier");
  const exporterInput = document.getElementById("reg-exporter");
  const cargoTypeInput = document.getElementById("reg-cargo-type");
  const operationInput = document.getElementById("reg-operation");
  const weightInput = document.getElementById("reg-weight");

  let plate = plateInput.value.trim().toUpperCase();

  // Validar patente chilena básica:
  const cleanPlate = plate.replace(/[^A-Z0-9]/g, '');
  const plateRegex = /^([A-Z]{4}\d{2}|[A-Z]{2}\d{4})$/;
  
  if (!plateRegex.test(cleanPlate)) {
    showToast("Error de Patente", "La patente debe cumplir con el formato chileno válido (Ej: ABCD-12 o AB-1234)", "danger");
    return;
  }

  // Dar formato visual con guion si no lo tiene
  if (cleanPlate.length === 6) {
    plate = cleanPlate.substring(0, 4) + "-" + cleanPlate.substring(4);
  }

  // Crear Objeto Camión
  const now = Date.now();
  const truckId = "CP-" + now.toString().slice(-6); // ID corto único para el QR

  const newTruck = {
    id: truckId,
    plate: plate,
    driver: driverInput.value.trim(),
    rut: rutInput.value.trim() || "No Registrado",
    carrier: carrierInput.value.trim(),
    exporter: exporterInput.value.trim() || "S/E",
    cargoType: cargoTypeInput.value,
    operationType: operationInput.value, // Nuevo: Guarda el tipo de flujo
    weightIn: weightInput.value ? parseFloat(weightInput.value) : null,
    weightOut: null,
    dock: null,
    currentStage: "registrado",
    registeredAt: now,
    logs: [
      { stage: "registrado", timestamp: now, label: "Pre-Registro Exitoso" }
    ]
  };

  // Agregar a la lista de activos
  appState.activeTrucks.unshift(newTruck);
  saveStateToLocalStorage();

  // Mostrar slip QR
  displayQrSlip(newTruck);

  // Limpiar formulario (excepto operación por comodidad si registran varios)
  const prevOp = operationInput.value;
  document.getElementById("registration-form").reset();
  operationInput.value = prevOp;

  // Actualizar tablas y simuladores
  renderActiveTrucksTable();
  updateKPIs();
  updateSimulatorDropdown();

  showToast("Camión Registrado", `Camión ${plate} registrado con ID ${truckId}`, "success");
}

function displayQrSlip(truck) {
  const placeholder = document.querySelector(".qr-slip-placeholder");
  const content = document.getElementById("qr-slip-content");
  
  if (placeholder) placeholder.classList.add("hidden");
  if (content) content.classList.remove("hidden");

  // Rellenar valores en el ticket
  document.getElementById("slip-val-id").innerText = `#${truck.id}`;
  document.getElementById("slip-val-operation").innerText = OPERATION_TYPES[truck.operationType] || truck.operationType;
  document.getElementById("slip-val-plate").innerText = truck.plate;
  document.getElementById("slip-val-driver").innerText = truck.driver;
  document.getElementById("slip-val-carrier").innerText = truck.carrier;
  
  const formattedDate = new Date(truck.registeredAt).toLocaleDateString("es-CL") + " " + 
                        new Date(truck.registeredAt).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" });
  document.getElementById("slip-val-time").innerText = formattedDate;

  // Generar QR Code
  const qrContainer = document.getElementById("qrcode");
  qrContainer.innerHTML = ""; // Limpiar anterior
  
  qrCodeGenerator = new QRCode(qrContainer, {
    text: truck.id,
    width: 150,
    height: 150,
    colorDark: "#0f172a",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H
  });
}

// === SCANNER & CHECKPOINTS OPERATOR ===
function handleCheckpointChange() {
  const chk = document.getElementById("op-checkpoint").value;
  const weightGroup = document.getElementById("extra-weight-group");
  const dockGroup = document.getElementById("extra-dock-group");

  // Ocultar campos adicionales por defecto
  weightGroup.classList.add("hidden");
  dockGroup.classList.add("hidden");

  // Mostrar según etapa
  if (chk === "1_ingreso_romana" || chk === "8_ingreso_romana_salida") {
    weightGroup.classList.remove("hidden");
  } else if (chk === "4_salida_recepcion" || chk === "5_ingreso_patio_carga" || chk === "5_ingreso_patio_envases") {
    dockGroup.classList.remove("hidden");
  }
}

// Simulator Selector
function handleSimulatorSelection() {
  const truckId = document.getElementById("sim-truck-select").value;
  const infoBox = document.getElementById("sim-truck-info");
  const btnSimulate = document.getElementById("btn-simulate-scan");

  if (!truckId) {
    infoBox.classList.add("hidden");
    btnSimulate.disabled = true;
    return;
  }

  const truck = appState.activeTrucks.find(t => t.id === truckId);
  if (!truck) return;

  infoBox.classList.remove("hidden");
  btnSimulate.disabled = false;

  document.getElementById("sim-info-driver").innerText = truck.driver;
  
  // Mostrar etapa actual
  let currentStageText = "Pre-Registro";
  if (truck.currentStage !== "registrado") {
    currentStageText = STAGES[truck.currentStage].name;
  }
  document.getElementById("sim-info-stage").innerText = currentStageText;

  // Determinar próxima etapa
  const nextStage = getNextStage(truck);
  const nextEl = document.getElementById("sim-info-next");
  if (nextStage) {
    nextEl.innerText = STAGES[nextStage].name;
    nextEl.className = "badge stage-tag";
  } else {
    nextEl.innerText = "Ninguna (Ciclo Completo)";
    nextEl.className = "badge on-time";
  }

  // Pre-cargar valores sugeridos en los inputs si corresponde
  const checkpointSelect = document.getElementById("op-checkpoint");
  if (nextStage) {
    checkpointSelect.value = nextStage;
    handleCheckpointChange();
  }
}

// Retorna el ID de la siguiente etapa en base a la actual y el tipo de flujo
function getNextStage(truckOrStage, currentStage) {
  let operationType = "carga_fruta";
  let stage = truckOrStage;

  // Firma 1: getNextStage(truckObj)
  if (typeof truckOrStage === "object" && truckOrStage !== null) {
    operationType = truckOrStage.operationType || "carga_fruta";
    stage = truckOrStage.currentStage;
  } 
  // Firma 2: getNextStage(stageKey, operationType)
  else if (arguments.length === 2) {
    operationType = arguments[1] || "carga_fruta";
    stage = arguments[0];
  }
  
  const flow = FLOWS[operationType] || FLOWS.carga_fruta;
  if (stage === "registrado") return flow[0];
  
  const currentIndex = flow.indexOf(stage);
  if (currentIndex !== -1 && currentIndex < flow.length - 1) {
    return flow[currentIndex + 1];
  }
  return null;
}

// Disparar Escaneo Simulado
function triggerSimulatedScan() {
  const truckId = document.getElementById("sim-truck-select").value;
  if (!truckId) return;

  processScannedQR(truckId);
}

// Disparar Escaneo Manual por ID
function triggerManualScan() {
  const input = document.getElementById("manual-qr-code");
  const truckId = input.value.trim();
  
  if (!truckId) {
    showToast("Error", "Ingrese un ID de camión válido", "warning");
    return;
  }

  processScannedQR(truckId);
  input.value = "";
}

// CAMERA QR SCANNER
function startCameraScanner() {
  const btnStart = document.getElementById("btn-start-camera");
  const btnStop = document.getElementById("btn-stop-camera");

  btnStart.classList.add("hidden");
  btnStop.classList.remove("hidden");

  // Iniciar scanner
  html5QrcodeScanner = new Html5Qrcode("camera-scanner");
  html5QrcodeScanner.start(
    { facingMode: "environment" },
    {
      fps: 10,
      qrbox: { width: 220, height: 220 }
    },
    qrCodeMessage => {
      // Escaneo exitoso
      processScannedQR(qrCodeMessage);
      stopCameraScanner();
      showToast("QR Detectado", `Escaneo exitoso del código: ${qrCodeMessage}`, "success");
    },
    errorMessage => {
      // Silenciar errores comunes de escaneo
    }
  ).catch(err => {
    showToast("Error de Cámara", "No se pudo acceder a la cámara: " + err, "danger");
    stopCameraScanner();
  });
}

function stopCameraScanner() {
  const btnStart = document.getElementById("btn-start-camera");
  const btnStop = document.getElementById("btn-stop-camera");

  if (html5QrcodeScanner) {
    html5QrcodeScanner.stop().then(() => {
      html5QrcodeScanner = null;
      btnStart.classList.remove("hidden");
      btnStop.classList.add("hidden");
      document.getElementById("camera-scanner").innerHTML = ""; // Limpiar contenedor
    }).catch(err => {
      console.error(err);
    });
  } else {
    btnStart.classList.remove("hidden");
    btnStop.classList.add("hidden");
  }
}

// PROCESAR QR ESCANEADO (MÁQUINA DE ESTADOS DINÁMICA)
function processScannedQR(truckId) {
  // Buscar camión activo
  const truckIndex = appState.activeTrucks.findIndex(t => t.id === truckId);
  
  if (truckIndex === -1) {
    // Comprobar si ya está en el historial
    const inHistory = appState.history.some(t => t.id === truckId);
    if (inHistory) {
      showToast("Camión Despachado", "Este camión ya completó el ciclo y salió de la planta.", "warning");
    } else {
      showToast("QR Inválido", `No se encontró ningún camión activo con ID: ${truckId}`, "danger");
    }
    return;
  }

  const truck = appState.activeTrucks[truckIndex];
  const selectedCheckpoint = document.getElementById("op-checkpoint").value;
  const flow = FLOWS[truck.operationType] || FLOWS.carga_fruta;

  // Validar si el checkpoint seleccionado es parte del flujo de este camión
  if (!flow.includes(selectedCheckpoint)) {
    const opLabel = OPERATION_TYPES[truck.operationType] || truck.operationType;
    showToast("Punto Inválido", `Este camión no pasa por esa etapa debido a su operación: ${opLabel}`, "danger");
    return;
  }
  
  // Validar si el camión ya está en este checkpoint o posterior
  if (truck.currentStage === selectedCheckpoint) {
    showToast("Operación Repetida", `El camión ${truck.plate} ya fue escaneado en: ${STAGES[selectedCheckpoint].name}`, "warning");
    return;
  }

  // Validaciones del orden del flujo
  const selectedIdx = flow.indexOf(selectedCheckpoint);
  let currentIdx = -1;
  if (truck.currentStage !== "registrado") {
    currentIdx = flow.indexOf(truck.currentStage);
  }

  if (selectedIdx < currentIdx) {
    showToast("Flujo Incorrecto", `El camión ya pasó por esa etapa o se encuentra en una etapa posterior: ${STAGES[truck.currentStage].name}`, "danger");
    return;
  }

  // Registrar datos extra en base al checkpoint
  let extraWeight = null;
  let extraDock = null;

  if (selectedCheckpoint === "1_ingreso_romana" || selectedCheckpoint === "8_ingreso_romana_salida") {
    const weightVal = document.getElementById("op-weight").value;
    if (weightVal) extraWeight = parseFloat(weightVal);
  } else if (selectedCheckpoint === "4_salida_recepcion" || selectedCheckpoint === "5_ingreso_patio_carga" || selectedCheckpoint === "5_ingreso_patio_envases") {
    const dockVal = document.getElementById("op-dock").value;
    if (dockVal) extraDock = dockVal.trim();
  }

  // Generar nuevo log
  const now = Date.now();
  const lastLog = truck.logs[truck.logs.length - 1];
  const durationMs = now - lastLog.timestamp;
  const durationMins = Math.round(durationMs / 60000 * 10) / 10; // decimales de minutos

  const newLog = {
    stage: selectedCheckpoint,
    timestamp: now,
    label: STAGES[selectedCheckpoint].name,
    durationMinutes: durationMins
  };

  // Rellenar valores en el camión según la etapa
  if (selectedCheckpoint === "1_ingreso_romana" && extraWeight) {
    truck.weightIn = extraWeight;
  }
  if (selectedCheckpoint === "8_ingreso_romana_salida" && extraWeight) {
    truck.weightOut = extraWeight;
  }
  if (extraDock) {
    truck.dock = extraDock;
  }

  // Agregar log al camión
  truck.logs.push(newLog);
  truck.currentStage = selectedCheckpoint;

  // Verificar si es la etapa final (Salida definitiva de Romana / Planta)
  if (selectedCheckpoint === "9_salida_romana_final") {
    truck.completedAt = now;
    
    // Mover desde activos a historial
    appState.activeTrucks.splice(truckIndex, 1);
    appState.history.unshift(truck);
    
    showToast("Ciclo Completado", `Camión ${truck.plate} despachado exitosamente de la planta.`, "success");
  } else {
    showToast("Punto Registrado", `${truck.plate} avanzado a: ${STAGES[selectedCheckpoint].name}`, "success");
  }

  // Guardar estado
  saveStateToLocalStorage();

  // Limpiar inputs extra
  document.getElementById("op-weight").value = "";
  document.getElementById("op-dock").value = "";

  // Actualizar UI
  renderActiveTrucksTable();
  renderHistoryTable();
  updateKPIs();
  renderStagesAnalytics();
  updateSimulatorDropdown();
  handleSimulatorSelection(); // Actualiza detalle en simulador si estaba seleccionado
}

// === VIEW RENDERING (DASHBOARD & DETAILS) ===

// Renderizar Tabla de Camiones Activos
function renderActiveTrucksTable() {
  const tbody = document.getElementById("active-trucks-body");
  if (!tbody) return;

  const searchQuery = document.getElementById("search-active-trucks").value.toLowerCase().trim();

  // Filtrar camiones activos
  const filtered = appState.activeTrucks.filter(truck => {
    return truck.plate.toLowerCase().includes(searchQuery) ||
           truck.driver.toLowerCase().includes(searchQuery) ||
           truck.carrier.toLowerCase().includes(searchQuery);
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr class="empty-row">
        <td colspan="8">No se encontraron camiones activos en planta.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = "";

  filtered.forEach(truck => {
    const now = Date.now();
    const lastLog = truck.logs[truck.logs.length - 1];
    
    // Duración en etapa actual
    const stageDurationMs = now - lastLog.timestamp;
    const stageDurationMins = Math.floor(stageDurationMs / 60000);
    
    // Duración total en planta
    const totalDurationMs = now - truck.registeredAt;
    const totalHours = Math.floor(totalDurationMs / 3600000);
    const totalMins = Math.floor((totalDurationMs % 3600000) / 60000);

    // Obtener SLA y verificar si excede
    let isDelayed = false;
    let slaLimit = 0;
    if (truck.currentStage !== "registrado") {
      slaLimit = appState.slaSettings[truck.currentStage] || 30;
      if (stageDurationMins > slaLimit) {
        isDelayed = true;
      }
    }

    const stageLabel = truck.currentStage === "registrado" ? "Pre-Registrado" : STAGES[truck.currentStage].label;
    const currentStageName = truck.currentStage === "registrado" ? "Registrado (Pre-entrada)" : STAGES[truck.currentStage].name;
    const opType = truck.operationType || "carga_fruta";
    const opLabel = OPERATION_TYPES[opType] || opType;

    const row = document.createElement("tr");
    if (isDelayed) row.className = "row-delayed";

    row.innerHTML = `
      <td>
        <strong>${truck.plate}</strong>
        <div style="font-size:0.75rem; color:var(--text-light); font-weight:600;">${opLabel}</div>
      </td>
      <td>
        <div class="td-driver">${truck.driver}</div>
        <div class="td-subtext">${truck.carrier}</div>
      </td>
      <td><span class="cargo-type-label">${truck.cargoType}</span></td>
      <td>
        <span class="badge stage-tag" title="${currentStageName}">${stageLabel}</span>
        ${truck.dock ? `<div class="td-subtext" style="color:var(--primary); font-weight:700;"><i data-lucide="container" style="width:12px;height:12px;display:inline;margin-right:2px;"></i>${truck.dock}</div>` : ""}
      </td>
      <td class="${isDelayed ? 'text-danger font-bold' : ''}" style="white-space: nowrap;">
        <div>${stageDurationMins} min</div>
        ${slaLimit ? `<div class="td-subtext">SLA: ${slaLimit}m</div>` : ''}
      </td>
      <td style="white-space: nowrap;">${totalHours}h ${totalMins}m</td>
      <td>
        <span class="badge ${isDelayed ? 'delayed' : 'on-time'}">
          ${isDelayed ? 'Retrasado' : 'A Tiempo'}
        </span>
      </td>
      <td>
        <button class="btn btn-secondary btn-sm" onclick="showTruckDetails('${truck.id}')" style="padding:0.4rem 0.8rem; font-size:0.8rem;">
          <i data-lucide="eye" style="width:14px;height:14px;display:inline;vertical-align:middle;"></i> Ver Flujo
        </button>
      </td>
    `;
    tbody.appendChild(row);
  });

  // Re-inicializar iconos para nuevos botones
  lucide.createIcons();
}

// Renderizar Tabla de Historial (Despachados)
function renderHistoryTable() {
  const tbody = document.getElementById("history-trucks-body");
  if (!tbody) return;

  if (appState.history.length === 0) {
    tbody.innerHTML = `
      <tr class="empty-row">
        <td colspan="10">No hay registros históricos aún.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = "";

  appState.history.forEach(truck => {
    const totalDurationMs = truck.completedAt - truck.registeredAt;
    const totalHours = Math.floor(totalDurationMs / 3600000);
    const totalMins = Math.floor((totalDurationMs % 3600000) / 60000);

    // Calcular el tiempo de amarrado si pasó por ahí
    const amarradoLog = truck.logs.find(l => l.stage === "7_amarrado_carga");
    let amarradoTime = "-";
    if (amarradoLog && amarradoLog.durationMinutes !== undefined) {
      amarradoTime = `${Math.round(amarradoLog.durationMinutes)} min`;
    }

    // Calcular peso neto
    let netWeight = "-";
    if (truck.weightIn !== null && truck.weightOut !== null) {
      netWeight = `${Math.abs(truck.weightOut - truck.weightIn)} kg`;
    }
    const opType = truck.operationType || "carga_fruta";
    const opLabel = OPERATION_TYPES[opType] || opType;

    const row = document.createElement("tr");
    row.innerHTML = `
      <td>
        <strong>${truck.plate}</strong>
        <div style="font-size:0.75rem; color:var(--text-light); font-weight:600;">${opLabel}</div>
      </td>
      <td>${truck.driver}</td>
      <td>${truck.carrier}</td>
      <td>${truck.cargoType}</td>
      <td>${truck.weightIn !== null ? truck.weightIn + ' kg' : '-'}</td>
      <td>${truck.weightOut !== null ? truck.weightOut + ' kg' : '-'}</td>
      <td><strong>${netWeight}</strong></td>
      <td><span class="badge stage-tag">${amarradoTime}</span></td>
      <td><strong>${totalHours}h ${totalMins}m</strong></td>
      <td>
        <button class="btn btn-secondary btn-sm" onclick="showTruckDetails('${truck.id}', true)" style="padding:0.4rem 0.8rem; font-size:0.8rem;">
          <i data-lucide="eye" style="width:14px;height:14px;display:inline;vertical-align:middle;"></i> Detalles
        </button>
      </td>
    `;
    tbody.appendChild(row);
  });

  lucide.createIcons();
}

// Actualizar KPIs del Dashboard
function updateKPIs() {
  // 1. En planta
  const kpiInPlant = document.getElementById("kpi-in-plant");
  if (kpiInPlant) kpiInPlant.innerText = appState.activeTrucks.length;

  // 2. Retrasados
  let delayedCount = 0;
  const now = Date.now();
  appState.activeTrucks.forEach(t => {
    if (t.currentStage !== "registrado") {
      const lastLog = t.logs[t.logs.length - 1];
      const stageMins = (now - lastLog.timestamp) / 60000;
      const limit = appState.slaSettings[t.currentStage] || 30;
      if (stageMins > limit) {
        delayedCount++;
      }
    }
  });
  const kpiDelayed = document.getElementById("kpi-delayed");
  if (kpiDelayed) kpiDelayed.innerText = delayedCount;

  // 3. Tiempo Promedio de Estadía total (en base a Historial)
  const kpiAvgTime = document.getElementById("kpi-avg-time");
  if (kpiAvgTime) {
    if (appState.history.length === 0) {
      kpiAvgTime.innerText = "0h 0m";
    } else {
      let totalMs = 0;
      appState.history.forEach(t => {
        totalMs += (t.completedAt - t.registeredAt);
      });
      const avgMs = totalMs / appState.history.length;
      const hours = Math.floor(avgMs / 3600000);
      const mins = Math.floor((avgMs % 3600000) / 60000);
      kpiAvgTime.innerText = `${hours}h ${mins}m`;
    }
  }

  // 4. Tiempo promedio de amarrado (Etapa 7)
  const kpiAvgStrap = document.getElementById("kpi-avg-strap");
  if (kpiAvgStrap) {
    let totalStrapMins = 0;
    let count = 0;

    appState.history.forEach(t => {
      const log = t.logs.find(l => l.stage === "7_amarrado_carga");
      if (log && log.durationMinutes) {
        totalStrapMins += log.durationMinutes;
        count++;
      }
    });

    appState.activeTrucks.forEach(t => {
      const log = t.logs.find(l => l.stage === "7_amarrado_carga");
      // Si ya pasó de esa etapa en su flujo
      const flow = FLOWS[t.operationType] || FLOWS.carga_fruta;
      const currentIdx = flow.indexOf(t.currentStage);
      const strapIdx = flow.indexOf("7_amarrado_carga");
      
      const isPast = t.currentStage !== "registrado" && strapIdx !== -1 && currentIdx > strapIdx;
      if (isPast && log && log.durationMinutes) {
        totalStrapMins += log.durationMinutes;
        count++;
      }
    });

    if (count === 0) {
      kpiAvgStrap.innerText = "0m";
    } else {
      kpiAvgStrap.innerText = `${Math.round(totalStrapMins / count)}m`;
    }
  }
}

// Analítica por Etapa (Cuellos de Botella)
function renderStagesAnalytics() {
  const container = document.getElementById("stages-stats-container");
  if (!container) return;

  container.innerHTML = "";

  // Calcular el tiempo promedio por cada etapa
  Object.keys(STAGES).forEach(stageKey => {
    const stage = STAGES[stageKey];
    let sumMins = 0;
    let count = 0;

    // Recopilar tiempos de duración grabados en los logs al entrar a la etapa siguiente
    // o al completar el log
    appState.history.forEach(truck => {
      const nextStageKey = getNextStage(stageKey, truck.operationType);
      if (nextStageKey) {
        const nextLog = truck.logs.find(l => l.stage === nextStageKey);
        if (nextLog && nextLog.durationMinutes !== undefined) {
          sumMins += nextLog.durationMinutes;
          count++;
        }
      } else {
        // Para la última etapa (9), la duración está registrada en su propio log
        const lastLog = truck.logs.find(l => l.stage === stageKey);
        if (lastLog && lastLog.durationMinutes !== undefined) {
          sumMins += lastLog.durationMinutes;
          count++;
        }
      }
    });

    appState.activeTrucks.forEach(truck => {
      const nextStageKey = getNextStage(stageKey, truck.operationType);
      if (nextStageKey) {
        const nextLog = truck.logs.find(l => l.stage === nextStageKey);
        if (nextLog && nextLog.durationMinutes !== undefined) {
          sumMins += nextLog.durationMinutes;
          count++;
        }
      }
    });

    const avg = count > 0 ? Math.round(sumMins / count) : 0;
    const limit = appState.slaSettings[stageKey] || 30;
    
    // Calcular porcentaje de llenado de la barra (ej: max 100% de la meta SLA)
    const pct = limit > 0 ? Math.min(100, (avg / limit) * 100) : 0;

    // Determinar color de la barra
    let barColorClass = "normal";
    if (avg > limit) {
      barColorClass = "critical";
    } else if (avg > limit * 0.75) {
      barColorClass = "warning";
    }

    const item = document.createElement("div");
    item.className = "stage-stat-item";
    item.innerHTML = `
      <div class="stage-stat-info">
        <span class="stage-name">${stage.name}</span>
        <span class="stage-value"><strong>${avg}m</strong> / ${limit}m limit</span>
      </div>
      <div class="stage-bar-bg">
        <div class="stage-bar-fill ${barColorClass}" style="width: ${pct}%"></div>
      </div>
    `;
    container.appendChild(item);
  });
}

// Mostrar Detalle del Flujo de un Camión (Modal con timeline dinámico)
window.showTruckDetails = function(truckId, isFromHistory = false) {
  const modal = document.getElementById("truck-modal");
  const modalBody = document.getElementById("modal-body-content");
  
  if (!modal || !modalBody) return;

  let truck = null;
  if (isFromHistory) {
    truck = appState.history.find(t => t.id === truckId);
  } else {
    truck = appState.activeTrucks.find(t => t.id === truckId);
  }

  if (!truck) return;

  // Generar HTML del Timeline
  let timelineHtml = "";
  
  // Agregar etapa de pre-registro
  const regDate = new Date(truck.registeredAt);
  timelineHtml += `
    <div class="timeline-item completed">
      <div class="timeline-badge-container">
        <div class="timeline-badge"></div>
      </div>
      <div class="timeline-content">
        <div class="timeline-info">
          <h4>Registro Inicial de Camión</h4>
          <p>QR Único Generado e Impreso</p>
        </div>
        <div class="timeline-meta">
          <div class="timeline-time">${regDate.toLocaleTimeString("es-CL", {hour:"2-digit", minute:"2-digit"})}</div>
          <div class="timeline-duration">-</div>
        </div>
      </div>
    </div>
  `;

  // Iterar por las etapas específicas del flujo de este camión
  const flow = FLOWS[truck.operationType] || FLOWS.carga_fruta;
  flow.forEach(stageKey => {
    const stage = STAGES[stageKey];
    const log = truck.logs.find(l => l.stage === stageKey);
    
    let itemClass = "";
    let timeStr = "--:--";
    let durationStr = "";

    if (log) {
      itemClass = "completed";
      timeStr = new Date(log.timestamp).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" });
      
      if (log.durationMinutes !== undefined) {
        durationStr = `Demoró: ${Math.round(log.durationMinutes)} min`;
      }
    } else if (truck.currentStage !== "registrado" && stageKey === truck.currentStage && !isFromHistory) {
      itemClass = "active";
      // Calcular tiempo transcurrido en vivo
      const elapsed = Math.floor((Date.now() - truck.logs[truck.logs.length - 1].timestamp) / 60000);
      durationStr = `En curso: ${elapsed} min`;
    }

    timelineHtml += `
      <div class="timeline-item ${itemClass}">
        <div class="timeline-badge-container">
          <div class="timeline-badge"></div>
        </div>
        <div class="timeline-content">
          <div class="timeline-info">
            <h4>${stage.name}</h4>
            <p>${log ? 'Escaneado por Operador' : 'Pendiente'}</p>
          </div>
          <div class="timeline-meta">
            <div class="timeline-time">${timeStr}</div>
            <div class="timeline-duration">${durationStr}</div>
          </div>
        </div>
      </div>
    `;
  });

  const opLabel = OPERATION_TYPES[truck.operationType] || truck.operationType;

  // Rellenar Cuerpo del Modal
  modalBody.innerHTML = `
    <div class="truck-detail-header">
      <div class="detail-item">
        <span>Patente</span>
        <strong>${truck.plate}</strong>
      </div>
      <div class="detail-item">
        <span>Tipo de Operación</span>
        <strong style="color:var(--primary);">${opLabel}</strong>
      </div>
      <div class="detail-item">
        <span>Chofer / Transportista</span>
        <strong>${truck.driver}</strong>
        <div style="font-size: 0.75rem; color: var(--text-muted);">${truck.carrier}</div>
      </div>
      <div class="detail-item">
        <span>Tipo de Carga</span>
        <strong>${truck.cargoType}</strong>
      </div>
      <div class="detail-item">
        <span>Peso Entrada</span>
        <strong>${truck.weightIn !== null ? truck.weightIn + ' kg' : '-'}</strong>
      </div>
      <div class="detail-item">
        <span>Peso Salida</span>
        <strong>${truck.weightOut !== null ? truck.weightOut + ' kg' : '-'}</strong>
      </div>
      <div class="detail-item">
        <span>Peso Neto</span>
        <strong>${(truck.weightIn !== null && truck.weightOut !== null) ? Math.abs(truck.weightOut - truck.weightIn) + ' kg' : '-'}</strong>
      </div>
    </div>
    
    <h3>Línea de Tiempo del Recorrido (Flujo de Checkpoints)</h3>
    <div class="timeline">
      ${timelineHtml}
    </div>
  `;

  modal.classList.remove("hidden");
  lucide.createIcons();
};

function closeModal() {
  const modal = document.getElementById("truck-modal");
  if (modal) modal.classList.add("hidden");
}

// === SIMULATOR PANEL DROPDOWN (FILTRADO POR CHECKPOINT) ===
function updateSimulatorDropdown() {
  const select = document.getElementById("sim-truck-select");
  if (!select) return;

  const selectedCheckpoint = document.getElementById("op-checkpoint").value;
  const currentValue = select.value;
  select.innerHTML = '<option value="">-- Seleccionar Camión --</option>';

  appState.activeTrucks.forEach(truck => {
    const flow = FLOWS[truck.operationType] || FLOWS.carga_fruta;
    const chkIdx = flow.indexOf(selectedCheckpoint);

    // Solo mostrar camiones que requieran pasar por este checkpoint y no lo hayan pasado aún
    if (chkIdx !== -1) {
      const currentIdx = truck.currentStage === "registrado" ? -1 : flow.indexOf(truck.currentStage);
      
      if (currentIdx < chkIdx) {
        const opt = document.createElement("option");
        opt.value = truck.id;
        
        let stageName = "Pre-Registro";
        if (truck.currentStage !== "registrado") {
          stageName = STAGES[truck.currentStage].label;
        }
        const opLabel = OPERATION_TYPES[truck.operationType] || truck.operationType;
        opt.innerText = `${truck.plate} - ${truck.driver} [${opLabel}] (${stageName})`;
        select.appendChild(opt);
      }
    }
  });

  // Intentar mantener selección si el camión sigue en el selector filtrado
  if (currentValue && Array.from(select.options).some(o => o.value === currentValue)) {
    select.value = currentValue;
  } else {
    // Si ya no está en la lista filtrada, resetear el panel
    const infoBox = document.getElementById("sim-truck-info");
    const btnSimulate = document.getElementById("btn-simulate-scan");
    if (infoBox) infoBox.classList.add("hidden");
    if (btnSimulate) btnSimulate.disabled = true;
  }
}

// === CONFIGURATION (SLA SETUP) ===
function populateSlaForm() {
  Object.keys(STAGES).forEach((stageKey, idx) => {
    const val = appState.slaSettings[stageKey];
    const input = document.getElementById(`sla-${idx + 1}`);
    if (input) {
      input.value = val;
    }
  });
}

function handleSlaSave(e) {
  e.preventDefault();

  Object.keys(STAGES).forEach((stageKey, idx) => {
    const input = document.getElementById(`sla-${idx + 1}`);
    if (input) {
      appState.slaSettings[stageKey] = parseInt(input.value);
    }
  });

  saveStateToLocalStorage();
  renderActiveTrucksTable();
  renderStagesAnalytics();
  showToast("Configuración Guardada", "Límites de tiempo SLA actualizados exitosamente.", "success");
}

// === TOAST SYSTEM ===
function showToast(title, message, type = "success") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  
  let iconName = "info";
  if (type === "success") iconName = "check-circle";
  if (type === "warning") iconName = "alert-circle";
  if (type === "danger") iconName = "x-circle";

  toast.innerHTML = `
    <i data-lucide="${iconName}"></i>
    <div class="toast-content">
      <h4>${title}</h4>
      <p>${message}</p>
    </div>
  `;

  container.appendChild(toast);
  lucide.createIcons();

  // Eliminar después de 4 segundos
  setTimeout(() => {
    toast.style.animation = "slideIn 0.3s reverse ease";
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 4000);
}

// === EXPORT TO CSV (CON COLUMNA TIPO OPERACION) ===
function exportHistoryToCSV() {
  if (appState.history.length === 0) {
    showToast("Sin Registros", "No hay camiones en el historial para exportar.", "warning");
    return;
  }

  // Generar cabeceras
  let csvContent = "\ufeff"; // BOM UTF-8
  csvContent += "ID Camion;Patente;Tipo Operacion;Chofer;RUT;Transportista;Exportadora;Tipo de Carga;Peso Entrada (kg);Peso Salida (kg);Peso Neto (kg);T. Registro;T. Amarrado (min);Estadia Total (min)\r\n";

  appState.history.forEach(t => {
    const netWeight = (t.weightIn !== null && t.weightOut !== null) ? Math.abs(t.weightOut - t.weightIn) : "";
    const regTime = new Date(t.registeredAt).toLocaleString("es-CL");
    const totalDurationMins = Math.round((t.completedAt - t.registeredAt) / 60000);

    // Duración de amarrado
    const amarradoLog = t.logs.find(l => l.stage === "7_amarrado_carga");
    const amarradoVal = amarradoLog ? Math.round(amarradoLog.durationMinutes) : "";
    const opType = t.operationType || "carga_fruta";
    const opLabel = OPERATION_TYPES[opType] || opType;

    const row = [
      t.id,
      t.plate,
      `"${opLabel}"`,
      t.driver,
      t.rut,
      t.carrier,
      t.exporter,
      t.cargoType,
      t.weightIn !== null ? t.weightIn : "",
      t.weightOut !== null ? t.weightOut : "",
      netWeight,
      `"${regTime}"`,
      amarradoVal,
      totalDurationMins
    ].join(";");

    csvContent += row + "\r\n";
  });

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  
  const dateStr = new Date().toISOString().substring(0, 10);
  link.setAttribute("href", url);
  link.setAttribute("download", `Reporte_Control_Tiempos_${dateStr}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  showToast("Archivo Generado", "Se ha exportado el reporte CSV exitosamente", "success");
}

// === MOCK DATA GENERATOR FOR DEMO (ACTUALIZADO A FLUJOS DIVERSOS) ===
function generateMockData() {
  const now = Date.now();
  
  appState.activeTrucks = [];
  appState.history = [];

  // 1. Crear Camiones Históricos (Despachados)
  const historyData = [
    {
      id: "CP-15220",
      plate: "FL-GT-88",
      driver: "Pedro González Silva",
      rut: "10.456.789-2",
      carrier: "Transportes Valparaíso",
      exporter: "Prize",
      cargoType: "Cerezas",
      operationType: "carga_fruta", // Flujo 1
      weightIn: 15200,
      weightOut: 32400,
      dock: "Andén 2",
      currentStage: "9_salida_romana_final",
      registeredAt: now - 180 * 60000,
      completedAt: now - 30 * 60000,
      logs: [
        { stage: "registrado", timestamp: now - 180 * 60000, durationMinutes: 0 },
        { stage: "1_ingreso_romana", timestamp: now - 170 * 60000, durationMinutes: 10 },
        { stage: "2_salida_romana_a_recepcion", timestamp: now - 165 * 60000, durationMinutes: 5 },
        { stage: "3_ingreso_recepcion", timestamp: now - 155 * 60000, durationMinutes: 10 },
        { stage: "4_salida_recepcion", timestamp: now - 145 * 60000, durationMinutes: 10 },
        { stage: "5_ingreso_patio_carga", timestamp: now - 140 * 60000, durationMinutes: 5 },
        { stage: "6_salida_patio_carga", timestamp: now - 70 * 60000, durationMinutes: 70 },
        { stage: "7_amarrado_carga", timestamp: now - 45 * 60000, durationMinutes: 25 },
        { stage: "8_ingreso_romana_salida", timestamp: now - 35 * 60000, durationMinutes: 10 },
        { stage: "9_salida_romana_final", timestamp: now - 30 * 60000, durationMinutes: 5 }
      ]
    },
    {
      id: "CP-15221",
      plate: "KRT-890",
      driver: "Mauricio Rojas Vera",
      rut: "15.321.654-K",
      carrier: "Rojas Cargo",
      exporter: "S/E",
      cargoType: "Vacío / Retorno",
      operationType: "dejar_envases", // Flujo 3 (Omitió amarrado)
      weightIn: 22800,
      weightOut: 14800,
      dock: "Sector Envases 3",
      currentStage: "9_salida_romana_final",
      registeredAt: now - 120 * 60000,
      completedAt: now - 40 * 60000,
      logs: [
        { stage: "registrado", timestamp: now - 120 * 60000, durationMinutes: 0 },
        { stage: "1_ingreso_romana", timestamp: now - 110 * 60000, durationMinutes: 10 },
        { stage: "2_salida_romana_a_recepcion", timestamp: now - 105 * 60000, durationMinutes: 5 },
        { stage: "3_ingreso_recepcion", timestamp: now - 95 * 60000, durationMinutes: 10 },
        { stage: "4_salida_recepcion", timestamp: now - 90 * 60000, durationMinutes: 5 },
        { stage: "5_ingreso_patio_envases", timestamp: now - 85 * 60000, durationMinutes: 5 },
        { stage: "6_salida_patio_envases", timestamp: now - 50 * 60000, durationMinutes: 35 },
        { stage: "8_ingreso_romana_salida", timestamp: now - 45 * 60000, durationMinutes: 5 },
        { stage: "9_salida_romana_final", timestamp: now - 40 * 60000, durationMinutes: 5 }
      ]
    }
  ];

  // 2. Crear Camiones Activos en Planta (En distintas etapas y flujos)
  const activeData = [
    {
      id: "CP-15222",
      plate: "PL-SD-12",
      driver: "Cristian Donoso Pino",
      rut: "12.876.543-9",
      carrier: "Trans-Packing Ltda",
      exporter: "Prize",
      cargoType: "Uva",
      operationType: "carga_fruta",
      weightIn: 16100,
      weightOut: null,
      dock: null,
      currentStage: "1_ingreso_romana",
      registeredAt: now - 8 * 60000,
      logs: [
        { stage: "registrado", timestamp: now - 8 * 60000, durationMinutes: 0 },
        { stage: "1_ingreso_romana", timestamp: now - 5 * 60000, durationMinutes: 3 }
      ]
    },
    {
      id: "CP-15223",
      plate: "GH-JK-99",
      driver: "Eduardo Fuentes Soto",
      rut: "14.990.223-1",
      carrier: "Transportes Fuentes",
      exporter: "Proservice S.A.",
      cargoType: "Cerezas",
      operationType: "dejar_fruta_cargar_envases", // Flujo Doble
      weightIn: 34500,
      weightOut: null,
      dock: "Andén 1",
      currentStage: "5_ingreso_patio_carga", // Descargando fruta
      registeredAt: now - 45 * 60000,
      logs: [
        { stage: "registrado", timestamp: now - 45 * 60000, durationMinutes: 0 },
        { stage: "1_ingreso_romana", timestamp: now - 35 * 60000, durationMinutes: 10 },
        { stage: "2_salida_romana_a_recepcion", timestamp: now - 30 * 60000, durationMinutes: 5 },
        { stage: "3_ingreso_recepcion", timestamp: now - 20 * 60000, durationMinutes: 10 },
        { stage: "4_salida_recepcion", timestamp: now - 15 * 60000, durationMinutes: 5 },
        { stage: "5_ingreso_patio_carga", timestamp: now - 12 * 60000, durationMinutes: 3 }
      ]
    },
    {
      id: "CP-15224",
      plate: "ZW-XP-45",
      driver: "Roberto Muñoz Aravena",
      rut: "9.332.112-5",
      carrier: "Ruta 5 Sur Transportes",
      exporter: "Exportadora del Valle",
      cargoType: "Vacío / Retorno",
      operationType: "cargar_envases", // Solo Cargar Envases
      weightIn: 15400,
      weightOut: null,
      dock: "Sector Envases 2",
      currentStage: "5_ingreso_patio_envases",
      registeredAt: now - 75 * 60000, // Retrasado en Patio Envases (SLA es 60min, lleva 68)
      logs: [
        { stage: "registrado", timestamp: now - 75 * 60000, durationMinutes: 0 },
        { stage: "1_ingreso_romana", timestamp: now - 68 * 60000, durationMinutes: 7 },
        { stage: "2_salida_romana_a_recepcion", timestamp: now - 60 * 60000, durationMinutes: 8 },
        { stage: "3_ingreso_recepcion", timestamp: now - 50 * 60000, durationMinutes: 10 },
        { stage: "4_salida_recepcion", timestamp: now - 45 * 60000, durationMinutes: 5 },
        { stage: "5_ingreso_patio_envases", timestamp: now - 42 * 60000, durationMinutes: 3 }
      ]
    },
    {
      id: "CP-15225",
      plate: "AB-CD-12",
      driver: "Juan Pérez Pérez",
      rut: "11.111.111-1",
      carrier: "Transportes Rápidos",
      exporter: "Prize",
      cargoType: "Carozos",
      operationType: "dejar_fruta_cargar_envases", // Doble operación en amarrado
      weightIn: 32000,
      weightOut: null,
      dock: "Sector Envases A",
      currentStage: "7_amarrado_carga",
      registeredAt: now - 110 * 60000,
      logs: [
        { stage: "registrado", timestamp: now - 110 * 60000, durationMinutes: 0 },
        { stage: "1_ingreso_romana", timestamp: now - 100 * 60000, durationMinutes: 10 },
        { stage: "2_salida_romana_a_recepcion", timestamp: now - 95 * 60000, durationMinutes: 5 },
        { stage: "3_ingreso_recepcion", timestamp: now - 85 * 60000, durationMinutes: 10 },
        { stage: "4_salida_recepcion", timestamp: now - 80 * 60000, durationMinutes: 5 },
        { stage: "5_ingreso_patio_carga", timestamp: now - 75 * 60000, durationMinutes: 5 },
        { stage: "6_salida_patio_carga", timestamp: now - 45 * 60000, durationMinutes: 30 },
        { stage: "5_ingreso_patio_envases", timestamp: now - 40 * 60000, durationMinutes: 5 },
        { stage: "6_salida_patio_envases", timestamp: now - 15 * 60000, durationMinutes: 25 },
        { stage: "7_amarrado_carga", timestamp: now - 10 * 60000, durationMinutes: 5 }
      ]
    }
  ];

  appState.activeTrucks = activeData;
  appState.history = historyData;

  saveStateToLocalStorage();

  renderActiveTrucksTable();
  renderHistoryTable();
  updateKPIs();
  renderStagesAnalytics();
  updateSimulatorDropdown();

  showToast("Datos de Prueba Creados", "Se generaron 4 camiones activos con flujos dinámicos y 2 de historial.", "success");
}

// === RESET DATABASE ===
function resetDatabase() {
  if (confirm("¿Está seguro de que desea reiniciar la base de datos? Esto eliminará todos los registros históricos y camiones en planta.")) {
    appState.activeTrucks = [];
    appState.history = [];
    saveStateToLocalStorage();

    regFormReset();
    const placeholder = document.querySelector(".qr-slip-placeholder");
    const content = document.getElementById("qr-slip-content");
    if (placeholder) placeholder.classList.remove("hidden");
    if (content) content.classList.add("hidden");

    document.getElementById("op-weight").value = "";
    document.getElementById("op-dock").value = "";
    
    renderActiveTrucksTable();
    renderHistoryTable();
    updateKPIs();
    renderStagesAnalytics();
    updateSimulatorDropdown();

    showToast("Base de datos reiniciada", "Todos los registros locales han sido eliminados.", "warning");
  }
}
