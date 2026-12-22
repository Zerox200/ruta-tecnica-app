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

const STORAGE_KEY = "zerox200_ruta_tecnica_paradas_v1";
const MONEDA_STORAGE_KEY = "zerox200_ruta_tecnica_moneda_v1";
const ESTADOS = ["Pendiente", "En ruta", "Reprogramado", "Completado"];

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
const btnCerrarModalAgendarEl = document.getElementById("btnCerrarModalAgendar");
const btnCancelarAgendarEl = document.getElementById("btnCancelarAgendar");
const formAgendarEl = document.getElementById("formAgendar");
const subtituloAgendarEl = document.getElementById("subtituloAgendar");
const agendaHora12El = document.getElementById("agendaHora12");
const agendaPeriodoAmPmEl = document.getElementById("agendaPeriodoAmPm");
const agendaMarcarReprogramadoEl = document.getElementById("agendaMarcarReprogramado");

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

let paradas = cargarParadas();
let monedaActual = cargarMoneda();
let filtroActual = "TODAS";
let avisoOculto = false;
let paradaAgendandoId = null;

function cargarParadas() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function guardarParadas() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(paradas));
}

function cargarMoneda() {
  try {
    return localStorage.getItem(MONEDA_STORAGE_KEY) || "$|$";
  } catch {
    return "$|$";
  }
}

function guardarMoneda(valor) {
  localStorage.setItem(MONEDA_STORAGE_KEY, valor);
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

function formatearHoraAmPm(horaInput, periodo) {
  const limpio = (horaInput || "").trim();
  if (!limpio) return "";

  const sinSufijo = limpio.replace(/\s*(am|pm)\s*$/i, "").trim();
  const partes = sinSufijo.split(":");
  let horas = parseInt(partes[0], 10);
  let minutos = partes.length > 1 ? parseInt(partes[1], 10) : 0;

  if (Number.isNaN(horas) || Number.isNaN(minutos)) {
    return `${limpio} ${periodo || "AM"}`.trim();
  }

  horas = Math.max(1, Math.min(12, horas));
  minutos = Math.max(0, Math.min(59, minutos));

  const mm = String(minutos).padStart(2, "0");
  return `${horas}:${mm} ${periodo || "AM"}`;
}

function sincronizarPeriodoPorHoraActual() {
  const selectPeriodo = document.getElementById("periodoAmPm");
  if (!selectPeriodo) return;
  selectPeriodo.value = new Date().getHours() >= 12 ? "PM" : "AM";
}

function configurarModoEdicion() {
  estadoLicencia = leerParametrosLicencia();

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

function abrirModalAgendar(id) {
  if (estadoLicencia.esDemo) {
    avisoLimiteDemoEl.classList.remove("hidden");
    avisoLimiteDemoEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    alert("Agendar está disponible solo en la Versión Completa de pago único.");
    return;
  }

  const parada = paradas.find((p) => p.id === id);
  if (!parada) return;

  paradaAgendandoId = id;
  subtituloAgendarEl.textContent = `${parada.cliente} · ${parada.sector}`;

  if (parada.hora) {
    const match = parada.hora.match(/^(\d{1,2}:\d{2})\s*(AM|PM)$/i);
    if (match) {
      agendaHora12El.value = match[1];
      agendaPeriodoAmPmEl.value = match[2].toUpperCase();
    } else {
      agendaHora12El.value = parada.hora;
    }
  } else {
    agendaHora12El.value = "";
    agendaPeriodoAmPmEl.value = new Date().getHours() >= 12 ? "PM" : "AM";
  }

  agendaMarcarReprogramadoEl.checked = parada.estado !== "Completado";
  modalAgendarEl.classList.remove("hidden");
  agendaHora12El.focus();
}

function cerrarModalAgendar() {
  paradaAgendandoId = null;
  modalAgendarEl.classList.add("hidden");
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

  const tieneAnteriores = pendientes.some((p) => {
    if (!p.creadoEn) return false;
    return new Date(p.creadoEn).toDateString() !== new Date().toDateString();
  });

  avisoTituloEl.textContent = tieneAnteriores
    ? `Tienes ${cantidadActivas} parada(s) pendiente(s) de días anteriores.`
    : `Tienes ${cantidadActivas} parada(s) activa(s) en tu ruta.`;

  avisoDetalleEl.textContent =
    "Quedan guardadas automáticamente en tu navegador para que no pierdas ningún trabajo ni cobro.";

  avisoBannerEl.classList.remove("hidden");
}

function actualizarResumen() {
  const total = paradas.length;
  const completadas = paradas.filter((p) => p.estado === "Completado").length;
  const activas = total - completadas;
  const montoTotal = paradas.reduce((acc, p) => acc + (Number(p.monto) || 0), 0);

  actualizarEtiquetasMoneda();
  statTotalEl.textContent = total;
  statActivasEl.textContent = activas;
  statCompletadasEl.textContent = completadas;
  statMontoEl.textContent = formatearMonto(montoTotal);
}

function siguienteEstado(estadoActual) {
  const idx = ESTADOS.indexOf(estadoActual);
  return ESTADOS[(idx + 1) % ESTADOS.length];
}

function cambiarEstado(id) {
  const ahoraIso = new Date().toISOString();
  paradas = paradas.map((p) => {
    if (p.id !== id) return p;
    const nuevoEstado = siguienteEstado(p.estado);
    const completadoEn =
      !estadoLicencia.esDemo && nuevoEstado === "Completado"
        ? p.completadoEn || ahoraIso
        : nuevoEstado !== "Completado"
          ? ""
          : p.completadoEn;

    return {
      ...p,
      estado: nuevoEstado,
      completadoEn,
      actualizadoEn: ahoraIso
    };
  });
  guardarParadas();
  render();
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

function renderLista() {
  const filtradas =
    filtroActual === "TODAS"
      ? paradas
      : paradas.filter((p) => p.estado === filtroActual);

  if (filtradas.length === 0) {
    listaParadasEl.innerHTML = `
      <div class="empty-state">
        No hay paradas en este filtro todavía. Agrega una a la izquierda para armar tu ruta.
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
            `Hola ${p.cliente}, le saludo de servicio técnico. Voy en camino/atención para: ${p.servicio}.`
          )}`
        : "";

      const horaCierreTexto =
        !estadoLicencia.esDemo && p.estado === "Completado" && p.completadoEn
          ? ` · ✅ Cerrada ${formatearHoraCorta(p.completadoEn)}`
          : "";

      return `
        <article class="stop-card">
          <div class="stop-top">
            <div>
              <h3 class="stop-title">#${indexReal + 1} · ${escaparHTML(p.cliente)}</h3>
              <div class="stop-meta">
                📍 ${escaparHTML(p.sector)} · 🛠️ ${escaparHTML(p.servicio)}
                ${p.hora ? ` · 🕒 ${escaparHTML(p.hora)}` : ""}
                ${Number(p.monto) > 0 ? ` · 💵 ${formatearMonto(p.monto)}` : ""}
                ${horaCierreTexto}
              </div>
              ${p.nota ? `<div class="stop-meta">📝 ${escaparHTML(p.nota)}</div>` : ""}
            </div>
            <span class="status-pill status-${escaparHTML(p.estado)}">${escaparHTML(p.estado)}</span>
          </div>

          <div class="stop-actions">
            <button
              type="button"
              class="btn btn-primary btn-sm"
              data-tooltip="Pasa a ${escaparHTML(siguienteEstado(p.estado))}"
              onclick="cambiarEstado('${p.id}')"
            >
              Cambiar estado (${escaparHTML(siguienteEstado(p.estado))})
            </button>
            <button
              type="button"
              class="btn btn-sm ${estadoLicencia.esDemo ? "btn-agenda-locked" : "btn-ghost"}"
              data-tooltip="${
                estadoLicencia.esDemo
                  ? "Solo en Versión Completa"
                  : "Programa la hora de la parada"
              }"
              onclick="abrirModalAgendar('${p.id}')"
            >
              ${estadoLicencia.esDemo ? "🔒 Agendar (PRO)" : "🗓️ Agendar"}
            </button>
            ${
              filtroActual === "TODAS"
                ? `
                  <button
                    type="button"
                    class="btn btn-ghost btn-sm"
                    data-tooltip="Sube la parada en la ruta"
                    onclick="moverParada(${indexReal}, -1)"
                    ${indexReal === 0 ? "disabled" : ""}
                  >↑ Subir</button>
                  <button
                    type="button"
                    class="btn btn-ghost btn-sm"
                    data-tooltip="Baja la parada en la ruta"
                    onclick="moverParada(${indexReal}, 1)"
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
            <button
              type="button"
              class="btn btn-ghost btn-sm btn-danger-outline"
              data-tooltip="Elimina esta parada"
              onclick="eliminarParada('${p.id}')"
            >
              Eliminar
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

function render() {
  actualizarResumen();
  actualizarRecordatorioYTitulo();
  renderLista();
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
  if (!paradaAgendandoId || estadoLicencia.esDemo) return;

  const nuevaHora = formatearHoraAmPm(
    agendaHora12El.value,
    agendaPeriodoAmPmEl.value
  );
  const ahoraIso = new Date().toISOString();

  paradas = paradas.map((p) => {
    if (p.id !== paradaAgendandoId) return p;
    return {
      ...p,
      hora: nuevaHora,
      estado: agendaMarcarReprogramadoEl.checked ? "Reprogramado" : p.estado,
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

  const horaFormateada = formatearHoraAmPm(
    formParadaEl.hora12.value,
    formParadaEl.periodoAmPm.value
  );

  const nueva = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    cliente: formParadaEl.cliente.value.trim(),
    telefono: formParadaEl.telefono.value.trim(),
    monto: parseFloat(formParadaEl.monto.value) || 0,
    sector: formParadaEl.sector.value.trim(),
    servicio: formParadaEl.servicio.value.trim(),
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
  sincronizarPeriodoPorHoraActual();
  formParadaEl.cliente.focus();
  render();
});

filtrosEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  activarFiltro(btn.dataset.filter);
});

btnVerPendientesEl.addEventListener("click", () => {
  activarFiltro("Pendiente");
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
  const confirmar = confirm("¿Iniciar nueva jornada y limpiar todas las paradas guardadas?");
  if (!confirmar) return;
  paradas = [];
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
      !estadoLicencia.esDemo && p.estado === "Completado" && p.completadoEn
        ? ` [Cerrada ${formatearHoraCorta(p.completadoEn)}]`
        : "";
    return `${i + 1}. [${p.estado}] ${p.cliente} (${p.sector}) - ${p.servicio}${
      p.hora ? ` [${p.hora}]` : ""
    }${Number(p.monto) > 0 ? ` [${formatearMonto(p.monto)}]` : ""}${cierre}`;
  });

  const totalMonto = paradas.reduce((acc, p) => acc + (Number(p.monto) || 0), 0);
  const texto = [
    `*Reporte Ruta Técnica (${fecha})*`,
    "",
    ...lineas,
    "",
    `*Estimado total:* ${formatearMonto(totalMonto)}`,
    "_Generado con Ruta Técnica App · Zerox200_"
  ].join("\n");

  window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener,noreferrer");
});

window.cambiarEstado = cambiarEstado;
window.moverParada = moverParada;
window.eliminarParada = eliminarParada;
window.abrirModalAgendar = abrirModalAgendar;

configurarModoEdicion();
sincronizarPeriodoPorHoraActual();
render();