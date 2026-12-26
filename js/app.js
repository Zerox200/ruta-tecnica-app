const LIMITE_PARADAS_DEMO = 6;
// Respaldo si activan modo COMPLETA sin parámetros ?lic=...&cliente=... en la URL
const ETIQUETA_LICENCIA_PRO = "Licencia RT-001 · Paul Erazo — Puesto 1 de 1 (Uso individual · No redistribuir)";

function leerParametrosLicencia() {
  try {
    const params = new URLSearchParams(window.location.search);
    const codigo = (params.get("lic") || "").trim();
    const cliente = (params.get("cliente") || "").trim();
    const modo = (params.get("modo") || "").trim().toLowerCase();

    const esCompletaPorUrl = Boolean(codigo) || modo === "pro" || modo === "completa";

    let etiqueta = ETIQUETA_LICENCIA_PRO;
    if (codigo && cliente) {
      etiqueta = `Licencia ${codigo} · ${cliente} — Puesto 1 de 1 (Uso individual · No redistribuir)`;
    } else if (codigo) {
      etiqueta = `Licencia ${codigo} — Puesto 1 de 1 (Uso individual · No redistribuir)`;
    }

    return {
      esDemo: !esCompletaPorUrl,
      etiqueta
    };
  } catch {
    return {
      esDemo: true,
      etiqueta: ETIQUETA_LICENCIA_PRO
    };
  }
}

let estadoLicencia = leerParametrosLicencia();

const STORAGE_KEY_DEMO = "zerox200_ruta_tecnica_paradas_demo_v1";
const STORAGE_KEY_PRO = "zerox200_ruta_tecnica_paradas_pro_v1";
const MONEDA_STORAGE_KEY_DEMO = "zerox200_ruta_tecnica_moneda_demo_v1";
const MONEDA_STORAGE_KEY_PRO = "zerox200_ruta_tecnica_moneda_pro_v1";

function obtenerClaveParadas() {
  return estadoLicencia && estadoLicencia.esDemo ? STORAGE_KEY_DEMO : STORAGE_KEY_PRO;
}

function obtenerClaveMoneda() {
  return estadoLicencia && estadoLicencia.esDemo ? MONEDA_STORAGE_KEY_DEMO : MONEDA_STORAGE_KEY_PRO;
}
// Solo dos estados de avance rápido: En ruta y Completado (con Pendiente al inicio)
const ESTADOS = ["Pendiente", "En ruta", "Completado"];

const formParadaEl = document.getElementById("formParada");
const listaParadasEl = document.getElementById("listaParadas");
const filtrosEl = document.getElementById("filtrosEstado");
const selectorMonedaEl = document.getElementById("selectorMoneda");
const btnReporteWhatsAppEl = document.getElementById("btnReporteWhatsApp");
const btnLimpiarCompletadasEl = document.getElementById("btnLimpiarCompletadas");
const btnNuevaJornadaEl = document.getElementById("btnNuevaJornada");

const badgeEdicionEl = document.getElementById("badgeEdicion");
const notaDemoAmableEl = document.getElementById("notaDemoAmable");
const avisoLimiteDemoEl = document.getElementById("avisoLimiteDemo");
const textoLicenciaEl = document.getElementById("textoLicencia");

const btnAbrirLogoGrandeEl = document.getElementById("btnAbrirLogoGrande");
const modalLogoEl = document.getElementById("modalLogo");
const btnCerrarModalLogoEl = document.getElementById("btnCerrarModalLogo");

const modalAgendarEl = document.getElementById("modalAgendar");
const tituloModalAgendarEl = document.getElementById("tituloModalAgendar");
const btnCerrarModalAgendarEl = document.getElementById("btnCerrarModalAgendar");
const btnCancelarAgendarEl = document.getElementById("btnCancelarAgendar");
const formAgendarEl = document.getElementById("formAgendar");
const subtituloAgendarEl = document.getElementById("subtituloAgendar");
const agendaFechaEl = document.getElementById("agendaFecha");
const agendaHoraSelectEl = document.getElementById("agendaHoraSelect");
const agendaPeriodoAmPmEl = document.getElementById("agendaPeriodoAmPm");

const avisoBannerEl = document.getElementById("avisoRutaPendiente");
const avisoTituloEl = document.getElementById("avisoTitulo");
const avisoDetalleEl = document.getElementById("avisoDetalle");
const btnVerPendientesEl = document.getElementById("btnVerPendientes");
const btnOcultarAvisoEl = document.getElementById("btnOcultarAviso");

const statTotalEl = document.getElementById("statTotal");
const statActivasEl = document.getElementById("statActivas");
const statCompletadasEl = document.getElementById("statCompletadas");
const statMontoLabelEl = document.getElementById("statMontoLabel");
const statMontoEl = document.getElementById("statMonto");
const labelMontoInputEl = document.getElementById("labelMontoInput");

function obtenerFechaHoyISO() {
  const ahora = new Date();
  const y = ahora.getFullYear();
  const m = String(ahora.getMonth() + 1).padStart(2, "0");
  const d = String(ahora.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatearFechaCorta(fechaIso) {
  if (!fechaIso) return "";
  const partes = fechaIso.split("-");
  if (partes.length !== 3) return fechaIso;
  const [y, m, d] = partes;
  const hoyIso = obtenerFechaHoyISO();
  if (fechaIso === hoyIso) return `Hoy (${d}/${m})`;
  return `${d}/${m}/${y}`;
}

function esCitaFutura(parada) {
  if (!parada || !parada.fecha) return false;
  return parada.fecha > obtenerFechaHoyISO();
}

function esCitaDeHoy(parada) {
  if (!parada) return true;
  if (!parada.fecha) return true;
  return parada.fecha <= obtenerFechaHoyISO();
}

function normalizarParada(p) {
  const fechaFallback =
    p.fecha ||
    (p.creadoEn && !Number.isNaN(new Date(p.creadoEn).getTime())
      ? (() => {
          const dt = new Date(p.creadoEn);
          return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
        })()
      : obtenerFechaHoyISO());

  const estadoLimpio = p.estado === "Reprogramado" ? "Pendiente" : (p.estado || "Pendiente");
  const montoNum = Math.max(0, Number(p.monto) || 0);
  const abonadoRaw = p.abonado !== undefined && p.abonado !== ""
    ? Math.max(0, Number(p.abonado) || 0)
    : (estadoLimpio === "Completado" ? montoNum : 0);
  const abonadoNum = Math.min(montoNum > 0 ? montoNum : abonadoRaw, abonadoRaw);
  const saldoNum = Math.max(0, montoNum - abonadoNum);

  return {
    ...p,
    fecha: fechaFallback,
    estado: estadoLimpio,
    monto: montoNum,
    abonado: abonadoNum,
    saldo: saldoNum,
    metodoPago: p.metodoPago || "Efectivo",
    momentoCobro: p.momentoCobro || (abonadoNum >= montoNum && montoNum > 0 ? "Al finalizar" : (abonadoNum > 0 ? "Abono" : "Pendiente"))
  };
}

let paradas = cargarParadas().map(normalizarParada);
let monedaActual = cargarMoneda();
let filtroActual = "TODAS";
let avisoOculto = false;
let paradaAgendandoId = null;

function cargarParadas() {
  try {
    const raw = localStorage.getItem(obtenerClaveParadas());
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function guardarParadas() {
  localStorage.setItem(obtenerClaveParadas(), JSON.stringify(paradas));
}

function cargarMoneda() {
  try {
    return localStorage.getItem(obtenerClaveMoneda()) || "$|$";
  } catch {
    return "$|$";
  }
}

function guardarMoneda(valor) {
  localStorage.setItem(obtenerClaveMoneda(), valor);
}

function obtenerInfoMoneda() {
  const [simbolo, codigo] = (monedaActual || "$|$").split("|");
  return {
    simbolo: simbolo || "$",
    codigo: codigo || ""
  };
}

function limpiarTelefono(tel) {
  return (tel || "").replace(/\D/g, "");
}

function formatearMonto(valor) {
  const num = Number(valor) || 0;
  const { simbolo, codigo } = obtenerInfoMoneda();
  const sufijo = codigo && codigo !== "$" ? ` ${codigo}` : "";
  return `${simbolo}${num.toFixed(2)}${sufijo}`;
}

function actualizarEtiquetasMoneda() {
  const { simbolo, codigo } = obtenerInfoMoneda();
  const etiqueta = codigo && codigo !== "$" ? `${simbolo} ${codigo}` : simbolo;
  statMontoLabelEl.textContent = `Estimado total (${etiqueta})`;
  labelMontoInputEl.textContent = `Monto estimado (${etiqueta})`;
}

function formatearHoraCorta(fechaIso) {
  if (!fechaIso) return "";
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) return "";
  return fecha.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function construirHoraSeleccionada(horaValor, periodo) {
  const limpio = (horaValor || "").trim();
  if (!limpio) return "";
  return `${limpio} ${periodo || "AM"}`.trim();
}

function ajustarHoraAlSelector(selectEl, horaStr) {
  if (!selectEl) return;
  if (!horaStr) {
    selectEl.value = "";
    return;
  }
  const match = horaStr.match(/^(\d{1,2}:\d{2})\s*(AM|PM)$/i);
  const candidato = match ? match[1] : horaStr.replace(/\s*(am|pm)\s*$/i, "").trim();
  const existe = Array.from(selectEl.options).some((opt) => opt.value === candidato);
  selectEl.value = existe ? candidato : "";
}

function sincronizarFechaYPeriodoPorDefecto() {
  const fechaInput = document.getElementById("fechaProgramada");
  if (fechaInput && !fechaInput.value) {
    fechaInput.value = obtenerFechaHoyISO();
  }
  const horaSel = document.getElementById("horaSelect");
  if (horaSel) {
    horaSel.value = "";
  }
  const selectPeriodo = document.getElementById("periodoAmPm");
  if (selectPeriodo) {
    selectPeriodo.value = new Date().getHours() >= 12 ? "PM" : "AM";
  }
}

function configurarModoEdicion() {
  estadoLicencia = leerParametrosLicencia();

  if (!estadoLicencia.esDemo) {
    try {
      const rawPro = localStorage.getItem(STORAGE_KEY_PRO);
      const rawDemo = localStorage.getItem(STORAGE_KEY_DEMO);
      const proVacio = !rawPro || rawPro === "[]";
      if (proVacio && rawDemo && rawDemo !== "[]") {
        localStorage.setItem(STORAGE_KEY_PRO, rawDemo);
      }

      const monedaPro = localStorage.getItem(MONEDA_STORAGE_KEY_PRO);
      const monedaDemo = localStorage.getItem(MONEDA_STORAGE_KEY_DEMO);
      if (!monedaPro && monedaDemo) {
        localStorage.setItem(MONEDA_STORAGE_KEY_PRO, monedaDemo);
      }
    } catch {
      // Ignorar errores de acceso a localStorage si ocurren
    }
  }

  paradas = cargarParadas().map(normalizarParada);
  monedaActual = cargarMoneda();
  if (selectorMonedaEl) {
    selectorMonedaEl.value = monedaActual;
  }

  if (estadoLicencia.esDemo) {
    badgeEdicionEl.textContent = "DEMO";
    badgeEdicionEl.classList.remove("pro");
    notaDemoAmableEl.classList.remove("hidden");
    btnNuevaJornadaEl.classList.add("hidden");
    textoLicenciaEl.textContent =
      "Demo pública de evaluación · La Versión Completa es de licencia individual (1 técnico por compra; no redistribuir).";
  } else {
    badgeEdicionEl.textContent = "COMPLETA";
    badgeEdicionEl.classList.add("pro");
    notaDemoAmableEl.classList.add("hidden");
    avisoLimiteDemoEl.classList.add("hidden");
    btnNuevaJornadaEl.classList.remove("hidden");
    textoLicenciaEl.textContent = estadoLicencia.etiqueta;
  }
}

function abrirModalLogo() {
  modalLogoEl.classList.remove("hidden");
}

function cerrarModalLogo() {
  modalLogoEl.classList.add("hidden");
}


// Respaldo garantizado para Agendar / Reprogramar: crea o muestra un modal limpio
// directamente en el DOM si hace falta, sin depender de reglas CSS externas que lo oculten.
function asegurarModalRespaldoAgendar() {
  let box = document.getElementById("zx2ModalAgendarDirecto");
  if (box) return box;

  box = document.createElement("div");
  box.id = "zx2ModalAgendarDirecto";
  box.style.cssText = [
    "position:fixed",
    "inset:0",
    "background:rgba(15,23,42,0.75)",
    "display:none",
    "align-items:center",
    "justify-content:center",
    "z-index:2147483647",
    "padding:16px"
  ].join(";");

  box.innerHTML = `
    <div style="background:#1e293b;color:#f8fafc;border:1px solid #334155;border-radius:12px;width:100%;max-width:380px;padding:18px;box-shadow:0 20px 40px rgba(0,0,0,0.5);font-family:system-ui,sans-serif;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <strong style="font-size:16px;">Agendar fecha y hora</strong>
        <button type="button" id="zx2CerrarAgendarBtn" style="background:transparent;color:#cbd5e1;border:1px solid #475569;border-radius:6px;padding:2px 8px;cursor:pointer;">✕</button>
      </div>
      <div id="zx2SubtituloAgendar" style="font-size:13px;color:#94a3b8;margin-bottom:12px;"></div>
      <div style="margin-bottom:10px;">
        <label style="display:block;font-size:12px;color:#cbd5e1;margin-bottom:4px;">Fecha programada</label>
        <input type="date" id="zx2FechaAgenda" style="width:100%;padding:8px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#f8fafc;" />
      </div>
      <div style="margin-bottom:14px;">
        <label style="display:block;font-size:12px;color:#cbd5e1;margin-bottom:4px;">Hora agendada</label>
        <div style="display:flex;gap:8px;">
          <select id="zx2HoraAgenda" style="flex:1;padding:8px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#f8fafc;">
            <option value="">-- Hora --</option>
            <option value="1:00">1:00</option>
            <option value="1:30">1:30</option>
            <option value="2:00">2:00</option>
            <option value="2:30">2:30</option>
            <option value="3:00">3:00</option>
            <option value="3:30">3:30</option>
            <option value="4:00">4:00</option>
            <option value="4:30">4:30</option>
            <option value="5:00">5:00</option>
            <option value="5:30">5:30</option>
            <option value="6:00">6:00</option>
            <option value="6:30">6:30</option>
            <option value="7:00">7:00</option>
            <option value="7:30">7:30</option>
            <option value="8:00">8:00</option>
            <option value="8:30">8:30</option>
            <option value="9:00">9:00</option>
            <option value="9:30">9:30</option>
            <option value="10:00">10:00</option>
            <option value="10:30">10:30</option>
            <option value="11:00">11:00</option>
            <option value="11:30">11:30</option>
            <option value="12:00">12:00</option>
            <option value="12:30">12:30</option>
          </select>
          <select id="zx2PeriodoAgenda" style="width:84px;padding:8px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#f8fafc;">
            <option value="AM">AM</option>
            <option value="PM">PM</option>
          </select>
        </div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button type="button" id="zx2CancelarAgendarBtn" style="background:#334155;color:#f8fafc;border:none;border-radius:8px;padding:8px 12px;cursor:pointer;">Cancelar</button>
        <button type="button" id="zx2GuardarAgendarBtn" style="background:#2563eb;color:#ffffff;border:none;border-radius:8px;padding:8px 14px;font-weight:600;cursor:pointer;">Guardar fecha y hora</button>
      </div>
    </div>
  `;

  document.body.appendChild(box);

  const cerrar = () => {
    paradaAgendandoId = null;
    box.style.display = "none";
  };

  box.addEventListener("click", (ev) => {
    if (ev.target === box) cerrar();
  });
  box.querySelector("#zx2CerrarAgendarBtn").addEventListener("click", cerrar);
  box.querySelector("#zx2CancelarAgendarBtn").addEventListener("click", cerrar);

  box.querySelector("#zx2GuardarAgendarBtn").addEventListener("click", () => {
    if (!paradaAgendandoId) return;
    const nuevaFecha = box.querySelector("#zx2FechaAgenda").value || obtenerFechaHoyISO();
    const horaSel = box.querySelector("#zx2HoraAgenda").value;
    const perSel = box.querySelector("#zx2PeriodoAgenda").value;
    const nuevaHora = construirHoraSeleccionada(horaSel, perSel);
    const ahoraIso = new Date().toISOString();

    paradas = paradas.map((item) => {
      if (item.id !== paradaAgendandoId) return item;
      return {
        ...item,
        fecha: nuevaFecha,
        hora: nuevaHora,
        estado: "Pendiente",
        completadoEn: "",
        actualizadoEn: ahoraIso
      };
    });

    guardarParadas();
    cerrar();
    render();
  });

  return box;
}

function abrirModalAgendar(id) {
  if (estadoLicencia && estadoLicencia.esDemo) {
    alert("La agenda de fecha y hora está disponible en la Versión Completa. En la Demo puedes probar tus paradas sin agendar citas.");
    return;
  }
  const parada = paradas.find((p) => p.id === id);
  if (!parada) return;

  paradaAgendandoId = id;
  const box = asegurarModalRespaldoAgendar();
  const subEl = box.querySelector("#zx2SubtituloAgendar");
  const fechaEl = box.querySelector("#zx2FechaAgenda");
  const horaEl = box.querySelector("#zx2HoraAgenda");
  const perEl = box.querySelector("#zx2PeriodoAgenda");

  if (subEl) {
    subEl.textContent = `${parada.cliente} · ${parada.sector}`;
  }
  if (fechaEl) {
    fechaEl.value = parada.fecha || obtenerFechaHoyISO();
  }
  if (horaEl) {
    if (parada.hora) {
      ajustarHoraAlSelector(horaEl, parada.hora);
      const match = String(parada.hora).match(/^(?:\d{1,2}:\d{2})\s*(AM|PM)$/i);
      if (match && match[2] && perEl) {
        perEl.value = String(match[2]).toUpperCase();
      } else if (perEl) {
        perEl.value = /pm/i.test(String(parada.hora)) ? "PM" : "AM";
      }
    } else {
      horaEl.value = "9:00";
      if (perEl) {
        perEl.value = new Date().getHours() >= 12 ? "PM" : "AM";
      }
    }
  }

  box.style.display = "flex";
  if (fechaEl) {
    fechaEl.focus();
  }
}

function cerrarModalAgendar() {
  paradaAgendandoId = null;
  const modalEl = document.getElementById("modalAgendar");
  if (modalEl) {
    modalEl.classList.add("hidden");
    modalEl.style.display = "none";
  }
}



function actualizarRecordatorioYTitulo() {
  const pendientes = paradas.filter((p) => p.estado !== "Completado");
  const cantidadActivas = pendientes.length;

  document.title =
    cantidadActivas > 0
      ? `(${cantidadActivas}) Ruta Técnica App — Zerox200`
      : "Ruta Técnica App — Zerox200";

  if (cantidadActivas === 0 || avisoOculto) {
    avisoBannerEl.classList.add("hidden");
    return;
  }

  const futuras = pendientes.filter((p) => esCitaFutura(p));
  const atrasadasOHoy = pendientes.filter((p) => !esCitaFutura(p));

  if (atrasadasOHoy.length > 0 && futuras.length > 0) {
    avisoTituloEl.textContent = `Tienes ${atrasadasOHoy.length} parada(s) pendiente(s) y ${futuras.length} cita(s) próxima(s).`;
  } else if (futuras.length > 0) {
    avisoTituloEl.textContent = `Tienes ${futuras.length} cita(s) agendada(s) para próximos días.`;
  } else {
    avisoTituloEl.textContent = `Tienes ${atrasadasOHoy.length} parada(s) pendiente(s) en tu ruta.`;
  }

  avisoDetalleEl.textContent =
    "Quedan guardadas automáticamente en tu navegador para que no pierdas ningún trabajo ni cobro.";

  avisoBannerEl.classList.remove("hidden");
}

function calcularTotalesFinancieros() {
  let estimado = 0;
  let cobrado = 0;
  let saldoPendiente = 0;
  let cobradoEfectivo = 0;
  let cobradoTransferencia = 0;

  paradas.forEach((raw) => {
    const p = normalizarParada(raw);
    const est = Number(p.monto) || 0;
    const ab = Number(p.abonado) || 0;
    const sal = Math.max(0, est - ab);
    estimado += est;
    cobrado += ab;
    saldoPendiente += sal;

    if (ab > 0) {
      if (p.metodoPago === "Transferencia") {
        cobradoTransferencia += ab;
      } else if (p.metodoPago === "Mixto") {
        cobradoEfectivo += ab / 2;
        cobradoTransferencia += ab / 2;
      } else {
        cobradoEfectivo += ab;
      }
    }
  });

  return { estimado, cobrado, saldoPendiente, cobradoEfectivo, cobradoTransferencia };
}

function actualizarResumen() {
  const total = paradas.length;
  const completadas = paradas.filter((p) => p.estado === "Completado").length;
  const activas = total - completadas;
  const fin = calcularTotalesFinancieros();

  actualizarEtiquetasMoneda();
  statTotalEl.textContent = total;
  statActivasEl.textContent = activas;
  statCompletadasEl.textContent = completadas;
  statMontoEl.textContent = formatearMonto(fin.estimado);

  // Compactar y mejorar rejilla de estadísticas en móvil sin tocar escritorio
  const statsGrid = statTotalEl ? statTotalEl.closest(".stats-grid, .stats, .resumen-grid") : null;
  if (statsGrid && window.innerWidth <= 640) {
    statsGrid.style.display = "grid";
    statsGrid.style.gridTemplateColumns = "repeat(2, minmax(0, 1fr))";
    statsGrid.style.gap = "8px";
  }

  let boxFin = document.getElementById("zx2CajaFinancieraDia");
  if (!boxFin && statMontoEl) {
    const contenedorBase = statsGrid || statMontoEl.parentElement;
    if (contenedorBase && contenedorBase.parentElement) {
      boxFin = document.createElement("div");
      boxFin.id = "zx2CajaFinancieraDia";
      boxFin.style.cssText = [
        "margin-top:10px",
        "padding:10px 12px",
        "border-radius:10px",
        "background:rgba(15,23,42,0.55)",
        "border:1px solid rgba(148,163,184,0.22)",
        "display:flex",
        "flex-wrap:wrap",
        "gap:8px 14px",
        "align-items:center",
        "justify-content:space-between",
        "font-size:12px"
      ].join(";");
      contenedorBase.parentElement.insertBefore(boxFin, contenedorBase.nextSibling);
    }
  }

  if (boxFin) {
    boxFin.innerHTML = `
      <span>💵 Estimado: <strong>${formatearMonto(fin.estimado)}</strong></span>
      <span>✅ Cobrado real: <strong style="color:#4ade80;">${formatearMonto(fin.cobrado)}</strong> <small style="opacity:0.8;">(Efec: ${formatearMonto(fin.cobradoEfectivo)} · Transf: ${formatearMonto(fin.cobradoTransferencia)})</small></span>
      <span>⏳ Por cobrar: <strong style="color:#fbbf24;">${formatearMonto(fin.saldoPendiente)}</strong></span>
    `;
  }
}

// Alterna únicamente entre "En ruta" y "Completado" (y vuelve a "En ruta" si ya estaba Completado)
function siguienteEstado(estadoActual) {
  if (estadoActual === "En ruta") return "Completado";
  if (estadoActual === "Completado") return "En ruta";
  return "En ruta";
}

function cambiarEstado(id) {
  const paradaActual = paradas.find((p) => p.id === id);
  if (!paradaActual) return;

  const base = normalizarParada(paradaActual);
  const nuevoEstado = siguienteEstado(base.estado);
  const ahoraIso = new Date().toISOString();

  paradas = paradas.map((raw) => {
    const p = normalizarParada(raw);
    if (p.id !== id) return p;
    const completadoEn =
      nuevoEstado === "Completado"
        ? p.completadoEn || ahoraIso
        : "";

    // Si pasa a Completado y aún no tenía abono/cobro registrado, asumimos cobro completo del monto estimado
    // (siempre editable luego desde el botón "Cobro / Saldo").
    let abonadoActualizado = p.abonado;
    let momentoActualizado = p.momentoCobro;
    if (nuevoEstado === "Completado" && p.abonado === 0 && p.monto > 0) {
      abonadoActualizado = p.monto;
      momentoActualizado = "Al finalizar";
    } else if (nuevoEstado !== "Completado" && p.momentoCobro === "Al finalizar" && p.abonado === p.monto) {
      abonadoActualizado = 0;
      momentoActualizado = "Pendiente";
    }

    const saldoActualizado = Math.max(0, (Number(p.monto) || 0) - abonadoActualizado);

    return {
      ...p,
      estado: nuevoEstado,
      abonado: abonadoActualizado,
      saldo: saldoActualizado,
      momentoCobro: momentoActualizado,
      completadoEn,
      actualizadoEn: ahoraIso
    };
  });
  guardarParadas();
  render();

  if (nuevoEstado === "Completado" && estadoLicencia && !estadoLicencia.esDemo) {
    abrirModalCobro(id);
  }
}

function asegurarModalCobro() {
  let box = document.getElementById("zx2ModalCobroDirecto");
  if (box) return box;

  box = document.createElement("div");
  box.id = "zx2ModalCobroDirecto";
  box.style.cssText = [
    "position:fixed",
    "inset:0",
    "background:rgba(15,23,42,0.75)",
    "display:none",
    "align-items:center",
    "justify-content:center",
    "z-index:2147483647",
    "padding:14px"
  ].join(";");

  box.innerHTML = `
    <div style="background:#1e293b;color:#f8fafc;border:1px solid #334155;border-radius:12px;width:100%;max-width:390px;padding:16px;box-shadow:0 20px 40px rgba(0,0,0,0.5);font-family:system-ui,sans-serif;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <strong style="font-size:15px;">Registrar cobro / abono / saldo</strong>
        <button type="button" id="zx2CerrarCobroBtn" style="background:transparent;color:#cbd5e1;border:1px solid #475569;border-radius:6px;padding:2px 8px;cursor:pointer;">✕</button>
      </div>
      <div id="zx2SubtituloCobro" style="font-size:12px;color:#94a3b8;margin-bottom:10px;"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
        <div>
          <label style="display:block;font-size:11px;color:#cbd5e1;margin-bottom:3px;">Monto acordado</label>
          <input type="number" step="0.01" min="0" id="zx2MontoAcordado" style="width:100%;padding:7px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#f8fafc;" />
        </div>
        <div>
          <label style="display:block;font-size:11px;color:#cbd5e1;margin-bottom:3px;">Cobrado / Abonado</label>
          <input type="number" step="0.01" min="0" id="zx2MontoAbonado" style="width:100%;padding:7px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#f8fafc;" />
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
        <div>
          <label style="display:block;font-size:11px;color:#cbd5e1;margin-bottom:3px;">Momento del pago</label>
          <select id="zx2MomentoPago" style="width:100%;padding:7px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#f8fafc;">
            <option value="Al finalizar">Al finalizar</option>
            <option value="Anticipado">Anticipado</option>
            <option value="Abono">Abono parcial</option>
          </select>
        </div>
        <div>
          <label style="display:block;font-size:11px;color:#cbd5e1;margin-bottom:3px;">Método de pago</label>
          <select id="zx2MetodoPago" style="width:100%;padding:7px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#f8fafc;">
            <option value="Efectivo">Efectivo</option>
            <option value="Transferencia">Transferencia</option>
            <option value="Mixto">Mixto (Efec + Transf)</option>
          </select>
        </div>
      </div>

      <div id="zx2SaldoPreview" style="font-size:12px;color:#fbbf24;margin-bottom:8px;"></div>
      <div id="zx2AccionSaldoRapida" style="display:none;margin-bottom:12px;">
        <button type="button" id="zx2PagarSaldoBtn" style="background:#0f766e;color:#ffffff;border:1px solid #14b8a6;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:600;cursor:pointer;width:100%;"></button>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button type="button" id="zx2CancelarCobroBtn" style="background:#334155;color:#f8fafc;border:none;border-radius:8px;padding:7px 12px;cursor:pointer;">Cancelar</button>
        <button type="button" id="zx2GuardarCobroBtn" style="background:#16a34a;color:#ffffff;border:none;border-radius:8px;padding:7px 14px;font-weight:600;cursor:pointer;">Guardar cobro</button>
      </div>
    </div>
  `;

  document.body.appendChild(box);

  let idEnEdicion = null;
  const cerrar = () => {
    idEnEdicion = null;
    box.style.display = "none";
  };

  const recalcularVista = () => {
    const acordado = Math.max(0, parseFloat(box.querySelector("#zx2MontoAcordado").value) || 0);
    const abonado = Math.max(0, parseFloat(box.querySelector("#zx2MontoAbonado").value) || 0);
    const accionRapidaEl = box.querySelector("#zx2AccionSaldoRapida");
    const pagarSaldoBtn = box.querySelector("#zx2PagarSaldoBtn");

    const saldo = Math.max(0, acordado - abonado);
    if (accionRapidaEl && pagarSaldoBtn) {
      if (saldo > 0) {
        accionRapidaEl.style.display = "block";
        pagarSaldoBtn.textContent = `Cobrar saldo pendiente (${formatearMonto(saldo)}) → Total cobrado: ${formatearMonto(acordado)}`;
        pagarSaldoBtn.onclick = () => {
          box.querySelector("#zx2MontoAbonado").value = acordado.toFixed(2);
          box.querySelector("#zx2MomentoPago").value = "Al finalizar";
          recalcularVista();
        };
      } else {
        accionRapidaEl.style.display = "none";
      }
    }

    if (acordado === 0) {
      box.querySelector("#zx2SaldoPreview").textContent = "Actividad de garantía / gratis ($0.00)";
    } else {
      box.querySelector("#zx2SaldoPreview").textContent =
        saldo > 0
          ? `Cobrado acumulado: ${formatearMonto(abonado)} · Saldo pendiente: ${formatearMonto(saldo)} (de ${formatearMonto(acordado)})`
          : `Total cobrado al cierre: ${formatearMonto(abonado)} · Sin saldo pendiente`;
    }
  };

  box.addEventListener("click", (ev) => {
    if (ev.target === box) cerrar();
  });
  box.querySelector("#zx2CerrarCobroBtn").addEventListener("click", cerrar);
  box.querySelector("#zx2CancelarCobroBtn").addEventListener("click", cerrar);
  box.querySelector("#zx2MontoAcordado").addEventListener("input", recalcularVista);
  box.querySelector("#zx2MontoAbonado").addEventListener("input", recalcularVista);

  box.querySelector("#zx2GuardarCobroBtn").addEventListener("click", () => {
    if (!idEnEdicion) return;
    const acordado = Math.max(0, parseFloat(box.querySelector("#zx2MontoAcordado").value) || 0);
    const abonado = Math.max(0, parseFloat(box.querySelector("#zx2MontoAbonado").value) || 0);
    const momento = box.querySelector("#zx2MomentoPago").value;
    const metodo = box.querySelector("#zx2MetodoPago").value;

    let montoFinalAjustado = acordado;
    let abonadoFinalAjustado = Math.min(acordado > 0 ? acordado : abonado, abonado);
    let saldoFinalAjustado = Math.max(0, montoFinalAjustado - abonadoFinalAjustado);

    paradas = paradas.map((raw) => {
      const p = normalizarParada(raw);
      if (p.id !== idEnEdicion) return p;
      return {
        ...p,
        monto: montoFinalAjustado,
        abonado: abonadoFinalAjustado,
        saldo: saldoFinalAjustado,
        momentoCobro: momento,
        metodoPago: metodo,
        actualizadoEn: new Date().toISOString()
      };
    });

    guardarParadas();
    cerrar();
    render();
  });

  box._abrirParaId = (id) => {
    const raw = paradas.find((x) => x.id === id);
    if (!raw) return;
    const p = normalizarParada(raw);
    idEnEdicion = id;
    box.querySelector("#zx2SubtituloCobro").textContent = `${p.cliente} · ${p.servicio}`;
    box.querySelector("#zx2MontoAcordado").value = p.monto;
    box.querySelector("#zx2MontoAbonado").value = p.abonado;
    box.querySelector("#zx2MomentoPago").value = p.momentoCobro || "Al finalizar";
    box.querySelector("#zx2MetodoPago").value = p.metodoPago || "Efectivo";

    recalcularVista();
    box.style.display = "flex";
  };

  return box;
}

function abrirModalCobro(id) {
  const box = asegurarModalCobro();
  if (box && typeof box._abrirParaId === "function") {
    box._abrirParaId(id);
  }
}

function moverParada(index, direccion) {
  const nuevoIndex = index + direccion;
  if (nuevoIndex < 0 || nuevoIndex >= paradas.length) return;
  const copia = [...paradas];
  const [item] = copia.splice(index, 1);
  copia.splice(nuevoIndex, 0, item);
  paradas = copia;
  guardarParadas();
  render();
}

function eliminarParada(id) {
  paradas = paradas.filter((p) => p.id !== id);
  if (!estadoLicencia.esDemo || paradas.length < LIMITE_PARADAS_DEMO) {
    avisoLimiteDemoEl.classList.add("hidden");
  }
  guardarParadas();
  render();
}

function escaparHTML(texto) {
  const div = document.createElement("div");
  div.textContent = texto || "";
  return div.innerHTML;
}

function activarFiltro(nuevoFiltro) {
  filtroActual = nuevoFiltro;
  filtrosEl.querySelectorAll(".chip").forEach((c) => {
    c.classList.toggle("active", c.dataset.filter === nuevoFiltro);
  });
  renderLista();
}

function obtenerParadasFiltradas() {
  if (filtroActual === "TODAS") {
    return paradas.filter((p) => p.estado !== "Completado");
  }
  if (filtroActual === "HOY") {
    return paradas.filter((p) => esCitaDeHoy(p) && p.estado !== "Completado");
  }
  if (filtroActual === "PROXIMAS") {
    return paradas.filter(
      (p) => p.estado !== "Completado" && (esCitaFutura(p) || p.estado === "Pendiente" || p.estado === "En ruta")
    );
  }
  return paradas.filter((p) => p.estado === filtroActual);
}

function renderLista() {
  const filtradas = obtenerParadasFiltradas();

  if (filtradas.length === 0) {
    listaParadasEl.innerHTML = `
      <div class="empty-state">
        No hay paradas o citas en este filtro todavía. Agrega una a la izquierda para armar tu ruta.
      </div>
    `;
    return;
  }

  listaParadasEl.innerHTML = filtradas
    .map((p) => {
      const indexReal = paradas.findIndex((item) => item.id === p.id);
      const telLimpio = limpiarTelefono(p.telefono);
      const urlWhatsApp = telLimpio
        ? `https://wa.me/${telLimpio}?text=${encodeURIComponent(
            `Hola ${p.cliente}, le saludo de servicio técnico. Le escribo por su visita de: ${p.servicio}${
              p.fecha ? ` (${formatearFechaCorta(p.fecha)})` : ""
            }${p.hora ? ` a las ${p.hora}` : ""}.`
          )}`
        : "";

      const fechaTexto = p.fecha ? ` · 📅 ${escaparHTML(formatearFechaCorta(p.fecha))}` : "";
      const horaCierreTexto =
        p.estado === "Completado" && p.completadoEn
          ? ` · ✅ Cerrada ${formatearHoraCorta(p.completadoEn)}`
          : "";

      return `
        <article class="stop-card" data-id="${escaparHTML(p.id)}">
          <div class="stop-top">
            <div>
              <h3 class="stop-title">#${indexReal + 1} · ${escaparHTML(p.cliente)}</h3>
              <div class="stop-meta">
                📍 ${escaparHTML(p.sector)} · 🛠️ ${escaparHTML(p.servicio)}
                ${fechaTexto}
                ${p.hora ? ` · 🕒 ${escaparHTML(p.hora)}` : ""}
                ${Number(p.monto) > 0 ? ` · 💵 Est: ${formatearMonto(p.monto)}` : ""}
                ${Number(p.abonado) > 0 ? ` · ✅ Cobrado: ${formatearMonto(p.abonado)} (${escaparHTML(p.metodoPago || "Efectivo")})` : ""}
                ${Math.max(0, (Number(p.monto) || 0) - (Number(p.abonado) || 0)) > 0 ? ` · ⏳ Saldo: ${formatearMonto(Math.max(0, (Number(p.monto) || 0) - (Number(p.abonado) || 0)))}` : ""}
                ${horaCierreTexto}
              </div>
              ${p.nota ? `<div class="stop-meta">📝 ${escaparHTML(p.nota)}</div>` : ""}
            </div>
            ${(() => {
              const pNorm = normalizarParada(p);
              const esGratis = (Number(pNorm.monto) || 0) === 0;
              const sal = Math.max(0, (Number(pNorm.monto) || 0) - (Number(pNorm.abonado) || 0));
              let extraStyle = "";
              let extraLabel = pNorm.estado;
              if (pNorm.estado === "Completado") {
                if (esGratis) {
                  extraStyle = "background:#065f46;color:#d1fae5;border:1px solid #10b981;";
                  extraLabel = "Completado · Garantía";
                } else if (sal === 0) {
                  extraStyle = "background:#14532d;color:#bbf7d0;border:1px solid #22c55e;";
                } else if ((Number(pNorm.abonado) || 0) > 0 && sal > 0) {
                  extraStyle = "background:#581c87;color:#f3e8ff;border:1px solid #a855f7;";
                } else {
                  extraStyle = "background:#7f1d1d;color:#fecaca;border:1px solid #ef4444;";
                }
              }
              return `<span class="status-pill status-${escaparHTML(pNorm.estado)}"${extraStyle ? ` style="${extraStyle}"` : ""}>${escaparHTML(extraLabel)}</span>`;
            })()}
          </div>

          <div class="stop-actions">
            ${
              p.estado !== "Completado"
                ? `
                  <button
                    type="button"
                    class="btn btn-primary btn-sm"
                    data-action="estado"
                    data-id="${escaparHTML(p.id)}"
                    data-tooltip="Pasa a ${escaparHTML(siguienteEstado(p.estado))}"
                  >
                    Cambiar estado (${escaparHTML(siguienteEstado(p.estado))})
                  </button>
                  ${
                    !estadoLicencia.esDemo
                      ? `
                        <button
                          type="button"
                          class="btn btn-ghost btn-sm"
                          data-action="agendar"
                          data-id="${escaparHTML(p.id)}"
                          data-tooltip="Programa la fecha y hora de la parada"
                        >
                          🗓️ Agendar
                        </button>
                      `
                      : ""
                  }
                `
                : ""
            }
            ${
              filtroActual === "TODAS"
                ? `
                  <button
                    type="button"
                    class="btn btn-ghost btn-sm"
                    data-action="subir"
                    data-index="${indexReal}"
                    data-tooltip="Sube la parada en la ruta"
                    ${indexReal === 0 ? "disabled" : ""}
                  >↑ Subir</button>
                  <button
                    type="button"
                    class="btn btn-ghost btn-sm"
                    data-action="bajar"
                    data-index="${indexReal}"
                    data-tooltip="Baja la parada en la ruta"
                    ${indexReal === paradas.length - 1 ? "disabled" : ""}
                  >↓ Bajar</button>
                `
                : ""
            }
            ${
              urlWhatsApp
                ? `<a class="btn btn-whatsapp btn-sm" style="text-decoration:none;" data-tooltip="Escribe por WhatsApp al cliente" href="${urlWhatsApp}" target="_blank" rel="noopener noreferrer">WhatsApp</a>`
                : ""
            }
            ${
              p.estado === "Completado" && !estadoLicencia.esDemo
                ? (() => {
                    const pNorm = normalizarParada(p);
                    const pagadoTotal = (Number(pNorm.monto) || 0) > 0 && Math.max(0, (Number(pNorm.monto) || 0) - (Number(pNorm.abonado) || 0)) === 0;
                    const esGratis = (Number(pNorm.monto) || 0) === 0;
                    if (pagadoTotal || esGratis) {
                      return `
                        <button
                          type="button"
                          class="btn btn-ghost btn-sm"
                          data-action="cobro_cerrado"
                          data-id="${escaparHTML(p.id)}"
                          data-tooltip="Ya está pagado al 100% (clic para corregir si hubo un error)"
                          style="opacity:0.85;"
                        >
                          ${esGratis ? "🔒 Garantía / Gratis" : "🔒 Pagado"}
                        </button>
                      `;
                    }
                    return `
                      <button
                        type="button"
                        class="btn btn-ghost btn-sm"
                        data-action="cobro"
                        data-id="${escaparHTML(p.id)}"
                        data-tooltip="Confirma cobro final, abono o saldo pendiente"
                      >
                        💵 Cobro / Saldo
                      </button>
                    `;
                  })()
                : ""
            }
            <button
              type="button"
              class="btn btn-ghost btn-sm btn-danger-outline"
              data-action="eliminar"
              data-id="${escaparHTML(p.id)}"
              data-tooltip="Elimina esta parada"
            >
              Eliminar
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

function asegurarCampoAnticipoEnFormulario() {
  if (!formParadaEl || estadoLicencia.esDemo) {
    const existing = document.getElementById("zx2AnticipoWrapper");
    if (existing) existing.style.display = "none";
    return;
  }

  let wrap = document.getElementById("zx2AnticipoWrapper");
  if (!wrap && labelMontoInputEl && labelMontoInputEl.parentElement) {
    wrap = document.createElement("div");
    wrap.id = "zx2AnticipoWrapper";
    wrap.style.cssText = "margin-top:6px;";
    wrap.innerHTML = `
      <button type="button" id="zx2ToggleAnticipoBtn" aria-expanded="false" style="background:transparent;color:#94a3b8;border:1px dashed #334155;border-radius:7px;padding:4px 8px;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;">
        <span id="zx2FlechaAnticipo">▾</span>
        <span>Anticipo inicial (opcional)</span>
      </button>
      <div id="zx2CamposAnticipoBody" style="display:none;gap:8px;align-items:flex-end;margin-top:6px;flex-wrap:wrap;">
        <div style="flex:1;min-width:120px;">
          <label for="zx2AnticipoInput" style="display:block;font-size:11px;color:#cbd5e1;margin-bottom:2px;">Monto anticipo</label>
          <input type="number" step="0.01" min="0" placeholder="0.00" id="zx2AnticipoInput" style="width:100%;padding:6px 8px;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#f8fafc;font-size:13px;" />
        </div>
        <div style="width:128px;">
          <label for="zx2MetodoAnticipoInput" style="display:block;font-size:11px;color:#cbd5e1;margin-bottom:2px;">Método</label>
          <select id="zx2MetodoAnticipoInput" style="width:100%;padding:6px 8px;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#f8fafc;font-size:13px;">
            <option value="Efectivo">Efectivo</option>
            <option value="Transferencia">Transferencia</option>
          </select>
        </div>
      </div>
    `;
    labelMontoInputEl.parentElement.appendChild(wrap);

    const toggleBtn = wrap.querySelector("#zx2ToggleAnticipoBtn");
    const camposBody = wrap.querySelector("#zx2CamposAnticipoBody");
    const flechaEl = wrap.querySelector("#zx2FlechaAnticipo");
    const inputAnticipo = wrap.querySelector("#zx2AnticipoInput");
    const selectMetodo = wrap.querySelector("#zx2MetodoAnticipoInput");

    const actualizarTextoBoton = () => {
      const val = Math.max(0, parseFloat(inputAnticipo.value) || 0);
      const textSpan = toggleBtn.querySelector("span:last-child");
      if (textSpan) {
        textSpan.textContent = val > 0
          ? `Anticipo: ${formatearMonto(val)} (${selectMetodo.value})`
          : "Anticipo inicial (opcional)";
      }
    };

    const cerrarAnticipo = () => {
      camposBody.style.display = "none";
      toggleBtn.setAttribute("aria-expanded", "false");
      if (flechaEl) flechaEl.textContent = "▾";
      actualizarTextoBoton();
    };

    toggleBtn.addEventListener("click", () => {
      const estaAbierto = camposBody.style.display === "flex";
      if (estaAbierto) {
        cerrarAnticipo();
      } else {
        camposBody.style.display = "flex";
        toggleBtn.setAttribute("aria-expanded", "true");
        if (flechaEl) flechaEl.textContent = "▴";
      }
    });

    inputAnticipo.addEventListener("input", actualizarTextoBoton);
    selectMetodo.addEventListener("change", actualizarTextoBoton);

    document.addEventListener("click", (ev) => {
      if (!wrap.contains(ev.target) && camposBody.style.display === "flex") {
        const val = Math.max(0, parseFloat(inputAnticipo.value) || 0);
        if (val === 0) {
          cerrarAnticipo();
        }
      }
    });

    wrap._plegarYReset = () => {
      inputAnticipo.value = "";
      cerrarAnticipo();
    };
  }
  if (wrap) {
    wrap.style.display = "block";
  }
}


function asegurarBarraRespaldoJSON() {
  if (!estadoLicencia || estadoLicencia.esDemo) {
    const existing = document.getElementById("zx2BarraRespaldoJSON");
    if (existing) existing.style.display = "none";
    return;
  }

  let barra = document.getElementById("zx2BarraRespaldoJSON");
  if (!barra && btnNuevaJornadaEl && btnNuevaJornadaEl.parentElement) {
    barra = document.createElement("div");
    barra.id = "zx2BarraRespaldoJSON";
    barra.style.cssText = [
      "margin-top:10px",
      "padding-top:10px",
      "border-top:1px dashed rgba(148,163,184,0.22)",
      "display:flex",
      "flex-wrap:wrap",
      "gap:8px",
      "align-items:center",
      "justify-content:flex-end"
    ].join(";");

    barra.innerHTML = `
      <span style="font-size:11px;color:#94a3b8;margin-right:auto;">Respaldo entre dispositivos (JSON):</span>
      <button type="button" id="zx2ExportarJsonBtn" class="btn btn-ghost btn-sm" data-tooltip="Descarga tus paradas y moneda en un archivo .json">⬇ Exportar respaldo</button>
      <button type="button" id="zx2ImportarJsonBtn" class="btn btn-ghost btn-sm" data-tooltip="Carga un respaldo .json desde otro equipo">⬆ Importar respaldo</button>
      <input type="file" id="zx2ImportarJsonInput" accept=".json,application/json" style="display:none;" />
    `;

    btnNuevaJornadaEl.parentElement.insertAdjacentElement("afterend", barra);

    const btnExportar = barra.querySelector("#zx2ExportarJsonBtn");
    const btnImportar = barra.querySelector("#zx2ImportarJsonBtn");
    const inputArchivo = barra.querySelector("#zx2ImportarJsonInput");

    btnExportar.addEventListener("click", () => {
      const payload = {
        app: "Ruta Técnica App — Zerox200",
        version: "1.0",
        exportadoEn: new Date().toISOString(),
        moneda: monedaActual,
        paradas: paradas.map(normalizarParada)
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `respaldo-ruta-tecnica-${obtenerFechaHoyISO()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    btnImportar.addEventListener("click", () => {
      inputArchivo.value = "";
      inputArchivo.click();
    });

    inputArchivo.addEventListener("change", (ev) => {
      const archivo = ev.target.files && ev.target.files[0];
      if (!archivo) return;

      const lector = new FileReader();
      lector.onload = () => {
        try {
          const parsed = JSON.parse(String(lector.result || "{}"));
          const listaEntrante = Array.isArray(parsed)
            ? parsed
            : (Array.isArray(parsed.paradas) ? parsed.paradas : null);

          if (!listaEntrante) {
            alert("El archivo seleccionado no contiene un respaldo válido de paradas.");
            return;
          }

          const confirmar = confirm(
            `¿Importar ${listaEntrante.length} parada(s) desde "${archivo.name}"? Esto reemplazará las paradas actuales de la Versión Completa en este navegador.`
          );
          if (!confirmar) return;

          paradas = listaEntrante.map(normalizarParada);
          if (parsed && typeof parsed.moneda === "string" && parsed.moneda.includes("|")) {
            monedaActual = parsed.moneda;
            guardarMoneda(monedaActual);
            if (selectorMonedaEl) selectorMonedaEl.value = monedaActual;
          }

          guardarParadas();
          avisoOculto = false;
          activarFiltro("TODAS");
          render();
          alert("Respaldo importado correctamente.");
        } catch {
          alert("No se pudo leer el archivo JSON. Verifica que no esté dañado.");
        }
      };
      lector.readAsText(archivo);
    });
  }

  if (barra) {
    barra.style.display = "flex";
  }
}

function render() {
  asegurarCampoAnticipoEnFormulario();
  actualizarResumen();
  actualizarRecordatorioYTitulo();
  renderLista();
  asegurarBarraRespaldoJSON();
}

selectorMonedaEl.value = monedaActual;
selectorMonedaEl.addEventListener("change", (e) => {
  monedaActual = e.target.value;
  guardarMoneda(monedaActual);
  render();
});

btnAbrirLogoGrandeEl.addEventListener("click", abrirModalLogo);
btnCerrarModalLogoEl.addEventListener("click", cerrarModalLogo);

modalLogoEl.addEventListener("click", (e) => {
  if (e.target === modalLogoEl) {
    cerrarModalLogo();
  }
});

btnCerrarModalAgendarEl.addEventListener("click", cerrarModalAgendar);
btnCancelarAgendarEl.addEventListener("click", cerrarModalAgendar);

modalAgendarEl.addEventListener("click", (e) => {
  if (e.target === modalAgendarEl) {
    cerrarModalAgendar();
  }
});

formAgendarEl.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!paradaAgendandoId) return;

  const nuevaFecha = agendaFechaEl.value || obtenerFechaHoyISO();
  const nuevaHora = construirHoraSeleccionada(
    agendaHoraSelectEl.value,
    agendaPeriodoAmPmEl.value
  );
  const ahoraIso = new Date().toISOString();

  paradas = paradas.map((p) => {
    if (p.id !== paradaAgendandoId) return p;
    return {
      ...p,
      fecha: nuevaFecha,
      hora: nuevaHora,
      estado: "Pendiente",
      completadoEn: "",
      actualizadoEn: ahoraIso
    };
  });

  guardarParadas();
  cerrarModalAgendar();
  render();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!modalLogoEl.classList.contains("hidden")) {
      cerrarModalLogo();
    }
    if (!modalAgendarEl.classList.contains("hidden")) {
      cerrarModalAgendar();
    }
  }
});

formParadaEl.addEventListener("submit", (e) => {
  e.preventDefault();

  if (estadoLicencia.esDemo && paradas.length >= LIMITE_PARADAS_DEMO) {
    avisoLimiteDemoEl.classList.remove("hidden");
    avisoLimiteDemoEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    return;
  }

  const fechaElegida = formParadaEl.fechaProgramada.value || obtenerFechaHoyISO();
  const horaFormateada = construirHoraSeleccionada(
    formParadaEl.horaSelect.value,
    formParadaEl.periodoAmPm.value
  );

  const montoInicial = Math.max(0, parseFloat(formParadaEl.monto.value) || 0);
  const anticipoInput = document.getElementById("zx2AnticipoInput");
  const metodoAnticipoSel = document.getElementById("zx2MetodoAnticipoInput");
  const anticipoRaw = (!estadoLicencia.esDemo && anticipoInput)
    ? Math.max(0, parseFloat(anticipoInput.value) || 0)
    : 0;
  const anticipoAplicado = Math.min(montoInicial > 0 ? montoInicial : anticipoRaw, anticipoRaw);
  const saldoInicial = Math.max(0, montoInicial - anticipoAplicado);
  const momentoInicial = anticipoAplicado > 0 ? "Anticipado" : "Pendiente";
  const metodoInicial = metodoAnticipoSel ? metodoAnticipoSel.value : "Efectivo";

  const nueva = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    cliente: formParadaEl.cliente.value.trim(),
    telefono: formParadaEl.telefono.value.trim(),
    monto: montoInicial,
    abonado: anticipoAplicado,
    saldo: saldoInicial,
    momentoCobro: momentoInicial,
    metodoPago: metodoInicial,
    sector: formParadaEl.sector.value.trim(),
    servicio: formParadaEl.servicio.value.trim(),
    fecha: fechaElegida,
    hora: horaFormateada,
    nota: formParadaEl.nota.value.trim(),
    estado: "Pendiente",
    completadoEn: "",
    creadoEn: new Date().toISOString()
  };

  if (!nueva.cliente || !nueva.sector || !nueva.servicio) return;

  avisoLimiteDemoEl.classList.add("hidden");
  avisoOculto = false;
  paradas.push(nueva);
  guardarParadas();
  formParadaEl.reset();
  const antWrap = document.getElementById("zx2AnticipoWrapper");
  if (antWrap && typeof antWrap._plegarYReset === "function") {
    antWrap._plegarYReset();
  }
  sincronizarFechaYPeriodoPorDefecto();
  activarFiltro("TODAS");
  formParadaEl.cliente.focus();
  render();
});

filtrosEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  activarFiltro(btn.dataset.filter);
});

btnVerPendientesEl.addEventListener("click", () => {
  activarFiltro("PROXIMAS");
  listaParadasEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

btnOcultarAvisoEl.addEventListener("click", () => {
  avisoOculto = true;
  actualizarRecordatorioYTitulo();
});

btnLimpiarCompletadasEl.addEventListener("click", () => {
  paradas = paradas.filter((p) => p.estado !== "Completado");
  if (!estadoLicencia.esDemo || paradas.length < LIMITE_PARADAS_DEMO) {
    avisoLimiteDemoEl.classList.add("hidden");
  }
  guardarParadas();
  render();
});

btnNuevaJornadaEl.addEventListener("click", () => {
  if (paradas.length === 0) return;

  const tieneDeuda = (p) => {
    const pn = normalizarParada(p);
    return (Number(pn.monto) || 0) > 0 && Math.max(0, (Number(pn.monto) || 0) - (Number(pn.abonado) || 0)) > 0;
  };

  const futurasCount = paradas.filter((p) => p.estado !== "Completado" && esCitaFutura(p)).length;
  const pendientesCount = paradas.filter((p) => p.estado !== "Completado" && !esCitaFutura(p)).length;
  const porCobrarCount = paradas.filter((p) => p.estado === "Completado" && tieneDeuda(p)).length;

  const detalles = [];
  if (pendientesCount > 0) detalles.push(`${pendientesCount} pendiente(s)`);
  if (futurasCount > 0) detalles.push(`${futurasCount} cita(s) futura(s)`);
  if (porCobrarCount > 0) detalles.push(`${porCobrarCount} por cobrar`);

  const mensajeConfirmacion =
    detalles.length > 0
      ? `¿Iniciar nueva jornada? Se quitarán las completadas pagadas y se conservarán ${detalles.join(", ")}.`
      : "¿Iniciar nueva jornada y limpiar las paradas completadas pagadas?";

  const confirmar = confirm(mensajeConfirmacion);
  if (!confirmar) return;

  paradas = paradas.filter((p) => p.estado !== "Completado" || tieneDeuda(p));
  guardarParadas();
  render();
});

btnReporteWhatsAppEl.addEventListener("click", () => {
  if (paradas.length === 0) {
    alert("Agrega al menos una parada para generar el reporte por WhatsApp.");
    return;
  }

  const fecha = new Date().toLocaleDateString();
  const lineas = paradas.map((p, i) => {
    const cierre =
      p.estado === "Completado" && p.completadoEn
        ? ` [Cerrada ${formatearHoraCorta(p.completadoEn)}]`
        : "";
    const fechaItem = p.fecha ? ` [${formatearFechaCorta(p.fecha)}]` : "";
    const pNorm = normalizarParada(p);
    const salItem = Math.max(0, (Number(pNorm.monto) || 0) - (Number(pNorm.abonado) || 0));
    const detallePago = [
      Number(pNorm.monto) > 0 ? `Est: ${formatearMonto(pNorm.monto)}` : "",
      Number(pNorm.abonado) > 0 ? `Cobrado: ${formatearMonto(pNorm.abonado)} (${pNorm.metodoPago})` : "",
      salItem > 0 ? `Saldo: ${formatearMonto(salItem)}` : ""
    ].filter(Boolean).join(" · ");
    return `${i + 1}. [${pNorm.estado}] ${pNorm.cliente} (${pNorm.sector}) - ${pNorm.servicio}${fechaItem}${
      pNorm.hora ? ` [${pNorm.hora}]` : ""
    }${detallePago ? ` [${detallePago}]` : ""}${cierre}`;
  });

  const finWa = calcularTotalesFinancieros();
  const texto = [
    `*Reporte Ruta Técnica (${fecha})*`,
    "",
    ...lineas,
    "",
    `*Estimado total:* ${formatearMonto(finWa.estimado)} | *Cobrado real:* ${formatearMonto(finWa.cobrado)} | *Por cobrar:* ${formatearMonto(finWa.saldoPendiente)}`,
    "_Generado con Ruta Técnica App · Zerox200_"
  ].join("\n");

  window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener,noreferrer");
});

listaParadasEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === "agendar") {
    abrirModalAgendar(btn.dataset.id);
  } else if (action === "cobro") {
    abrirModalCobro(btn.dataset.id);
  } else if (action === "cobro_cerrado") {
    if (confirm("Esta parada ya está cerrada/pagada al 100%. ¿Deseas abrir el registro para corregir el monto o método de pago?")) {
      abrirModalCobro(btn.dataset.id);
    }
  } else if (action === "estado") {
    cambiarEstado(btn.dataset.id);
  } else if (action === "eliminar") {
    eliminarParada(btn.dataset.id);
  } else if (action === "subir") {
    moverParada(Number(btn.dataset.index), -1);
  } else if (action === "bajar") {
    moverParada(Number(btn.dataset.index), 1);
  }
});

window.cambiarEstado = cambiarEstado;
window.moverParada = moverParada;
window.eliminarParada = eliminarParada;
window.abrirModalAgendar = abrirModalAgendar;
window.abrirModalCobro = abrirModalCobro;

// Evita el 404 de /favicon.ico en consola sin tocar el HTML externo
if (!document.querySelector('link[rel="icon"]')) {
  const link = document.createElement("link");
  link.rel = "icon";
  link.type = "image/svg+xml";
  link.href = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%232563eb'/%3E%3Ccircle cx='16' cy='16' r='6' fill='%23ffffff'/%3E%3C/svg%3E";
  document.head.appendChild(link);
}

configurarModoEdicion();
sincronizarFechaYPeriodoPorDefecto();
render();
