//<!-- Firebase SDK -->
  import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
  import { getFirestore, collection, addDoc, query, where, getDocs, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

  // ══════════════════════════════════════════
  //  🔥 CONFIGURACIÓN FIREBASE
  //  Reemplaza estos valores con los de tu proyecto en console.firebase.google.com
  // ══════════════════════════════════════════
  const firebaseConfig = {
    apiKey: "TU_API_KEY",
    authDomain: "TU_PROJECT.firebaseapp.com",
    projectId: "TU_PROJECT_ID",
    storageBucket: "TU_PROJECT.appspot.com",
    messagingSenderId: "TU_SENDER_ID",
    appId: "TU_APP_ID"
  };

  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);

  // ══════════════════════════════════════════
  //  CONFIGURACIÓN DEL NEGOCIO
  // ══════════════════════════════════════════
  const CONFIG = {
    whatsapp: "523212345678", // Cambia al número real con código de país
    barberos: [
      { id: "castillejo", nombre: "Castillejo", especialidad: "Director & Fade Specialist" },
      { id: "junior",     nombre: "Junior",     especialidad: "Cortes Clásicos & Barba" },
    ],
    servicios: [
      { id: "clasico",   nombre: "Corte Clásico",   precio: "$180", duracion: "45 min" },
      { id: "fade",      nombre: "Fade & Taper",     precio: "$220", duracion: "60 min" },
      { id: "barba",     nombre: "Arreglo de Barba", precio: "$150", duracion: "40 min" },
      { id: "premium",   nombre: "Paquete Premium",  precio: "$450", duracion: "90 min" },
    ],
    horarios: [
      "09:00","09:30","10:00","10:30","11:00","11:30",
      "12:00","12:30","13:00","13:30","14:00","14:30",
      "15:00","15:30","16:00","16:30","17:00","17:30",
      "18:00","18:30","19:00","19:30"
    ],
    diasCerrado: [0], // 0 = domingo
  };

  // ══════════════════════════════════════════
  //  ESTADO DE LA APP
  // ══════════════════════════════════════════
  const state = {
    paso: 1,
    servicio: null,
    fecha: null,
    hora: null,
    barbero: null,
    nombre: "",
    telefono: "",
    horariosOcupados: [],
  };

  // ══════════════════════════════════════════
  //  UTILS
  // ══════════════════════════════════════════
  const $ = id => document.getElementById(id);
  const today = () => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  };
  const isToday = fechaStr => fechaStr === today();
  const formatFecha = fechaStr => {
    const [y, m, d] = fechaStr.split('-');
    const meses = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
    return `${d} ${meses[parseInt(m)-1]} ${y}`;
  };
  const dias = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
  const diaSemana = fechaStr => {
    const [y,m,d] = fechaStr.split('-').map(Number);
    return dias[new Date(y, m-1, d).getDay()];
  };

  // ══════════════════════════════════════════
  //  RENDER INICIAL
  // ══════════════════════════════════════════
  window.addEventListener('DOMContentLoaded', () => {
    renderServicios();
    renderBarberos();
    initCalendario();
    bindEvents();
    irPaso(1);
  });

  function renderServicios() {
    const cont = $('servicios-grid');
    cont.innerHTML = CONFIG.servicios.map(s => `
      <div class="servicio-card" data-id="${s.id}" onclick="seleccionarServicio('${s.id}')">
        <div class="servicio-nombre">${s.nombre}</div>
        <div class="servicio-meta">
          <span class="servicio-precio">${s.precio}</span>
          <span class="servicio-dur">${s.duracion}</span>
        </div>
        <div class="servicio-check">✓</div>
      </div>
    `).join('');
  }

  function renderBarberos() {
    const cont = $('barberos-grid');
    cont.innerHTML = `
      <div class="barbero-card active" data-id="cualquiera" onclick="seleccionarBarbero('cualquiera')">
        <div class="barbero-icon">★</div>
        <div class="barbero-nombre">Cualquier barbero</div>
        <div class="barbero-spec">Primer disponible</div>
        <div class="barbero-check">✓</div>
      </div>
      ${CONFIG.barberos.map(b => `
        <div class="barbero-card" data-id="${b.id}" onclick="seleccionarBarbero('${b.id}')">
          <div class="barbero-icon">${b.nombre[0]}</div>
          <div class="barbero-nombre">${b.nombre}</div>
          <div class="barbero-spec">${b.especialidad}</div>
          <div class="barbero-check">✓</div>
        </div>
      `).join('')}
    `;
    state.barbero = 'cualquiera';
  }

  // ══════════════════════════════════════════
  //  CALENDARIO
  // ══════════════════════════════════════════
  let calYear, calMonth;
  function initCalendario() {
    const hoy = new Date();
    calYear = hoy.getFullYear();
    calMonth = hoy.getMonth();
    renderCalendario();
  }

  function renderCalendario() {
    const hoy = new Date();
    hoy.setHours(0,0,0,0);
    const primerDia = new Date(calYear, calMonth, 1).getDay();
    const diasMes = new Date(calYear, calMonth+1, 0).getDate();
    const meses = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    $('cal-mes').textContent = `${meses[calMonth]} ${calYear}`;

    let html = '';
    // encabezados
    ['D','L','M','M','J','V','S'].forEach(d => {
      html += `<div class="cal-header">${d}</div>`;
    });
    // blancos iniciales
    for (let i = 0; i < primerDia; i++) html += `<div class="cal-day empty"></div>`;
    // días
    for (let d = 1; d <= diasMes; d++) {
      const fecha = `${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const diaDate = new Date(calYear, calMonth, d);
      const esPasado = diaDate < hoy;
      const esCerrado = CONFIG.diasCerrado.includes(diaDate.getDay());
      const esHoy = fecha === today();
      const esSelected = fecha === state.fecha;
      let cls = 'cal-day';
      if (esPasado || esCerrado) cls += ' disabled';
      else if (esHoy) cls += ' today';
      if (esSelected) cls += ' selected';
      const click = (esPasado || esCerrado) ? '' : `onclick="seleccionarFecha('${fecha}')"`;
      html += `<div class="${cls}" ${click}>${d}</div>`;
    }
    $('cal-grid').innerHTML = html;
  }

  window.prevMes = () => {
    const hoy = new Date();
    if (calYear === hoy.getFullYear() && calMonth <= hoy.getMonth()) return;
    calMonth--;
    if (calMonth < 0) { calMonth = 11; calYear--; }
    renderCalendario();
  };
  window.nextMes = () => {
    calMonth++;
    if (calMonth > 11) { calMonth = 0; calYear++; }
    renderCalendario();
  };

  // ══════════════════════════════════════════
  //  SELECCIONES
  // ══════════════════════════════════════════
  window.seleccionarServicio = id => {
    state.servicio = id;
    document.querySelectorAll('.servicio-card').forEach(c => c.classList.toggle('active', c.dataset.id === id));
    checkPaso1();
  };

  window.seleccionarBarbero = id => {
    state.barbero = id;
    document.querySelectorAll('.barbero-card').forEach(c => c.classList.toggle('active', c.dataset.id === id));
  };

  window.seleccionarFecha = async fecha => {
    state.fecha = fecha;
    state.hora = null;
    renderCalendario();
    $('fecha-seleccionada').textContent = `${diaSemana(fecha)}, ${formatFecha(fecha)}`;

    if (isToday(fecha)) {
      // CASO 1: Hoy → WhatsApp directo
      mostrarSeccion('seccion-hoy');
      ocultarSeccion('seccion-horarios');
    } else {
      // CASO 2: Futuro → cargar horarios
      mostrarSeccion('seccion-horarios');
      ocultarSeccion('seccion-hoy');
      await cargarHorarios(fecha);
    }
    checkPaso1();
  };

  async function cargarHorarios(fecha) {
    $('horarios-grid').innerHTML = `<div class="horarios-loading"><div class="spinner"></div>Consultando disponibilidad...</div>`;
    try {
      const q = query(
        collection(db, 'appointments'),
        where('fecha', '==', fecha),
        where('estado', '!=', 'cancelado')
      );
      if (state.barbero && state.barbero !== 'cualquiera') {
        // filtrar por barbero también (requiere índice compuesto en Firestore)
      }
      const snap = await getDocs(q);
      state.horariosOcupados = snap.docs.map(d => d.data().hora);
      renderHorarios();
    } catch (e) {
      console.error(e);
      $('horarios-grid').innerHTML = `<div class="horarios-error">Error al cargar horarios. Intenta de nuevo.</div>`;
    }
  }

  function renderHorarios() {
    const html = CONFIG.horarios.map(h => {
      const ocupado = state.horariosOcupados.includes(h);
      const cls = ocupado ? 'horario-slot ocupado' : 'horario-slot';
      const click = ocupado ? '' : `onclick="seleccionarHora('${h}')"`;
      return `<div class="${cls}" data-hora="${h}" ${click}>${h}${ocupado ? '<span class="slot-badge">Ocupado</span>' : ''}</div>`;
    }).join('');
    $('horarios-grid').innerHTML = html;
  }

  window.seleccionarHora = hora => {
    state.hora = hora;
    document.querySelectorAll('.horario-slot').forEach(s => s.classList.toggle('selected', s.dataset.hora === hora));
    checkPaso1();
  };

  function checkPaso1() {
    const ok = state.servicio && state.fecha && (isToday(state.fecha) || state.hora);
    $('btn-siguiente').disabled = !ok;
    $('btn-siguiente').classList.toggle('active', ok);
  }

  // ══════════════════════════════════════════
  //  FLUJO DE PASOS
  // ══════════════════════════════════════════
  window.irPaso = paso => {
    state.paso = paso;
    document.querySelectorAll('.paso-content').forEach(p => p.classList.remove('visible'));
    document.querySelectorAll('.step-dot').forEach((d, i) => {
      d.classList.toggle('active', i < paso);
      d.classList.toggle('current', i === paso - 1);
    });
    const el = $(`paso-${paso}`);
    if (el) { el.classList.add('visible'); }

    if (paso === 2) actualizarResumen();
  };

  window.siguientePaso = () => {
    if (state.fecha && isToday(state.fecha)) {
      abrirWhatsAppHoy();
      return;
    }
    irPaso(2);
  };

  window.volverPaso1 = () => irPaso(1);

  function actualizarResumen() {
    const srv = CONFIG.servicios.find(s => s.id === state.servicio);
    const brb = state.barbero === 'cualquiera' ? 'Primer disponible' :
      CONFIG.barberos.find(b => b.id === state.barbero)?.nombre || '';

    $('resumen-servicio').textContent = srv?.nombre || '-';
    $('resumen-fecha').textContent = state.fecha ? `${diaSemana(state.fecha)}, ${formatFecha(state.fecha)}` : '-';
    $('resumen-hora').textContent = state.hora || '-';
    $('resumen-barbero').textContent = brb;
    $('resumen-precio').textContent = srv?.precio || '-';
  }

  // ══════════════════════════════════════════
  //  CONFIRMAR RESERVACIÓN
  // ══════════════════════════════════════════
  window.confirmarReservacion = async () => {
    const nombre = $('input-nombre').value.trim();
    const telefono = $('input-telefono').value.trim();
    if (!nombre || !telefono) {
      shakeEl($('form-datos'));
      return;
    }
    state.nombre = nombre;
    state.telefono = telefono;

    mostrarLoader(true);

    try {
      // Verificar disponibilidad nuevamente antes de guardar
      const q = query(
        collection(db, 'appointments'),
        where('fecha', '==', state.fecha),
        where('hora', '==', state.hora),
        where('estado', '!=', 'cancelado')
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        mostrarLoader(false);
        mostrarToast('⚠️ Ese horario ya fue reservado. Elige otro.', 'error');
        irPaso(1);
        await cargarHorarios(state.fecha);
        return;
      }

      // Guardar en Firestore
      const srv = CONFIG.servicios.find(s => s.id === state.servicio);
      const brb = state.barbero === 'cualquiera' ? 'Primer disponible' :
        CONFIG.barberos.find(b => b.id === state.barbero)?.nombre || 'N/A';

      await addDoc(collection(db, 'appointments'), {
        nombre,
        telefono,
        servicio: srv?.nombre || state.servicio,
        servicioId: state.servicio,
        fecha: state.fecha,
        hora: state.hora,
        barbero: brb,
        barberoId: state.barbero,
        estado: 'pendiente',
        creadoEn: serverTimestamp(),
      });

      mostrarLoader(false);
      mostrarExito(nombre, srv?.nombre, state.fecha, state.hora, brb, telefono);

    } catch (e) {
      console.error(e);
      mostrarLoader(false);
      mostrarToast('Error al guardar. Verifica tu conexión.', 'error');
    }
  };

  // ══════════════════════════════════════════
  //  WHATSAPP
  // ══════════════════════════════════════════
  window.abrirWhatsAppHoy = () => {
    const msg = encodeURIComponent('Hola, quiero agendar una cita para hoy.');
    window.open(`https://wa.me/${CONFIG.whatsapp}?text=${msg}`, '_blank');
  };

  window.abrirWhatsAppConfirmacion = () => {
    const srv = CONFIG.servicios.find(s => s.id === state.servicio);
    const msg = encodeURIComponent(
      `Hola, acabo de reservar una cita:\n` +
      `👤 Nombre: ${state.nombre}\n` +
      `✂️ Servicio: ${srv?.nombre}\n` +
      `📅 Fecha: ${diaSemana(state.fecha)}, ${formatFecha(state.fecha)}\n` +
      `🕐 Hora: ${state.hora}\n` +
      `Confirmo mi asistencia.`
    );
    window.open(`https://wa.me/${CONFIG.whatsapp}?text=${msg}`, '_blank');
  };

  // ══════════════════════════════════════════
  //  UI HELPERS
  // ══════════════════════════════════════════
  function mostrarSeccion(id) { $(id)?.classList.remove('hidden'); }
  function ocultarSeccion(id) { $(id)?.classList.add('hidden'); }
  function mostrarLoader(show) { $('loader-overlay').classList.toggle('visible', show); }

  function mostrarExito(nombre, servicio, fecha, hora, barbero, tel) {
    $('exito-nombre').textContent = nombre;
    $('exito-servicio').textContent = servicio;
    $('exito-fecha').textContent = `${diaSemana(fecha)}, ${formatFecha(fecha)}`;
    $('exito-hora').textContent = hora;
    $('exito-barbero').textContent = barbero;
    $('modal-exito').classList.add('visible');
    // Confetti
    launchConfetti();
  }

  function mostrarToast(msg, tipo='info') {
    const t = $('toast');
    t.textContent = msg;
    t.className = `toast visible ${tipo}`;
    setTimeout(() => t.classList.remove('visible'), 4000);
  }

  function shakeEl(el) {
    el.classList.add('shake');
    setTimeout(() => el.classList.remove('shake'), 600);
  }

  window.cerrarModal = () => {
    $('modal-exito').classList.remove('visible');
    // Reset
    Object.assign(state, { paso:1, servicio:null, fecha:null, hora:null, barbero:'cualquiera', nombre:'', telefono:'', horariosOcupados:[] });
    $('input-nombre').value = '';
    $('input-telefono').value = '';
    renderServicios();
    renderBarberos();
    initCalendario();
    ocultarSeccion('seccion-hoy');
    ocultarSeccion('seccion-horarios');
    $('fecha-seleccionada').textContent = 'Selecciona una fecha';
    $('btn-siguiente').disabled = true;
    irPaso(1);
  };

  function bindEvents() {
    $('input-nombre').addEventListener('input', e => state.nombre = e.target.value);
    $('input-telefono').addEventListener('input', e => state.telefono = e.target.value);
  }

  // Tiny confetti
  function launchConfetti() {
    const canvas = $('confetti-canvas');
    if (!canvas) return;
    canvas.style.display = 'block';
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const particles = Array.from({length: 80}, () => ({
      x: Math.random() * canvas.width,
      y: -20,
      r: Math.random() * 6 + 3,
      d: Math.random() * 80 + 20,
      color: ['#c9a84c','#e8c97a','#fff','#b8960c'][Math.floor(Math.random()*4)],
      tilt: Math.random() * 10 - 5,
      tiltAngle: 0,
      tiltSpeed: Math.random() * 0.1 + 0.05,
    }));
    let frame = 0;
    const anim = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.tiltAngle += p.tiltSpeed;
        p.y += (Math.cos(frame/20 + p.d) + 2);
        p.x += Math.sin(frame/30);
        p.tilt = Math.sin(p.tiltAngle) * 12;
        ctx.beginPath();
        ctx.lineWidth = p.r;
        ctx.strokeStyle = p.color;
        ctx.moveTo(p.x + p.tilt, p.y);
        ctx.lineTo(p.x + p.tilt + p.r, p.y + p.r);
        ctx.stroke();
      });
      frame++;
      if (frame < 180) requestAnimationFrame(anim);
      else { ctx.clearRect(0,0,canvas.width,canvas.height); canvas.style.display='none'; }
    };
    requestAnimationFrame(anim);
  }