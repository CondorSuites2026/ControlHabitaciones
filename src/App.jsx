import React, { useState, useEffect, useRef } from 'react';

const getEnvVar = (key) => {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      if (import.meta.env[`VITE_${key}`]) return import.meta.env[`VITE_${key}`];
      if (import.meta.env[key]) return import.meta.env[key];
    }
    if (typeof process !== 'undefined' && process.env) {
      if (process.env[`VITE_${key}`]) return process.env[`VITE_${key}`];
      if (process.env[`NEXT_PUBLIC_${key}`]) return process.env[`NEXT_PUBLIC_${key}`];
      if (process.env[key]) return process.env[key];
    }
  } catch (e) {}
  return '';
};

const supabaseUrl = getEnvVar('SUPABASE_URL') || getEnvVar('VITE_SUPABASE_URL') || getEnvVar('NEXT_PUBLIC_SUPABASE_URL');
const supabaseAnonKey = getEnvVar('SUPABASE_ANON_KEY') || getEnvVar('VITE_SUPABASE_ANON_KEY') || getEnvVar('NEXT_PUBLIC_SUPABASE_ANON_KEY') || getEnvVar('SUPABASE_PUBLISHABLE_KEY');

const getSupabaseClient = () => {
  if (typeof window !== 'undefined' && window.supabase && supabaseUrl && supabaseAnonKey) {
    return window.supabase.createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
  }
  
  const createMockQuery = () => {
    const query = {
      select: () => query,
      order: () => query,
      eq: () => query,
      upsert: () => Promise.resolve({ data: null, error: null }),
      insert: () => Promise.resolve({ data: null, error: null }),
      update: () => query,
      delete: () => query,
      then: (onfulfilled) => Promise.resolve({ data: [], error: null }).then(onfulfilled),
      catch: (onrejected) => Promise.resolve({ data: [], error: null }).catch(onrejected)
    };
    return query;
  };

  return {
    from: () => createMockQuery(),
    channel: () => ({
      on: () => ({ subscribe: () => {} }),
      subscribe: () => {}
    }),
    removeChannel: () => {},
    storage: {
      from: () => ({
        upload: () => Promise.resolve({ error: null }),
        getPublicUrl: (path) => ({ data: { publicUrl: path } })
      })
    }
  };
};

const supabase = getSupabaseClient();

const reproducirCampanaRecepcion = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const sonarUnCampanazo = (delay) => {
      const startTime = ctx.currentTime + delay;
      const frecuencias = [1046.50, 2093.00, 3139.50];
      const ganancias = [0.8, 0.4, 0.2];

      frecuencias.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(ganancias[idx], startTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.2);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 1.2);
      });
    };

    sonarUnCampanazo(0);
    sonarUnCampanazo(0.4);
    sonarUnCampanazo(0.8);
  } catch (e) {
    console.error('Error al reproducir sintetizador de campana:', e);
  }
};

// 🕒 CÁLCULO DE LOS 3 TURNOS OFICIALES DEL HOTEL
const obtenerTurnoActual = () => {
  const horaActual = new Date().getHours();
  if (horaActual >= 7 && horaActual < 15) {
    return '1er Turno (7:00 am - 3:00 pm)';
  } else if (horaActual >= 15 && horaActual < 23) {
    return '2do Turno (3:00 pm - 11:00 pm)';
  } else {
    return '3er Turno (11:00 pm - 7:00 am)';
  }
};

const HABITACIONES_PISO_SLOT = ['01', '02', '03', '04', '05', '06', '07', '08', '09'];
const STATUS_HAB_OPCIONES = ['OC', 'V', 'S', 'DF', 'DC', 'NM'];
const ARTICULOS_AMENIDADES = [
  { key: 'champu', label: 'CHAMPU' },
  { key: 'acondic', label: 'ACONDIC.' },
  { key: 'gel', label: 'GEL' },
  { key: 'crema', label: 'CREMA' },
  { key: 'jabon', label: 'JABON' },
  { key: 'gorrito', label: 'GORRITO' },
  { key: 'kit_dental', label: 'KIT DENTAL' },
  { key: 'kit_afeitar', label: 'KIT DE AFEITAR' },
  { key: 'vanidades', label: 'VANIDADES' },
  { key: 'costurero', label: 'COSTURERO' },
  { key: 'lapicero', label: 'LAPICERO' },
  { key: 'libreta', label: 'LIBRETA' },
  { key: 'pantuflas', label: 'PANTUFLAS' },
  { key: 'cafe', label: 'CAFÉ' },
  { key: 'azucar', label: 'AZÚCAR' },
  { key: 'splenda', label: 'SPLENDA' },
  { key: 'agua', label: 'AGUA' },
  { key: 'papel_h', label: 'PAPEL H' },
  { key: 'precintos', label: 'PRECINTOS' },
  { key: 'bolsas_blancas', label: 'BOLSAS BLANCAS' },
  { key: 'bolsas_negras', label: 'BOLSAS NEGRAS' },
  { key: 'toallas_cuerpo', label: 'TOALLAS DE CUERPO' },
  { key: 'toallas_mano', label: 'TOALLAS DE MANO' },
  { key: 'toalla_facial', label: 'TOALLA FACIAL' },
  { key: 'alfombrin', label: 'ALFOMBRIN' },
  { key: 'minibar_control', label: 'MINIBAR (CONTROL)' }
];

export default function App() {
  const [role, setRole] = useState('recepcion');
  const [habitaciones, setHabitaciones] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [roomToBill, setRoomToBill] = useState(null);
  const [roomToEditStatus, setRoomToEditStatus] = useState(null);
  const [selectedFloor, setSelectedFloor] = useState(3);
  const [subiendoArchivo, setSubiendoArchivo] = useState(false);
  const [tasaBCV, setTasaBCV] = useState(65.00);

  const [pisoAmaLlaves, setPisoAmaLlaves] = useState('todos');
  const [filtroAmaLlaves, setFiltroAmaLlaves] = useState('todas');
  const [pisosupervisores, setPisosupervisores] = useState('todos');
  const [pisoModalMinibar, setPisoModalMinibar] = useState('3');
  const [filtroTiempo, setFiltroTiempo] = useState('dia');
  const [mostrarReporteFlotante, setMostrarReporteFlotante] = useState(false);
  const hoyISO = new Date().toISOString().split('T')[0]; // 'YYYY-MM-DD'
  const mesActualISO = new Date().toISOString().slice(0, 7); // 'YYYY-MM'
  const [fechaSemanaConsolidado, setFechaSemanaConsolidado] = useState(hoyISO);
  const [mesConsolidado, setMesConsolidado] = useState(mesActualISO);
  const [mostrarReporteHabitaciones, setMostrarReporteHabitaciones] = useState(false);
  const [mostrarControlMinibar, setMostrarControlMinibar] = useState(false);
  const [mostrarReporteAlmacenFaltantes, setMostrarReporteAlmacenFaltantes] = useState(false);
  const [mostrarReporteRecepcion, setMostrarReporteRecepcion] = useState(false);
  const [filtroFechaEvidencia, setFiltroFechaEvidencia] = useState('todos'); // 'dia' | 'semana' | 'mes' | 'todos'
  const [filtroPisoEvidencia, setFiltroPisoEvidencia] = useState('todos'); // 'todos' | '3'..'10'
  const [mesEvidencia, setMesEvidencia] = useState(mesActualISO); // 'YYYY-MM'
  const [mostrarModalEvidencias, setMostrarModalEvidencias] = useState(false);
  const [filtroHabitacionEvidencia, setFiltroHabitacionEvidencia] = useState('');
  const [filtroAsistenteEvidencia, setFiltroAsistenteEvidencia] = useState('');
  const [mostrarConsolidadoAmenidades, setMostrarConsolidadoAmenidades] = useState(false);
  const [alcanceConsolidadoAmenidades, setAlcanceConsolidadoAmenidades] = useState('piso'); // 'piso' | 'general'
  const [filasConsolidadoAmenidades, setFilasConsolidadoAmenidades] = useState([]);
  const [cargandoConsolidadoAmenidades, setCargandoConsolidadoAmenidades] = useState(false);
  const [mostrarModalAmenidades, setMostrarModalAmenidades] = useState(false);
  const [pisoAmenidades, setPisoAmenidades] = useState('3');
  const [fechaAmenidades, setFechaAmenidades] = useState(hoyISO);
  const [matrizAmenidades, setMatrizAmenidades] = useState({});
  const [asistenteAmenidades, setAsistenteAmenidades] = useState('');
  const [obsAmenidades, setObsAmenidades] = useState('');
  const [guardandoAmenidades, setGuardandoAmenidades] = useState(false);
  const [cargandoAmenidades, setCargandoAmenidades] = useState(false);
  const [estadoGuardadoAmenidades, setEstadoGuardadoAmenidades] = useState('');

  const [tipoReporteAmenidades, setTipoReporteAmenidades] = useState('dia'); // 'dia' | 'semana' | 'mes'
  const [fechaInicioReporte, setFechaInicioReporte] = useState(hoyISO);
  const [fechaFinReporte, setFechaFinReporte] = useState(hoyISO);
  const [resumenAmenidadesPeriodo, setResumenAmenidadesPeriodo] = useState([]);

  const construirMatrizVacia = (piso) => {
  const base = {};
  HABITACIONES_PISO_SLOT.forEach((slot) => {
    const hab = `${piso}${slot}`;
    base[hab] = {};
    ARTICULOS_AMENIDADES.forEach((art) => {
      base[hab][art.key] = 0;
    });
  });
  return base;
};

const cargarAmenidadesDiaPiso = async (piso, fecha) => {
  setCargandoAmenidades(true);
  setEstadoGuardadoAmenidades('');
  try {
    const res = await supabase.from('reportes_amenidades_piso').select('*');
    if (res?.error) throw res.error;

    const filas = Array.isArray(res?.data) ? res.data : [];
    const data = filas.find(
      (r) => String(r.piso) === String(piso) && String(r.fecha).slice(0, 10) === String(fecha)
    );

    const vacia = construirMatrizVacia(piso);
    if (data?.consumos && typeof data.consumos === 'object') {
      Object.keys(vacia).forEach((hab) => {
        if (data.consumos[hab]) {
          vacia[hab] = { ...vacia[hab], ...data.consumos[hab] };
        }
      });
    }
    setMatrizAmenidades(vacia);
    setAsistenteAmenidades(data?.asistente || '');
    setObsAmenidades(data?.observaciones || '');
  } catch (err) {
    console.error('Error cargando amenidades:', err);
    setMatrizAmenidades(construirMatrizVacia(piso));
  } finally {
    setCargandoAmenidades(false);
  }
};

const generarReporteConsumoAmenidades = async (
  tipo = tipoReporteAmenidades,
  alcance = alcanceConsolidadoAmenidades
) => {
  const { desde, hasta } = calcularRangoReporte(tipo, fechaAmenidades);
  setFechaInicioReporte(desde);
  setFechaFinReporte(hasta);
  setCargandoConsolidadoAmenidades(true);
  setMostrarConsolidadoAmenidades(true);

  try {
    const res = await supabase.from('reportes_amenidades_piso').select('*');
    if (res?.error) throw res.error;

    const filasDB = (Array.isArray(res?.data) ? res.data : []).filter((row) => {
      const f = String(row.fecha || '').slice(0, 10);
      const enRango = f >= desde && f <= hasta;
      if (!enRango) return false;
      if (alcance === 'piso') return String(row.piso) === String(pisoAmenidades);
      return true;
    });

    const totales = {};
    ARTICULOS_AMENIDADES.forEach((art) => {
      totales[art.key] = { key: art.key, label: art.label, total: 0, registros: 0 };
    });

    filasDB.forEach((row) => {
      const consumos = row.consumos || {};
      Object.values(consumos).forEach((habObj) => {
        if (!habObj || typeof habObj !== 'object') return;
        Object.entries(habObj).forEach(([key, cant]) => {
          const n = Number(cant) || 0;
          if (n > 0 && totales[key]) {
            totales[key].total += n;
            totales[key].registros += 1;
          }
        });
      });
    });

    const filas = Object.values(totales);
    setResumenAmenidadesPeriodo(filas);
    setFilasConsolidadoAmenidades(filas);
  } catch (err) {
    console.error('Error generando reporte:', err);
    alert(`Error al generar reporte: ${err?.message || err}`);
  } finally {
    setCargandoConsolidadoAmenidades(false);
  }
};

const guardarAmenidadesDiaPiso = async () => {
  setGuardandoAmenidades(true);
  setEstadoGuardadoAmenidades('');
  try {
    const payload = {
      piso: String(pisoAmenidades),
      fecha: fechaAmenidades,
      asistente: (asistenteAmenidades || '').trim(),
      consumos: matrizAmenidades || {},
      observaciones: (obsAmenidades || '').trim(),
      updated_at: new Date().toISOString()
    };

    const client = typeof supabase !== 'undefined' ? supabase : qi;
    const tabla = client.from('reportes_amenidades_piso');

    if (typeof tabla.upsert === 'function') {
      const { error } = await tabla.upsert(payload, { onConflict: 'piso,fecha' });
      if (error) throw error;
    } else {
      const resLectura = await tabla.select('*');
      if (resLectura?.error) throw resLectura.error;
      const filas = Array.isArray(resLectura?.data) ? resLectura.data : [];
      const existente = filas.find(
        (r) =>
          String(r.piso) === String(pisoAmenidades) &&
          String(r.fecha || '').slice(0, 10) === String(fechaAmenidades)
      );

      if (existente && typeof tabla.update === 'function') {
        const { error } = await tabla.update(payload).eq('id', existente.id);
        if (error) throw error;
      } else if (typeof tabla.insert === 'function') {
        const { error } = await tabla.insert(payload);
        if (error) throw error;
      } else {
        throw new Error('El cliente de BD no soporta upsert, update ni insert');
      }
    }

    setEstadoGuardadoAmenidades(`Guardado (${fechaAmenidades} · Piso ${pisoAmenidades})`);
  } catch (err) {
    console.error('Error guardando amenidades:', err);
    alert(`No se pudo guardar: ${err?.message || err}`);
  } finally {
    setGuardandoAmenidades(false);
  }
};

useEffect(() => {
  if (mostrarModalAmenidades) {
    cargarAmenidadesDiaPiso(pisoAmenidades, fechaAmenidades);
  }
}, [mostrarModalAmenidades, pisoAmenidades, fechaAmenidades]);


  // 🔐 CLAVES DE ACCESO PRIVADO (Cámbialas por las que desees usar en el hotel)
  const CLAVE_SUPERVISORES = 'sup2026';
  const CLAVE_ADMIN = 'admin2026';

  const [accesoSupervisores, setAccesoSupervisores] = useState(false);
  const [accesoAdmin, setAccesoAdmin] = useState(false);
  const [modalClaveDestino, setModalClaveDestino] = useState(null); // 'supervisores' | 'admin' | null
  const [claveIngresada, setClaveIngresada] = useState('');
  const [errorClave, setErrorClave] = useState('');

  // 🔘 Estado para el selector de turnos en recepción
  const [turnoSeleccionadoRecepcion, setTurnoSeleccionadoRecepcion] = useState('todos');

  const [notificacionesPermitidas, setNotificacionesPermitidas] = useState(false);
  const prevPendientesCount = useRef(-1);

  const [modalReposicionItem, setModalReposicionItem] = useState(null);
  const [cantidadesRepuestas, setCantidadesRepuestas] = useState({});
  const [errorStockLinea, setErrorStockLinea] = useState({});
  useEffect(() => {
    setConsumosSeleccionados({});
    setErrorStockLinea({});
  }, [selectedRoom?.id, selectedFloor]);

  const [inventario, setInventario] = useState([
    // --- 1. MINIBAR - BEBIDAS ---
    { id: 'aguas', name: 'AGUAS', category: 'minibar', subcategory: 'bebidas', price_usd: 1.50, stock: 100 },
    { id: 'gatorade', name: 'GATORADE', category: 'minibar', subcategory: 'bebidas', price_usd: 4.00, stock: 100 },
    { id: 'golden', name: 'GOLDEN KOLITA', category: 'minibar', subcategory: 'bebidas', price_usd: 2.50, stock: 100 },
    { id: 'pepsi', name: 'PEPSI', category: 'minibar', subcategory: 'bebidas', price_usd: 2.50, stock: 100 },
    { id: 'pepsilight', name: 'PEPSI LIGHT', category: 'minibar', subcategory: 'bebidas', price_usd: 2.50, stock: 100 },
    { id: 'polar', name: 'POLAR', category: 'minibar', subcategory: 'bebidas', price_usd: 3.00, stock: 100 },
    { id: 'redbull', name: 'REDBULL', category: 'minibar', subcategory: 'bebidas', price_usd: 4.00, stock: 100 },
    { id: 'solera', name: 'SOLERA VERDE', category: 'minibar', subcategory: 'bebidas', price_usd: 3.00, stock: 100 },
    { id: 'sparkling', name: 'AGUA SPARKLING', category: 'minibar', subcategory: 'bebidas', price_usd: 2.00, stock: 100 },

    // --- 2. MINIBAR - DULCES ---
    { id: 'milkyway', name: 'MILKYWAY', category: 'minibar', subcategory: 'dulces', price_usd: 3.00, stock: 100 },
    { id: 'snickers', name: 'SNICKERS', category: 'minibar', subcategory: 'dulces', price_usd: 3.00, stock: 100 },
    { id: 'mm', name: 'M&M', category: 'minibar', subcategory: 'dulces', price_usd: 3.00, stock: 100 },
    { id: 'chiclets', name: 'CHICLETS EXTRA', category: 'minibar', subcategory: 'dulces', price_usd: 3.00, stock: 100 },
    { id: 'pringles', name: 'PRINGLES', category: 'minibar', subcategory: 'dulces', price_usd: 3.00, stock: 100 },
    { id: 'nutella', name: 'NUTELLA MINI', category: 'minibar', subcategory: 'dulces', price_usd: 3.00, stock: 100 },

    // --- 3. UTENSILIOS ---
    { id: 'copa_vino', name: 'COPA VINO TINTO', category: 'utensilios', price_usd: 20.00, stock: 100 },
    { id: 'cucharillas_g', name: 'CUCHARILLAS GRANDES', category: 'utensilios', price_usd: 5.00, stock: 100 },
    { id: 'cucharillas_p', name: 'CUCHARILLAS PEQUEÑAS', category: 'utensilios', price_usd: 5.00, stock: 100 },
    { id: 'platos_g', name: 'PLATOS GRANDES', category: 'utensilios', price_usd: 20.00, stock: 100 },
    { id: 'platos_p', name: 'PLATOS PEQUEÑOS', category: 'utensilios', price_usd: 10.00, stock: 100 },

    // --- 4. LENCERÍAS ---
    { id: 'alfombrin', name: 'ALFOMBRIN', category: 'lenceria', price_usd: 20.00, stock: 60 },
    { id: 'almohada', name: 'ALMOHADA GRANDE', category: 'lenceria', price_usd: 20.00, stock: 100 },
    { id: 'bata_bano', name: 'BATA DE BAÑO', category: 'lenceria', price_usd: 45.00, stock: 108 },
    { id: 'camino_cama', name: 'CAMINO DE CAMA', category: 'lenceria', price_usd: 30.00, stock: 100 },
    { id: 'cojin', name: 'COJINES', category: 'lenceria', price_usd: 20.00, stock: 150 }
  ]);

  const [personal, setPersonal] = useState([]);
  const [reportesHistorial, setReportesHistorial] = useState([]);
  const [departamentoSeleccionado, setDepartamentoSeleccionado] = useState('Asistente');
  const [asistenteSeleccionada, setAsistenteSeleccionada] = useState('');
  const [consumosSeleccionados, setConsumosSeleccionados] = useState({});
  const [archivoEvidencia, setArchivoEvidencia] = useState(null);
  const [itemPersonalizadoText, setItemPersonalizadoText] = useState('');

  const [nuevoItem, setNuevoItem] = useState({ id: '', name: '', category: 'minibar', price_usd: 0, stock: 0 });
  const [editandoItem, setEditandoItem] = useState(null);
  const [nuevoPersonal, setNuevoPersonal] = useState({ nombre: '', rol: 'Asistente', turno: '' });

  // ⚙️ Función de ordenamiento jerárquico estricto (Adaptada a Supabase)
  const ordenarInventarioJerarquico = (listaItems) => {
    const obtenerPrioridad = (item) => {
      const cat = (item.category || '').toLowerCase();
      const id = (item.id || '').toLowerCase();
      const name = (item.name || '').toLowerCase();
      
      const esBebida = cat === 'minibar' && (
        id.includes('agua') || id.includes('gatorade') || id.includes('pepsi') || 
        id.includes('polar') || id.includes('redbull') || id.includes('solera') || 
        id.includes('golden') || name.includes('agua') || name.includes('gatorade') || 
        name.includes('pepsi') || name.includes('polar') || name.includes('redbull') || 
        name.includes('solera') || name.includes('kolita')
      );

      if (cat === 'minibar') {
        if (esBebida) return 1; // 1. Minibar - Bebidas primero
        return 2;             // 2. Minibar - Dulces y Snacks después
      }
      if (cat === 'utensilios') return 3; // 3. Utensilios
      if (cat === 'lenceria' || cat === 'lencería') return 4; // 4. Lencería
      return 5;
    };

    return [...listaItems].sort((a, b) => {
      const pA = obtenerPrioridad(a);
      const pB = obtenerPrioridad(b);
      if (pA !== pB) return pA - pB;
      return (a.name || '').localeCompare(b.name || '');
    });
  };

  useEffect(() => {
    inicializarApp();
    sincronizarTasaBCVOnline();
    verificarPermisoNotificaciones();

    let canalRealtime = null;
    if (typeof window !== 'undefined' && window.supabase && supabaseUrl && supabaseAnonKey) {
      canalRealtime = supabase
        .channel('public:habitaciones')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'habitaciones' }, payload => {
          fetchHabitacionesSilencioso();
        })
        .subscribe();
    }

    const interval = setInterval(() => {
      fetchHabitacionesSilencioso();
    }, 2500);

    const handleFocus = () => {
      fetchHabitacionesSilencioso();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      if (canalRealtime && supabase.removeChannel) {
        supabase.removeChannel(canalRealtime);
      }
    };
  }, []);

  const verificarPermisoNotificaciones = () => {
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        setNotificacionesPermitidas(true);
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then(permission => {
          if (permission === 'granted') setNotificacionesPermitidas(true);
        });
      }
    }
  };

  const solicitarPermisoNotificacionesManual = () => {
    if ('Notification' in window) {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          setNotificacionesPermitidas(true);
          reproducirCampanaRecepcion();
          new Notification('🛎️ Notificaciones Activadas', {
            body: 'A partir de ahora recibirás alertas flotantes de check-out en segundo plano.',
            icon: '/favicon.ico'
          });
        } else {
          alert('⚠️ Debe permitir las notificaciones en el navegador para ver los avisos con la ventana minimizada.');
        }
      });
    }
  };

  useEffect(() => {
    const pendientesActuales = habitaciones.filter(h => {
      const st = (h.status || '').toLowerCase();
      return st.includes('por facturar') || st.includes('sucia / por facturar');
    });

    if (prevPendientesCount.current === -1) {
      prevPendientesCount.current = pendientesActuales.length;
      return;
    }

    if (pendientesActuales.length > prevPendientesCount.current) {
      reproducirCampanaRecepcion();

      if ('Notification' in window && Notification.permission === 'granted') {
        const habAlert = pendientesActuales[pendientesActuales.length - 1];
        const notif = new Notification('🛎️ ¡CHECK-OUT PENDIENTE EN RECEPCIÓN!', {
          body: `La Habitación ${habAlert?.number || ''} tiene consumos pendientes por facturar.`,
          icon: '/favicon.ico',
          requireInteraction: true
        });
        notif.onclick = () => {
          window.focus();
          notif.close();
        };
      }
    }

    prevPendientesCount.current = pendientesActuales.length;

    if (pendientesActuales.length > 0) {
      document.title = `🛎️ (${pendientesActuales.length}) CHECK-OUT — Hotel Cóndor Suites`;
    } else {
      document.title = `Hotel Cóndor Suites`;
    }
  }, [habitaciones]);

  const inicializarApp = async () => {
    await fetchHabitaciones();
    await fetchInventario();
    fetchPersonal();
    fetchReportes();
  };

  const sincronizarTasaBCVOnline = async () => {
    const endpoints = [
      'https://ve.dolarapi.com/v1/dolares/oficial',
      'https://pydolarvenezuela-api.vercel.app/api/v1/dollar/unit/bcv'
    ];

    for (const url of endpoints) {
      try {
        const response = await fetch(url, { method: 'GET' });
        if (!response.ok) continue;
        const data = await response.json();
        const price = data.promedio || data.price;
        if (price && !isNaN(price)) {
          setTasaBCV(parseFloat(price));
          return;
        }
      } catch (error) {}
    }
  };

  const getDefaultRoomsArray = () => {
    const rooms = [];
    for (let f = 3; f <= 9; f++) {
      for (let n = 1; n <= 9; n++) {
        rooms.push({ id: `${f}0${n}`, number: `${f}0${n}`, floor: f, type: n <= 4 ? 'MASTER' : n <= 7 ? 'JUNIOR' : 'SENCILLA', status: 'Disponible', amount: 0, reporte: null, minibar_stock: {}, servicio_solicitado: false });
      }
    }
    const p10 = [
      { num: '1001', type: 'EJECUTIVA' }, { num: '1002', type: 'EJECUTIVA' },
      { num: '1003', type: 'PRESIDENCIAL' }, { num: '1004', type: 'PRESIDENCIAL' }
    ];
    p10.forEach(r => rooms.push({ id: r.num, number: r.num, floor: 10, type: r.type, status: 'Disponible', amount: 0, reporte: null, minibar_stock: {}, servicio_solicitado: false }));
    return rooms;
  };

  const fetchHabitaciones = async () => {
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/habitaciones?select=*`, {
        method: 'GET',
        headers: { 'apikey': supabaseAnonKey, 'Authorization': `Bearer ${supabaseAnonKey}` }
      });
      if (response.ok) {
        const data = await response.json();
        const defaultRooms = getDefaultRoomsArray();
        
        if (!data || data.length < 63) {
          setHabitaciones(defaultRooms);
          for (const room of defaultRooms) {
            await fetch(`${supabaseUrl}/rest/v1/habitaciones`, {
              method: 'POST',
              headers: { 'apikey': supabaseAnonKey, 'Authorization': `Bearer ${supabaseAnonKey}`, 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates' },
              body: JSON.stringify(room)
            });
          }
        } else {
          setHabitaciones(data.map(h => ({
            ...h,
            minibar_stock: h.minibar_stock || {},
            servicio_solicitado: h.servicio_solicitado || false
          })));
        }
      } else {
        setHabitaciones(getDefaultRoomsArray());
      }
    } catch {
      setHabitaciones(getDefaultRoomsArray());
    }
  };

  const fetchHabitacionesSilencioso = async () => {
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/habitaciones?select=*`, {
        method: 'GET',
        headers: { 'apikey': supabaseAnonKey, 'Authorization': `Bearer ${supabaseAnonKey}` }
      });
      if (response.ok) {
        const data = await response.json();
        if (data && data.length > 0) {
          setHabitaciones(prev => {
            return data.map(serverHab => {
              const localHab = prev.find(p => p.id === serverHab.id);
              return {
                ...serverHab,
                minibar_stock: serverHab.minibar_stock || localHab?.minibar_stock || {},
                servicio_solicitado: serverHab.servicio_solicitado ?? localHab?.servicio_solicitado ?? false
              };
            });
          });
        }
      }
    } catch (e) {}
  };

  const fetchInventario = async () => {
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/inventario?select=*`, {
        method: 'GET',
        headers: { 'apikey': supabaseAnonKey, 'Authorization': `Bearer ${supabaseAnonKey}` }
      });
      if (response.ok) {
        const data = await response.json();
        if (data && data.length > 0) {
          setInventario(data);
        } else {
          for (const item of inventario) {
            await fetch(`${supabaseUrl}/rest/v1/inventario`, {
              method: 'POST',
              headers: { 'apikey': supabaseAnonKey, 'Authorization': `Bearer ${supabaseAnonKey}`, 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates' },
              body: JSON.stringify(item)
            });
          }
        }
      }
    } catch (e) {}
  };

  const fetchPersonal = async () => {
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/personal?select=*`, {
        method: 'GET',
        headers: { 'apikey': supabaseAnonKey, 'Authorization': `Bearer ${supabaseAnonKey}` }
      });
      if (response.ok) {
        const data = await response.json();
        setPersonal(data || []);
      }
    } catch (e) {}
  };

  const fetchReportes = async () => {
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/reportes_consumo?select=*&order=fecha.desc`, {
        method: 'GET',
        headers: { 'apikey': supabaseAnonKey, 'Authorization': `Bearer ${supabaseAnonKey}` }
      });
      if (response.ok) {
        const data = await response.json();
        if (data) setReportesHistorial(data);
      }
    } catch (e) {}
  };

  const cargarConsolidadoAmenidades = async (fechaRef, pisoRef, alcanceRef) => {
  setCargandoConsolidadoAmenidades(true);
  try {
    const mesPrefix = (fechaRef || hoyISO).slice(0, 7); // 'YYYY-MM'
    const inicioMes = `${mesPrefix}-01`;
    const [anio, mes] = mesPrefix.split('-').map(Number);
    const ultimoDia = new Date(anio, mes, 0).getDate();
    const finMes = `${mesPrefix}-${String(ultimoDia).padStart(2, '0')}`;

    let url = `${supabaseUrl}/rest/v1/reportes_amenidades_piso?fecha=gte.${inicioMes}&fecha=lte.${finMes}&select=*`;
    if (alcanceRef === 'piso') {
      url += `&piso=eq.${Number(pisoRef)}`;
    }

    const res = await fetch(url, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`
      }
    });
    if (!res.ok) throw new Error('No se pudo cargar el consolidado de amenidades');

    const registros = await res.json();
    const acumulado = {};
    ARTICULOS_AMENIDADES.forEach(art => {
      acumulado[art.key] = { label: art.label, total: 0, diasReportados: 0, pisos: new Set() };
    });

    registros.forEach(reg => {
      const consumos = reg.consumos || {};
      const pisoNum = Number(reg.piso);
      ARTICULOS_AMENIDADES.forEach(art => {
        const filaHab = consumos[art.key] || {};
        const sumaReg = HABITACIONES_PISO_SLOT.reduce(
          (acc, slot) => acc + (Number(filaHab[slot]) || 0),
          0
        );
        if (sumaReg > 0) {
          acumulado[art.key].total += sumaReg;
          acumulado[art.key].diasReportados += 1;
          acumulado[art.key].pisos.add(pisoNum);
        }
      });
    });

    setFilasConsolidadoAmenidades(
      Object.values(acumulado).map(item => ({
        ...item,
        pisosTexto: Array.from(item.pisos).sort((a, b) => a - b).map(p => `P${p}`).join(', ') || '-'
      }))
    );
  } catch (err) {
    console.error(err);
    alert('⚠️ ' + err.message);
  } finally {
    setCargandoConsolidadoAmenidades(false);
  }
};

{mostrarConsolidadoAmenidades && (
  <div style={{ marginTop: '14px', borderTop: '2px solid #0f766e', paddingTop: '12px' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '10px' }}>
      <div>
        <h4 style={{ margin: 0 }}>
          Consolidado Mensual de Consumibles No Facturables —{' '}
          {alcanceConsolidadoAmenidades === 'general' ? 'General (Todos los Pisos)' : `Piso ${pisoAmenidades}`}
        </h4>
        <small style={{ color: '#475569' }}>
          Mes: {(fechaAmenidades || hoyISO).slice(0, 7)} · Solo control interno (sin cobro al huésped)
        </small>
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <select
          value={alcanceConsolidadoAmenidades}
          onChange={(e) => {
            const nuevoAlcance = e.target.value;
            setAlcanceConsolidadoAmenidades(nuevoAlcance);
            cargarConsolidadoAmenidades(fechaAmenidades, pisoAmenidades, nuevoAlcance);
          }}
        >
          <option value="piso">Por Piso (Piso {pisoAmenidades})</option>
          <option value="general">General (Todos los Pisos)</option>
        </select>
        <button type="button" onClick={() => window.print()}>🖨️ Imprimir Consolidado</button>
        <button type="button" onClick={() => setMostrarConsolidadoAmenidades(false)}>Ocultar</button>
      </div>
    </div>

    {cargandoConsolidadoAmenidades ? (
      <p style={{ fontSize: '12px' }}>Calculando consumibles del mes...</p>
    ) : (
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
        <thead>
          <tr style={{ background: '#f1f5f9' }}>
            <th style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'left' }}>ARTÍCULO</th>
            <th style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'center' }}>PISOS CON CONSUMO</th>
            <th style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'center' }}>DÍAS REPORTADOS</th>
            <th style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'right' }}>TOTAL UNIDADES</th>
          </tr>
        </thead>
        <tbody>
          {filasConsolidadoAmenidades.map(fila => (
            <tr key={fila.label}>
              <td style={{ border: '1px solid #cbd5e1', padding: '5px', fontWeight: '600' }}>{fila.label}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '5px', textAlign: 'center' }}>{fila.pisosTexto}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '5px', textAlign: 'center' }}>{fila.diasReportados}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '5px', textAlign: 'right', fontWeight: 'bold' }}>{fila.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </div>
)}


  const obtenerReportesRecepcionPorTurno = () => {
    if (!Array.isArray(reportesHistorial)) return [];
    const ahora = new Date();
    const inicioHoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 0, 0, 0);
    const finHoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 23, 59, 59);

    return reportesHistorial.filter(rep => {
      if (!rep || !rep.fecha) return false;
      const fechaRep = new Date(rep.fecha);
      
      const esHoy = fechaRep >= inicioHoy && fechaRep <= finHoy;
      if (!esHoy) return false;

      if (turnoSeleccionadoRecepcion !== 'todos') {
        const turnoRep = (rep.turno || '').toLowerCase();
        if (turnoSeleccionadoRecepcion === '1er' && !turnoRep.includes('7:00 am')) return false;
        if (turnoSeleccionadoRecepcion === '2do' && !turnoRep.includes('3:00 pm')) return false;
        if (turnoSeleccionadoRecepcion === '3er' && !turnoRep.includes('11:00 pm')) return false;
      }

      return true;
    });
  };

  const handleGuardarInventario = async (e) => {
    e.preventDefault();
    if (!nuevoItem.name.trim() || !nuevoItem.id.trim()) {
      return alert('⚠️ Complete el ID y el Nombre del producto.');
    }

    const itemObj = {
      id: nuevoItem.id.trim().toLowerCase().replace(/\s+/g, '_'),
      name: nuevoItem.name.trim(),
      category: nuevoItem.category,
      price_usd: parseFloat(nuevoItem.price_usd) || 0,
      stock: parseInt(nuevoItem.stock) || 0
    };

    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/inventario`, {
        method: 'POST',
        headers: { 
          'apikey': supabaseAnonKey, 
          'Authorization': `Bearer ${supabaseAnonKey}`, 
          'Content-Type': 'application/json', 
          'Prefer': 'resolution=merge-duplicates' 
        },
        body: JSON.stringify(itemObj)
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.message || 'Error al guardar en Supabase');
      }

      setInventario(prev => [...prev.filter(i => i.id !== itemObj.id), itemObj]);
      setNuevoItem({ id: '', name: '', category: 'minibar', price_usd: 0, stock: 0 });
      alert(`✅ Producto (${itemObj.name}) guardado con éxito.`);
      await fetchInventario();
    } catch (err) {
      alert('❌ Error al guardar producto: ' + err.message);
    }
  };

  const handleActualizarPrecioInventario = async (item) => {
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/inventario?id=eq.${item.id}`, {
        method: 'PATCH',
        headers: { 
          'apikey': supabaseAnonKey, 
          'Authorization': `Bearer ${supabaseAnonKey}`, 
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify({
          price_usd: parseFloat(item.price_usd) || 0,
          stock: parseInt(item.stock) || 0,
          name: item.name,
          category: item.category
        })
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.message || 'Error al actualizar inventario');
      }

      setInventario(prev => prev.map(i => i.id === item.id ? item : i));
      setEditandoItem(null);
      alert('✅ Producto y precio actualizados exitosamente.');
      await fetchInventario();
    } catch (err) {
      alert('❌ Error al actualizar producto: ' + err.message);
    }
  };

  const handleActualizarStockMinibarHabitacion = async (roomItem, minibarActualizado) => {
    if (!roomItem || (!roomItem.id && !roomItem.number)) return;

    setHabitaciones(prev => prev.map(h => 
      String(h.id) === String(roomItem.id) || String(h.number) === String(roomItem.number) 
        ? { ...h, minibar_stock: minibarActualizado } 
        : h
    ));

    try {
      const queryParam = roomItem.id ? `id=eq.${encodeURIComponent(roomItem.id)}` : `number=eq.${encodeURIComponent(roomItem.number)}`;

      const response = await fetch(`${supabaseUrl}/rest/v1/habitaciones?${queryParam}`, {
        method: 'PATCH',
        headers: { 
          'apikey': supabaseAnonKey, 
          'Authorization': `Bearer ${supabaseAnonKey}`, 
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({ 
          minibar_stock: minibarActualizado 
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error('Error Supabase PATCH 400:', errText);
      }
    } catch (e) {
      console.error('Error al sincronizar stock de minibar con Supabase:', e);
    }
  };

  const handleToggleServicioHabitacion = async (roomItem) => {
    const nuevoEstadoServicio = !roomItem.servicio_solicitado;
    setHabitaciones(prev => prev.map(h => h.id === roomItem.id || h.number === roomItem.number ? {
      ...h,
      servicio_solicitado: nuevoEstadoServicio
    } : h));
    setRoomToEditStatus(null);

    try {
      const targetId = String(roomItem.id);
      await fetch(`${supabaseUrl}/rest/v1/habitaciones?id=eq.${targetId}`, {
        method: 'PATCH',
        headers: { 'apikey': supabaseAnonKey, 'Authorization': `Bearer ${supabaseAnonKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ servicio_solicitado: nuevoEstadoServicio })
      });
    } catch (e) {}
  };

  const handleAgregarPersonal = async (e) => {
    e.preventDefault();
    if (!nuevoPersonal.nombre.trim() || !nuevoPersonal.turno.trim()) {
      return alert('⚠️ Ingrese el nombre y el turno del personal.');
    }
    
    const nuevoObj = {
      nombre: nuevoPersonal.nombre.trim(),
      rol: nuevoPersonal.rol,
      turno: nuevoPersonal.turno.trim()
    };

    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/personal`, {
        method: 'POST',
        headers: { 'apikey': supabaseAnonKey, 'Authorization': `Bearer ${supabaseAnonKey}`, 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
        body: JSON.stringify(nuevoObj)
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.message || 'Error en Supabase');
      }

      await fetchPersonal();
      setNuevoPersonal({ nombre: '', rol: 'Asistente', turno: '' });
      alert(`✅ Personal (${nuevoObj.nombre}) guardado con éxito.`);
    } catch (err) {
      alert('❌ Error al guardar personal: ' + err.message);
    }
  };

  const handleEliminarPersonal = async (id) => {
    if (!confirm('¿Desea eliminar a este integrante del personal?')) return;
    try {
      await fetch(`${supabaseUrl}/rest/v1/personal?id=eq.${id}`, {
        method: 'DELETE',
        headers: { 'apikey': supabaseAnonKey, 'Authorization': `Bearer ${supabaseAnonKey}` }
      });
      setPersonal(prev => prev.filter(p => p.id !== id));
      alert('🗑️ Personal eliminado.');
    } catch (err) {
      setPersonal(prev => prev.filter(p => p.id !== id));
    }
  };

  const handleEliminarInventario = async (id) => {
    if (!confirm('¿Desea eliminar este producto del inventario?')) return;
    try {
      await fetch(`${supabaseUrl}/rest/v1/inventario?id=eq.${id}`, {
        method: 'DELETE',
        headers: { 'apikey': supabaseAnonKey, 'Authorization': `Bearer ${supabaseAnonKey}` }
      });
      setInventario(prev => prev.filter(i => i.id !== id));
      alert('🗑️ Producto eliminado.');
    } catch (err) {
      setInventario(prev => prev.filter(i => i.id !== id));
    }
  };

  const abrirModalReposicion = (rep) => {
    setModalReposicionItem(rep);
    const iniciales = {};
    Object.entries(rep.desglose || {}).forEach(([idItem, qtyConsumida]) => {
      iniciales[idItem] = qtyConsumida;
    });
    setCantidadesRepuestas(iniciales);
  };

  const handleConfirmarReposicionParcial = async () => {
    if (!modalReposicionItem) return;

    const rep = modalReposicionItem;
    const habTarget = habitaciones.find(h => String(h.number) === String(rep.habitacion));
    const stockPrevio = habTarget?.minibar_stock || {};
    const nuevoStockMinibar = { ...stockPrevio };

    const faltantesTotales = {};
    let hayFaltantes = false;

    Object.entries(rep.desglose || {}).forEach(([idItem, qtyRequerida]) => {
      if (qtyRequerida <= 0) return;
      const qtyIngresada = cantidadesRepuestas[idItem] !== undefined
        ? Math.min(qtyRequerida, Math.max(0, parseInt(cantidadesRepuestas[idItem], 10) || 0))
        : qtyRequerida;
      const diferencia = qtyRequerida - qtyIngresada;

      if (diferencia > 0) {
        faltantesTotales[idItem] = diferencia;
        hayFaltantes = true;
      }

      nuevoStockMinibar[idItem] = (Number(nuevoStockMinibar[idItem]) || 0) + qtyIngresada;
    });

    try {
      if (habTarget) {
        const targetId = String(habTarget.id);
        await fetch(`${supabaseUrl}/rest/v1/habitaciones?id=eq.${encodeURIComponent(targetId)}`, {
          method: 'PATCH',
          headers: {
            'apikey': supabaseAnonKey,
            'Authorization': `Bearer ${supabaseAnonKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ minibar_stock: nuevoStockMinibar })
        });

        setHabitaciones(prev => prev.map(h =>
          String(h.id) === targetId || String(h.number) === String(rep.habitacion)
            ? { ...h, minibar_stock: nuevoStockMinibar }
            : h
        ));
      }

      if (hayFaltantes) {
        const notaAnterior = (rep.faltantes_obs || '').replace('[SIN STOCK EN ALMACÉN]', '').trim();
        const nuevaNota = notaAnterior
          ? `[SIN STOCK EN ALMACÉN] ${notaAnterior}`
          : '[SIN STOCK EN ALMACÉN]';

        if (rep.id) {
          await fetch(`${supabaseUrl}/rest/v1/reportes_consumo?id=eq.${rep.id}`, {
            method: 'PATCH',
            headers: {
              'apikey': supabaseAnonKey,
              'Authorization': `Bearer ${supabaseAnonKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              desglose: faltantesTotales,
              faltantes_obs: nuevaNota
            })
          });
        }
        setReportesHistorial(prev =>
          prev.map(r => (r === rep ? { ...r, desglose: faltantesTotales, faltantes_obs: nuevaNota } : r))
        );
        alert(`⚠️ Reposición guardada. Los artículos sin existencia en Hab. ${rep.habitacion} pasaron a la lista "No hay en Almacén" para compra.`);
      } else {
        if (rep.id) {
          await fetch(`${supabaseUrl}/rest/v1/reportes_consumo?id=eq.${rep.id}`, {
            method: 'DELETE',
            headers: {
              'apikey': supabaseAnonKey,
              'Authorization': `Bearer ${supabaseAnonKey}`
            }
          });
        }
        setReportesHistorial(prev => prev.filter(r => r !== rep));
        alert(`✅ Reposición de la Habitación ${rep.habitacion} completada al 100%.`);
      }

      setModalReposicionItem(null);
      setCantidadesRepuestas({});
      fetchReportes();
    } catch (err) {
      alert('❌ Error al actualizar la reposición: ' + err.message);
    }
  };

  const handleQtyChange = (id, delta) => {
    const actual = consumosSeleccionados[id] || 0;

    const prodInfo = inventario.find(i => i.id === id);
    const nombreProd = prodInfo?.name || id;
    const catProd = (prodInfo?.category || '').toLowerCase();
    const esMinibar = catProd === 'minibar' || catProd === 'bebida';

    const siguiente = actual + delta;

    // Utensilios y Lencería son dotación fija: se marcan libremente para cobro por faltante/daño
    if (!esMinibar) {
      setConsumosSeleccionados(prev => ({
        ...prev,
        [id]: siguiente
      }));
      return;
    }

    // Validación estricta solo para Minibar
    if (!selectedRoom) {
      setErrorStockLinea(prev => ({
        ...prev,
        [id]: 'Seleccione primero una habitación.'
      }));
      return;
    }

    const stockHab = selectedRoom.minibar_stock || {};
    const disponible = Number(stockHab[id] ?? 0);

    if (disponible <= 0 || siguiente > disponible) {
      setErrorStockLinea(prev => ({
        ...prev,
        [id]: `No hay en stock "${nombreProd}" en la Hab. ${selectedRoom.number} (Disponible: ${disponible}).`
      }));
      return;
    }

    setErrorStockLinea(prev => {
      const copia = { ...prev };
      delete copia[id];
      return copia;
    });

    setConsumosSeleccionados(prev => ({
      ...prev,
      [id]: siguiente
    }));
    };
  const getStatusClass = (status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('por facturar') || s.includes('sucia / por facturar')) return 'badge-danger';
    if (s.includes('bloqueada')) return 'badge-bloqueada';
    if (s.includes('ocupada')) return 'badge-ocupada';
    if (s.includes('garantizada')) return 'badge-garantizada';
    if (s.includes('reservada')) return 'badge-reservada-no-garantizada';
    if (s.includes('sucia')) return 'badge-sucia';
    return 'badge-disponible';
  };

  const subirEvidenciaASupabase = async (file) => {
    if (!file) return null;
    try {
      setSubiendoArchivo(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `evidencia_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${fileExt}`;

      const formData = new FormData();
      formData.append('file', file);

      const uploadUrl = `${supabaseUrl}/storage/v1/object/evidencias/${fileName}`;

      const response = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          'apikey': supabaseAnonKey,
          'Authorization': `Bearer ${supabaseAnonKey}`
        },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al subir archivo al servidor');
      }

      const publicUrl = `${supabaseUrl}/storage/v1/object/public/evidencias/${fileName}`;

      return {
        url: publicUrl,
        tipo: file.type.startsWith('video') ? 'video' : 'imagen',
        nombre: file.name
      };
    } catch (err) {
      console.error('Error detallado al subir evidencia:', err.message);
      alert('⚠️ No se pudo subir la evidencia: ' + err.message);
      return null;
    } finally {
      setSubiendoArchivo(false);
    }
  };

  const obtenerPersonalPorDepartamento = () => {
    return personal.filter(p => {
      const rolStr = (p.rol || '').toLowerCase();
      if (departamentoSeleccionado === 'Asistente') return rolStr.includes('asistente');
      if (departamentoSeleccionado === 'supervisores') return rolStr.includes('supervis');
      if (departamentoSeleccionado === 'Equipo Nocturno') return rolStr.includes('nocturn');
      return true;
    });
  };

  const handleEjecutarCheckout = async () => {
    if (!selectedRoom) {
      alert('⚠️ Por favor seleccione una habitación.');
      return;
    }
    if (!asistenteSeleccionada) {
      alert('⚠️ Por favor seleccione la persona encargada.');
      return;
    }
    if (Object.keys(errorStockLinea).length > 0) {
      alert('⚠️ Revise los productos marcados con error de stock en línea antes de procesar el check-out.');
      return;
    }

    const stockActualHab = selectedRoom.minibar_stock || {};
    for (const [idItem, qtyConsumida] of Object.entries(consumosSeleccionados)) {
      const cant = Number(qtyConsumida || 0);
      if (cant > 0) {
        const disponible = Number(stockActualHab[idItem] ?? 0);
        if (disponible < cant) {
          const prodInfo = inventario.find(i => i.id === idItem);
          setErrorStockLinea(prev => ({
            ...prev,
            [idItem]: `No hay en stock "${prodInfo?.name || idItem}" en la Hab. ${selectedRoom.number} (Disponible: ${disponible}).`
          }));
          return;
        }
      }
    }
    setSubiendoArchivo(true);

    try {
      const turnoCalculado = obtenerTurnoActual();

      let totalUSD = 0;
      inventario.forEach(item => {
        const qty = consumosSeleccionados[item.id] || 0;
        totalUSD += qty * item.price_usd;
      });

      const totalBs = totalUSD * tasaBCV;
      let datosEvidencia = null;

      if (archivoEvidencia) {
        datosEvidencia = await subirEvidenciaASupabase(archivoEvidencia);
      }

      const reporteCompleto = {
        asistente: asistenteSeleccionada,
        departamento: departamentoSeleccionado,
        turno: turnoCalculado,
        fecha: new Date().toISOString(),
        consumos: { ...consumosSeleccionados },
        faltantes_obs: itemPersonalizadoText.trim(),
        totalUSD,
        totalBs,
        tasaBCV,
        evidencia: datosEvidencia
      };

      const stockActual = selectedRoom.minibar_stock || {};
      const stockDescontado = { ...stockActual };

      Object.entries(consumosSeleccionados).forEach(([idItem, qtyConsumida]) => {
        if (qtyConsumida > 0) {
          const stockPrev = stockDescontado[idItem] !== undefined ? stockDescontado[idItem] : 0;
          stockDescontado[idItem] = Math.max(0, stockPrev - qtyConsumida);
        }
      });

      const newStatus = 'Sucia / Por Facturar';
      const roomTargetId = String(selectedRoom.id);

      const habResponse = await fetch(`${supabaseUrl}/rest/v1/habitaciones`, {
        method: 'POST',
        headers: { 'apikey': supabaseAnonKey, 'Authorization': `Bearer ${supabaseAnonKey}`, 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates' },
        body: JSON.stringify({
          id: roomTargetId,
          number: selectedRoom.number,
          floor: selectedRoom.floor,
          type: selectedRoom.type,
          status: newStatus,
          amount: totalUSD,
          reporte: reporteCompleto,
          minibar_stock: stockDescontado
        })
      });

      if (!habResponse.ok) {
        const errHab = await habResponse.json();
        throw new Error(errHab.message || 'Error al actualizar habitación');
      }

      const repResponse = await fetch(`${supabaseUrl}/rest/v1/reportes_consumo`, {
        method: 'POST',
        headers: { 'apikey': supabaseAnonKey, 'Authorization': `Bearer ${supabaseAnonKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          habitacion: selectedRoom.number,
          asistente: asistenteSeleccionada,
          turno: turnoCalculado,
          total_usd: totalUSD,
          total_bs: totalBs,
          tasa_bcv: tasaBCV,
          desglose: consumosSeleccionados,
          faltantes_obs: itemPersonalizadoText.trim(),
          evidencia: datosEvidencia // 🟢 Aseguramos que la evidencia viaje al historial
        })
      });

      if (!repResponse.ok) {
        const errRep = await repResponse.json();
        throw new Error(errRep.message || 'Error al registrar reporte de consumo');
      }

      setHabitaciones(prev => prev.map(h => h.id === roomTargetId || h.number === selectedRoom.number ? {
        ...h,
        status: newStatus,
        amount: totalUSD,
        reporte: reporteCompleto,
        servicio_solicitado: false,
        minibar_stock: stockDescontado
      } : h));

      alert(`✅ Check-out ejecutado exitosamente (${turnoCalculado}). Consumos descontados de Hab. ${selectedRoom.number}.`);
      setConsumosSeleccionados({});
      setArchivoEvidencia(null);
      setSelectedRoom(null);
      setAsistenteSeleccionada('');
      await fetchHabitacionesSilencioso();
      setErrorStockLinea({});
      fetchReportes();
    } catch (e) {
      alert('❌ Error al procesar el check-out: ' + e.message);
    } finally {
      setSubiendoArchivo(false);
    }
    
  };

  const handleConfirmarFacturacion = async (roomItem) => {
    try {
      const targetId = String(roomItem.id);
      await fetch(`${supabaseUrl}/rest/v1/habitaciones?id=eq.${targetId}`, {
        method: 'PATCH',
        headers: { 'apikey': supabaseAnonKey, 'Authorization': `Bearer ${supabaseAnonKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Sucia', amount: 0, reporte: null })
      });
      
      setHabitaciones(prev => prev.map(h => h.id === targetId || h.number === roomItem.number ? {
        ...h,
        status: 'Sucia',
        amount: 0,
        reporte: null,
        servicio_solicitado: false
      } : h));

      setRoomToBill(null);
      await fetchHabitacionesSilencioso();
      alert('✅ Facturación completada. La habitación pasa a Sucia.');
    } catch (e) {
      alert('Error al confirmar facturación.');
    }
  };

  const handleCambiarEstadoHabitacion = async (room, nuevoEstado, extras = {}) => {
  const payload = {
    status: nuevoEstado,
    ...extras,
  };

  try {
    const targetId = encodeURIComponent(String(room.id));
    const response = await fetch(`${supabaseUrl}/rest/v1/habitaciones?id=eq.${targetId}`, {
      method: 'PATCH',
      headers: {
        'apikey': supabaseAnonKey,
        'Authorization': `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Error PATCH marca_sucia en Supabase:', errText);
      alert(`❌ No se pudo guardar en Supabase: ${errText}`);
      return;
    }

    setHabitaciones(prev =>
      prev.map(h =>
        String(h.id) === String(room.id) || String(h.number) === String(room.number)
          ? { ...h, ...payload }
          : h
      )
    );

    setRoomToEditStatus(null);
    await fetchHabitacionesSilencioso();
  } catch (err) {
    console.error('Error de red al actualizar habitación:', err);
    alert(`❌ Error al actualizar habitación: ${err.message}`);
  }
};

  const habitacionesPendientes = habitaciones.filter(h => {
    const st = (h.status || '').toLowerCase();
    return st.includes('por facturar') || st.includes('sucia / por facturar');
  });

  const obtenerReportesFiltradosSupervisores = () => {
    const ahora = new Date();
    const inicioHoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 0, 0, 0);
    const finHoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 23, 59, 59);

    return reportesHistorial.filter(rep => {
      if (pisosupervisores !== 'todos') {
        const habStr = String(rep.habitacion || '');
        const pisoHab = habStr.length === 4 ? parseInt(habStr.substring(0, 2)) : parseInt(habStr.substring(0, 1));
        if (pisoHab !== parseInt(pisosupervisores)) return false;
      }

      if (!rep.fecha) return true;
      const fechaRep = new Date(rep.fecha);

      if (filtroTiempo === 'dia') {
        return fechaRep >= inicioHoy && fechaRep <= finHoy;
      } else if (filtroTiempo === 'semana') {
        const hace7Dias = new Date(ahora.getTime() - 7 * 24 * 60 * 60 * 1000);
        return fechaRep >= hace7Dias;
      } else if (filtroTiempo === 'mes') {
        return fechaRep.getMonth() === ahora.getMonth() && fechaRep.getFullYear() === ahora.getFullYear();
      } else if (filtroTiempo === 'todos_historico') {
        return true;
      }
      return true;
    });
  };

  const calcularListadoReposicion = () => {
    const filtrados = obtenerReportesFiltradosSupervisores();
    const acumuladoItems = {};

    filtrados.forEach(rep => {
      const desglose = rep.desglose || {};
      Object.entries(desglose).forEach(([idItem, qty]) => {
        if (qty > 0) {
          acumuladoItems[idItem] = (acumuladoItems[idItem] || 0) + qty;
        }
      });
    });

    return Object.entries(acumuladoItems).map(([idItem, totalQty]) => {
      const prod = inventario.find(i => i.id === idItem);
      return {
        id: idItem,
        nombre: prod?.name || idItem,
        categoria: prod?.category || 'minibar',
        totalFaltante: totalQty
      };
    });
  };
  const calcularFaltantesSinStockAlmacen = () => {
    const filtrados = obtenerReportesFiltradosSupervisores().filter(rep =>
      (rep.faltantes_obs || '').includes('[SIN STOCK EN ALMACÉN]')
    );
    const acumuladoItems = {};

    filtrados.forEach(rep => {
      Object.entries(rep.desglose || {}).forEach(([idItem, qty]) => {
        if (qty > 0) {
          acumuladoItems[idItem] = (acumuladoItems[idItem] || 0) + qty;
        }
      });
    });

    return Object.entries(acumuladoItems).map(([idItem, totalQty]) => {
      const prod = inventario.find(i => i.id === idItem);
      return {
        id: idItem,
        nombre: prod?.name || idItem,
        categoria: prod?.category || 'minibar',
        totalFaltante: totalQty
      };
    });
  };

  const [mostrarModalReposicion, setMostrarModalReposicion] = useState(false);
  const [mostrarControlAlmacen, setMostrarControlAlmacen] = useState(false);
  const [cantidadesCompraAlmacen, setCantidadesCompraAlmacen] = useState({});

  // Calcula cuánto está pendiente por reponer en habitaciones por id de artículo
  const obtenerPendienteHabitacionesPorItem = (idItem) => {
    return reportesHistorial.reduce((acc, rep) => {
      const obs = rep.faltantes_obs || '';
      const esPendiente =
        obs.includes('[SIN STOCK EN ALMACÉN]') ||
        obs.includes('[COMPRADO - LISTO PARA REPONER]') ||
        obs.includes('[PENDIENTE POR REPONER]');
      if (!esPendiente) return acc;
      const qty = Number(rep.desglose?.[idItem] || 0);
      return acc + (qty > 0 ? qty : 0);
    }, 0);
  };

  // Marca un faltante como comprado al proveedor (NO borra la reposición ni suma aún al minibar)
  const handleMarcarCompradoAlmacen = async (idItem) => {
    const afectados = reportesHistorial.filter(
      rep => (rep.faltantes_obs || '').includes('[SIN STOCK EN ALMACÉN]') && (Number(rep.desglose?.[idItem]) || 0) > 0
    );
    const totalComprado = afectados.reduce((sum, rep) => sum + (Number(rep.desglose?.[idItem]) || 0), 0);

    if (totalComprado <= 0) {
      alert('No hay cantidades marcadas como [SIN STOCK EN ALMACÉN] para este artículo.');
      return;
    }

    if (!confirm(`¿Registrar compra de ${totalComprado} und. para almacén? La reposición seguirá pendiente hasta reponer en la habitación.`)) {
      return;
    }

    try {
      const prodActual = inventario.find(i => i.id === idItem);
      if (prodActual) {
        const nuevoStockAlmacen = (Number(prodActual.stock) || 0) + totalComprado;
        await fetch(`${supabaseUrl}/rest/v1/inventario?id=eq.${encodeURIComponent(idItem)}`, {
          method: 'PATCH',
          headers: {
            'apikey': supabaseAnonKey,
            'Authorization': `Bearer ${supabaseAnonKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ stock: nuevoStockAlmacen })
        });
        setInventario(prev => prev.map(i => (i.id === idItem ? { ...i, stock: nuevoStockAlmacen } : i)));
      }

      for (const rep of afectados) {
        if (!rep.id) continue;
        const obsActual = rep.faltantes_obs || '';
        const obsActualizada = obsActual.includes('[SIN STOCK EN ALMACÉN]')
          ? obsActual.replaceAll('[SIN STOCK EN ALMACÉN]', '[COMPRADO - LISTO PARA REPONER]')
          : `${obsActual} [COMPRADO - LISTO PARA REPONER]`.trim();

        await fetch(`${supabaseUrl}/rest/v1/reportes_consumo?id=eq.${rep.id}`, {
          method: 'PATCH',
          headers: {
            'apikey': supabaseAnonKey,
            'Authorization': `Bearer ${supabaseAnonKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ faltantes_obs: obsActualizada })
        });
      }

      await fetchReportes();
      alert('✅ Compra registrada en almacén. Ya puedes realizar la reposición por habitación en el modal de Reposición.');
    } catch (err) {
      alert('❌ Error al registrar compra en almacén: ' + err.message);
    }
  };

  // Ingreso manual de compra desde el cuadro Control de Almacén
  const handleRegistrarCompraAlmacen = async (idItem) => {
    const qty = Number(cantidadesCompraAlmacen[idItem] || 0);
    if (!qty || qty <= 0) {
      alert('Ingresa una cantidad mayor a 0 para registrar la compra.');
      return;
    }

    try {
      const prodActual = inventario.find(i => i.id === idItem);
      if (!prodActual) return;

      const nuevoStock = (Number(prodActual.stock) || 0) + qty;
      await fetch(`${supabaseUrl}/rest/v1/inventario?id=eq.${encodeURIComponent(idItem)}`, {
        method: 'PATCH',
        headers: {
          'apikey': supabaseAnonKey,
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ stock: nuevoStock })
      });

      const afectados = reportesHistorial.filter(
        rep => (rep.faltantes_obs || '').includes('[SIN STOCK EN ALMACÉN]') && (Number(rep.desglose?.[idItem]) || 0) > 0
      );
      for (const rep of afectados) {
        if (!rep.id) continue;
        const obsActualizada = (rep.faltantes_obs || '').replaceAll('[SIN STOCK EN ALMACÉN]', '[COMPRADO - LISTO PARA REPONER]');
        await fetch(`${supabaseUrl}/rest/v1/reportes_consumo?id=eq.${rep.id}`, {
          method: 'PATCH',
          headers: {
            'apikey': supabaseAnonKey,
            'Authorization': `Bearer ${supabaseAnonKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ faltantes_obs: obsActualizada })
        });
      }

      setInventario(prev => prev.map(i => (i.id === idItem ? { ...i, stock: nuevoStock } : i)));
      setCantidadesCompraAlmacen(prev => ({ ...prev, [idItem]: '' }));
      await fetchReportes();
      alert(`✅ Se sumaron ${qty} und. al almacén de ${prodActual.name}.`);
    } catch (err) {
      alert('❌ Error al sumar compra al almacén: ' + err.message);
    }
  };

  const handleSeleccionarVista = (vistaId) => {
    if (vistaId === 'supervisores' && !accesoSupervisores) {
      setModalClaveDestino('supervisores');
      setClaveIngresada('');
      setErrorClave('');
      return;
    }
    if (vistaId === 'admin' && !accesoAdmin) {
      setModalClaveDestino('admin');
      setClaveIngresada('');
      setErrorClave('');
      return;
    }
    setRole(vistaId);
    reproducirCampanaRecepcion();
  };

  const handleValidarClaveAcceso = (e) => {
    e.preventDefault();
    if (modalClaveDestino === 'supervisores') {
      if (claveIngresada.trim() === CLAVE_SUPERVISORES) {
        setAccesoSupervisores(true);
        setRole('supervisores');
        setModalClaveDestino(null);
        setClaveIngresada('');
        setErrorClave('');
        reproducirCampanaRecepcion();
      } else {
        setErrorClave('❌ Clave incorrecta para Supervisores.');
      }
    } else if (modalClaveDestino === 'admin') {
      if (claveIngresada.trim() === CLAVE_ADMIN) {
        setAccesoAdmin(true);
        setRole('admin');
        setModalClaveDestino(null);
        setClaveIngresada('');
        setErrorClave('');
        reproducirCampanaRecepcion();
      } else {
        setErrorClave('❌ Clave incorrecta para Administración.');
      }
    }
  };

  const handleEjecutarReposicionHabitacion = async (reporte, cantidadesAReponer) => {
    const numHab = String(reporte.habitacion);
    const habTarget = habitaciones.find(h => String(h.number) === numHab);
    if (!habTarget) {
      alert(`No se encontró la habitación ${numHab}.`);
      return;
    }

    const desgloseActual = { ...(reporte.desglose || {}) };
    const minibarActual = { ...(habTarget.minibar_stock || {}) };
    const inventarioActual = inventario.map(item => ({ ...item }));
    let huboReposicion = false;

    try {
      for (const [idItem, qtySolicitadaRaw] of Object.entries(desgloseActual)) {
        const qtyPendiente = Number(qtySolicitadaRaw || 0);
        if (qtyPendiente <= 0) continue;

        const qtyIngresada = cantidadesAReponer
          ? Math.min(qtyPendiente, Math.max(0, Number(cantidadesAReponer[idItem] || 0)))
          : qtyPendiente;

        if (qtyIngresada <= 0) continue;

        const prodIdx = inventarioActual.findIndex(i => i.id === idItem);
        const stockAlmacen = prodIdx >= 0 ? Number(inventarioActual[prodIdx].stock || 0) : 0;

        if (stockAlmacen < qtyIngresada) {
          const nombreProd = prodIdx >= 0 ? inventarioActual[prodIdx].name : idItem;
          alert(`⚠️ Stock insuficiente en almacén para ${nombreProd} (Disponible: ${stockAlmacen}, Solicitado: ${qtyIngresada}).`);
          return;
        }

        // Sumar al minibar de la habitación
        minibarActual[idItem] = (Number(minibarActual[idItem]) || 0) + qtyIngresada;

        // Descontar del almacén general
        if (prodIdx >= 0) {
          inventarioActual[prodIdx].stock = stockAlmacen - qtyIngresada;
        }

        // Actualizar pendiente restante en la habitación
        const restante = qtyPendiente - qtyIngresada;
        if (restante > 0) {
          desgloseActual[idItem] = restante;
        } else {
          delete desgloseActual[idItem];
        }

        huboReposicion = true;
      }

      if (!huboReposicion) {
        alert('Indica al menos 1 unidad para reponer.');
        return;
      }

      // 1. Guardar minibar actualizado en habitaciones
      await fetch(`${supabaseUrl}/rest/v1/habitaciones?id=eq.${encodeURIComponent(String(habTarget.id))}`, {
        method: 'PATCH',
        headers: {
          'apikey': supabaseAnonKey,
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ minibar_stock: minibarActual })
      });

      // 2. Guardar stock actualizado en inventario
      for (const item of inventarioActual) {
        const original = inventario.find(orig => orig.id === item.id);
        if (original && Number(original.stock || 0) !== Number(item.stock || 0)) {
          await fetch(`${supabaseUrl}/rest/v1/inventario?id=eq.${encodeURIComponent(item.id)}`, {
            method: 'PATCH',
            headers: {
              'apikey': supabaseAnonKey,
              'Authorization': `Bearer ${supabaseAnonKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ stock: item.stock })
          });
        }
      }

      // 3. Actualizar o eliminar reporte pendiente en reportes_consumo
      const quedanItems = Object.values(desgloseActual).some(q => Number(q) > 0);
      if (reporte.id) {
        if (quedanItems) {
          await fetch(`${supabaseUrl}/rest/v1/reportes_consumo?id=eq.${reporte.id}`, {
            method: 'PATCH',
            headers: {
              'apikey': supabaseAnonKey,
              'Authorization': `Bearer ${supabaseAnonKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ desglose: desgloseActual })
          });
        } else {
          await fetch(`${supabaseUrl}/rest/v1/reportes_consumo?id=eq.${reporte.id}`, {
            method: 'DELETE',
            headers: {
              'apikey': supabaseAnonKey,
              'Authorization': `Bearer ${supabaseAnonKey}`
            }
          });
        }
      }

      setHabitaciones(prev =>
        prev.map(h =>
          String(h.id) === String(habTarget.id) || String(h.number) === numHab
            ? { ...h, minibar_stock: minibarActual }
            : h
        )
      );
      setInventario(inventarioActual);

      await fetchHabitacionesSilencioso();
      await fetchReportes();
      alert(`✅ Reposición aplicada a la Habitación ${numHab} y descontada del almacén.`);
    } catch (err) {
      alert('❌ Error al aplicar reposición: ' + err.message);
    }
  };

  const obtenerReportesConsolidadoPorFecha = () => {
  const ahora = new Date();
  const inicioHoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 0, 0, 0, 0);
  const finHoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 23, 59, 59, 999);

  // Calcular inicio (Lunes) y fin (Domingo) de la semana elegida
  const [anioS, mesS, diaS] = (fechaSemanaConsolidado || hoyISO).split('-').map(Number);
  const fechaBaseSemana = new Date(anioS, (mesS || 1) - 1, diaS || 1, 12, 0, 0);
  const diaSemana = fechaBaseSemana.getDay(); // 0 = Dom, 1 = Lun ... 6 = Sab
  const diffLunes = diaSemana === 0 ? -6 : 1 - diaSemana;

  const inicioSemana = new Date(fechaBaseSemana);
  inicioSemana.setDate(fechaBaseSemana.getDate() + diffLunes);
  inicioSemana.setHours(0, 0, 0, 0);

  const finSemana = new Date(inicioSemana);
  finSemana.setDate(inicioSemana.getDate() + 6);
  finSemana.setHours(23, 59, 59, 999);

  

  // Calcular rango del mes elegido ('YYYY-MM')
  const [anioM, mesM] = (mesConsolidado || mesActualISO).split('-').map(Number);
  const inicioMes = new Date(anioM, (mesM || 1) - 1, 1, 0, 0, 0, 0);
  const finMes = new Date(anioM, mesM || 1, 0, 23, 59, 59, 999);

  return reportesHistorial.filter(rep => {
    if (pisosupervisores !== 'todos') {
      const habStr = String(rep.habitacion || '');
      const pisoHab = habStr.length === 4 ? parseInt(habStr.substring(0, 2), 10) : parseInt(habStr.substring(0, 1), 10);
      if (pisoHab !== parseInt(pisosupervisores, 10)) return false;
    }

    if (!rep.fecha) return true;
    const fechaRep = new Date(rep.fecha);

    if (filtroTiempo === 'dia') {
      return fechaRep >= inicioHoy && fechaRep <= finHoy;
    }
    if (filtroTiempo === 'semana') {
      return fechaRep >= inicioSemana && fechaRep <= finSemana;
    }
    if (filtroTiempo === 'mes') {
      return fechaRep >= inicioMes && fechaRep <= finMes;
    }
    return true; // 'todos_historico'
  });
};

const calcularListadoReposicionConsolidado = () => {
  const filtrados = obtenerReportesConsolidadoPorFecha();
  const acumuladoItems = {};

  filtrados.forEach(rep => {
    const desglose = rep.desglose || {};
    Object.entries(desglose).forEach(([idItem, qty]) => {
      if (qty > 0) {
        acumuladoItems[idItem] = (acumuladoItems[idItem] || 0) + qty;
      }
    });
  });

  return Object.entries(acumuladoItems).map(([idItem, totalQty]) => {
    const prod = inventario.find(i => i.id === idItem);
    return {
      id: idItem,
      nombre: prod?.name || idItem,
      categoria: prod?.category || 'minibar',
      totalFaltante: totalQty
    };
  });
};


  const obtenerHabitacionesAmaLlaves = () => {
    return habitaciones
      .filter(h => {
        if (pisoAmaLlaves !== 'todos' && h.floor !== parseInt(pisoAmaLlaves)) {
          return false;
        }
        const st = (h.status || '').toLowerCase();
        if (filtroAmaLlaves === 'servicio') return h.servicio_solicitado;
        if (filtroAmaLlaves === 'sucia') return st.includes('sucia');
        if (filtroAmaLlaves === 'garantizada') return st.includes('garantizada') && !st.includes('no garantizada');
        if (filtroAmaLlaves === 'no_garantizada') return st.includes('no garantizada') || (st.includes('reservada') && !st.includes('garantizada'));  
        if (filtroAmaLlaves === 'ocupada') return st.includes('ocupada');
        return true;
      })
      .sort((a, b) => parseInt(a.number) - parseInt(b.number));
  };

   const esProductoBebida = (item) => {
    const cat = (item.category || '').toLowerCase();
    const sub = (item.subcategory || '').toLowerCase();
    const id = (item.id || '').toLowerCase();
    const name = (item.name || '').toLowerCase();
    if (cat === 'bebida' || sub === 'bebidas') return true;
    return (
      cat === 'minibar' && (
        id.includes('agua') || id.includes('gatorade') || id.includes('pepsi') ||
        id.includes('polar') || id.includes('redbull') || id.includes('solera') ||
        id.includes('golden') || name.includes('agua') || name.includes('gatorade') ||
        name.includes('pepsi') || name.includes('polar') || name.includes('redbull') ||
        name.includes('solera') || name.includes('kolita')
      )
    );
  };

  const bebidasMinibarLista = ordenarInventarioJerarquico(
    inventario.filter(i => {
      const cat = (i.category || '').toLowerCase();
      return (cat === 'minibar' || cat === 'bebida') && esProductoBebida(i);
    })
  );

  const snacksMinibarLista = ordenarInventarioJerarquico(
    inventario.filter(i => {
      const cat = (i.category || '').toLowerCase();
      return cat === 'minibar' && !esProductoBebida(i);
    })
  );

  return (
    <div className="app-container">
      <style>{`
        body { margin: 0; background-color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; color: #1e293b; }
        .app-container { min-height: 100vh; display: flex; flex-direction: column; }
        header { background-color: #1e3a8a; border-bottom: 1px solid #3b82f6; padding: 12px 20px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; color: #fff; }
        .logo-box { display: flex; align-items: center; background: #ffffff; padding: 4px 10px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .logo-box img { height: 38px; width: auto; display: block; object-fit: contain; }
        .nav-buttons { display: flex; background: #1d4ed8; padding: 4px; border-radius: 8px; gap: 4px; flex-wrap: wrap; }
        .nav-btn { padding: 6px 12px; border-radius: 6px; font-weight: bold; font-size: 12px; cursor: pointer; border: none; background: transparent; color: #e2e8f0; }
        .nav-btn.active { background: #f6ab29; color: #0f172a; }
        main { flex: 1; padding: 16px; max-width: 1440px; margin: 0 auto; width: 100%; box-sizing: border-box; }
        .bcv-box { display: flex; align-items: center; background: #1d4ed8; padding: 6px 12px; border-radius: 8px; border: 1px solid #3b82f6; gap: 8px; color: #fef08a; font-weight: bold; font-size: 12px; }
        .btn-update { background: #f6ab29; color: #0f172a; border: none; padding: 8px 12px; border-radius: 8px; cursor: pointer; font-weight: bold; font-size: 12px; }
        
        .badge-disponible { background: #bbf7d0; color: #065f46; }
        .badge-ocupada { background: #7dd3fc; color: #0369a1; }
        .badge-sucia { background: #fde047; color: #713f12; }
        .badge-reservada-no-garantizada { background: #f472b6; color: #831843; }
        .badge-garantizada { background: #f6ab29; color: #ffffff; }
        .badge-danger { background: #ef4444; color: #ffffff; }
        .badge-bloqueada { background: #dc2626; color: #ffffff; }

        @keyframes pulseAlert { 0% { opacity: 1; transform: scale(1); } 50% { opacity: 0.5; transform: scale(0.97); } 100% { opacity: 1; transform: scale(1); } }
        .alerta-parpadeante { animation: pulseAlert 1s infinite ease-in-out; }

        table { width: 100%; border-collapse: collapse; text-align: left; font-size: 12px; background: #fff; border-radius: 8px; }
        th, td { padding: 8px; border: 1px solid #94a3b8; }
        th { background: #e2e8f0; color: #0f172a; }
        .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.6); display: flex; justify-content: center; align-items: center; z-index: 1000; padding: 16px; }
        .modal-card { background: #fff; padding: 24px; border-radius: 12px; max-width: 1200px; width: 100%; max-height: 90vh; overflow-y: auto; }
        .card-box { background: #fff; padding: 20px; border-radius: 8px; border: 1px solid #cbd5e1; display: flex; flex-direction: column; gap: 16px; }
        input, select { padding: 8px; border-radius: 6px; border: 1px solid #cbd5e1; width: 100%; box-sizing: border-box; }
        button.primary { background: #1e3a8a; color: #fff; padding: 12px; border-radius: 8px; font-weight: bold; border: none; cursor: pointer; width: 100%; transition: opacity 0.2s; }
        button.primary:disabled { opacity: 0.6; cursor: not-allowed; }
        button.success { background: #059669; color: #fff; padding: 12px; border-radius: 8px; font-weight: bold; border: none; cursor: pointer; }

        @media print {
          body * { visibility: hidden; }
          .modal-overlay, .modal-overlay * { visibility: visible; }
          .modal-overlay { position: absolute; left: 0; top: 0; width: 100%; height: auto; background: transparent; padding: 0; display: block !important; }
          .modal-card { max-width: 100% !important; width: 100% !important; max-height: none !important; box-shadow: none; overflow: visible !important; position: static !important; margin: 0; padding: 0; }
          button { display: none !important; }
          div[style*="max-height"] { max-height: none !important; overflow: visible !important; }
        }
      `}</style>

      {/* HEADER */}
      <header>
        <div className="logo-box">
          <img src="/logo_condor.png" alt="Hotel Cóndor Suites" />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {!notificacionesPermitidas && (
            <button 
              onClick={solicitarPermisoNotificacionesManual}
              style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', fontWeight: 'bold', fontSize: '11px', cursor: 'pointer' }}>
              🔔 Activar Alarma Minimizada
            </button>
          )}

          <div className="bcv-box">
            <span>💵 BCV:</span>
            <span style={{ color: '#fff' }}>Bs. {tasaBCV.toFixed(2)}</span>
          </div>

          <button
            type="button"
            onClick={() => setMostrarModalAmenidades(true)}
            className="btn-update"
            style={{
              background: mostrarModalAmenidades ? '#0f766e' : '#e0f2fe',
              color: mostrarModalAmenidades ? '#fff' : '#0f172a'
            }}
          >
            🧴 Amenidades por Piso
          </button>

          <button
            onClick={() => setRole('asistente')}
            className="btn-update"
            style={{ background: role === 'asistente' ? '#10b981' : '#f6ab29', color: role === 'asistente' ? '#fff' : '#0f172a' }}>
            📱 Asistente Móvil
          </button>
        </div>

        <div className="nav-buttons">
          {[
            { id: 'recepcion', label: 'Recepción' },
            { id: 'supervisores', label: '🔒 Supervisores' },
            { id: 'amadelhaves', label: 'Ama de Llaves' },
            { id: 'admin', label: '🔒 Administración' }
          ].map(m => (
            <button 
              key={m.id} 
              onClick={() => handleSeleccionarVista(m.id)}
              className={`nav-btn ${role === m.id ? 'active' : ''}`}>
              {m.label}
            </button>
          ))}
        </div>
      </header>

      <main>
        {/* VISTA 1: RECEPCIÓN */}
        {role === 'recepcion' && (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0, fontSize: '18px', color: '#1e3a8a' }}>🏨 Estado General de Habitaciones</h2>
        
        {/* 🏷️ Insignia de Ocupadas del Día */}
        <span style={{ 
          background: '#0284c7', 
          color: '#fff', 
          padding: '6px 12px', 
          borderRadius: '8px', 
          fontWeight: 'bold', 
          fontSize: '13px',
          boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
        }}>
          Ocupadas del Día: {habitaciones.filter(h => (h.status || '').toLowerCase().includes('ocupada')).length} Hab.
        </span>
      </div>

      <button 
        onClick={() => setMostrarReporteRecepcion(true)}
        className="primary" 
        style={{ background: '#059669', width: 'auto', padding: '10px 16px', fontSize: '13px' }}>
        📊 Consumos Facturados (Cierre de Turno)
      </button>
    </div>

            {habitacionesPendientes.length > 0 && (
              <div className="alerta-parpadeante" style={{ background: '#fef2f2', border: '2px solid #ef4444', borderRadius: '8px', padding: '14px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <div style={{ color: '#991b1b', fontWeight: 'bold' }}>
                  🔔 ¡ATENCIÓN RECEPCIÓN! Hay {habitacionesPendientes.length} salida(s) pendientes por facturar.
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {habitacionesPendientes.map(h => (
                    <button key={h.id} onClick={() => setRoomToBill(h)} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                      Facturar Hab. {h.number} (${h.amount})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Ubicación</th>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => <th key={n} style={{ textAlign: 'center' }}>0{n}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {[3, 4, 5, 6, 7, 8, 9, 10].map(piso => (
                    <tr key={piso}>
                      <td style={{ fontWeight: 'bold', background: '#f1f5f9' }}>PISO {piso}</td>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(numCol => {
                        const numStr = piso === 10 ? (numCol <= 4 ? `100${numCol}` : null) : `${piso}0${numCol}`;
                        const hab = habitaciones.find(h => h.number === numStr);
                        if (!hab) return <td key={numCol} style={{ background: '#f8fafc' }}></td>;
                        const badgeClass = getStatusClass(hab.status);
                        const esAlerta = (hab.status || '').toLowerCase().includes('por facturar');
                        const esSucia = (hab.status || '').toLowerCase() === 'sucia';
                        const badgeSucia = esSucia ? hab.marca_sucia : null; // 'G' o 'NG'

                        return (
                          <td 
                            key={hab.id} 
                            onClick={() => {
                              if (esAlerta) setRoomToBill(hab);
                              else setRoomToEditStatus(hab);
                            }}
                            className={`${badgeClass} ${esAlerta ? 'alerta-parpadeante' : ''}`}
                            style={{ cursor: 'pointer', height: '70px', verticalAlign: 'top', position: 'relative' }}>
                            
                          {badgeSucia && (
                            <span
                              title={badgeSucia === 'G' ? 'Sucia - Garantizada' : 'Sucia - No Garantizada'}
                              style={{
                                position: 'absolute',
                                top: '4px',
                                right: '6px',
                                background: badgeSucia === 'G' ? '#f6ab29' : '#f472b6',
                                color: badgeSucia === 'G' ? '#ffffff' : '#831843',
                                fontWeight: '900',
                                fontSize: '11px',
                                lineHeight: '1',
                                padding: '2px 5px',
                                borderRadius: '4px',
                                border: '1px solid rgba(255,255,255,0.85)',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
                                zIndex: 2
                              }}>
                              {badgeSucia}
                            </span>
                          )}

                            {hab.servicio_solicitado && (
                              <span 
                                title="Solicitud de Servicio Activa"
                                style={{ 
                                  position: 'absolute', 
                                  top: '4px', 
                                  right: '6px', 
                                  background: '#fef08a', 
                                  color: '#dc2626', 
                                  fontWeight: '900', 
                                  fontSize: '14px', 
                                  lineHeight: '1',
                                  padding: '2px 5px', 
                                  borderRadius: '4px',
                                  border: '1px solid #dc2626',
                                  boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
                                }}>
                                S
                              </span>
                            )}

                            <div style={{ fontWeight: 'bold', marginTop: badgeSucia || hab.servicio_solicitado ? '16px' : '0' }}>
                             {hab.number} / {(hab.type || '').substring(0,3)}
                              </div>
                            <div style={{ fontSize: '10px', marginTop: '4px', fontWeight: 'bold' }}>{hab.status}</div>
                            {hab.amount > 0 && (
                              <div style={{ fontSize: '11px', fontWeight: 'bold', marginTop: '2px' }}>
                                ${hab.amount} USD <br/><small>(Bs. {(hab.amount * tasaBCV).toFixed(2)})</small>
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODAL DE ACCESO PRIVADO POR CLAVE (SUPERVISORES Y ADMINISTRACIÓN) */}
        {modalClaveDestino && (
          <div className="modal-overlay">
            <div className="modal-card" style={{ maxWidth: '400px', textAlign: 'center' }}>
              <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', color: '#1e3a8a' }}>
                🔐 Acceso Restringido
              </h3>
              <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>
                Ingrese la clave autorizada para ingresar al panel de{' '}
                <strong>{modalClaveDestino === 'supervisores' ? 'Supervisores' : 'Administración'}</strong>:
              </p>

              <form onSubmit={handleValidarClaveAcceso} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <input
                  type="password"
                  autoFocus
                  placeholder="Ingrese clave de acceso..."
                  value={claveIngresada}
                  onChange={(e) => {
                    setClaveIngresada(e.target.value);
                    if (errorClave) setErrorClave('');
                  }}
                  style={{ textAlign: 'center', fontSize: '16px', letterSpacing: '2px', fontWeight: 'bold' }}
                />

                {errorClave && (
                  <div style={{ background: '#fef2f2', color: '#dc2626', padding: '8px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', border: '1px solid #fca5a5' }}>
                    {errorClave}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="submit" className="primary" style={{ flex: 1, background: '#1e3a8a' }}>
                    🔓 Ingresar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModalClaveDestino(null);
                      setClaveIngresada('');
                      setErrorClave('');
                    }}
                    style={{ background: '#cbd5e1', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL REPORTE DE CONSUMOS FACTURADOS PARA RECEPCIÓN CON CONCILIACIÓN POR TURNO */}
        {mostrarReporteRecepcion && (
          <div className="modal-overlay">
            <div className="modal-card" style={{ maxWidth: '850px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #1e3a8a', paddingBottom: '10px', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#1e3a8a' }}>📊 Relación de Consumos Facturados — Cierre de Turno</h3>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#1e293b' }}>Filtrar Turno:</label>
                  <select 
                    value={turnoSeleccionadoRecepcion} 
                    onChange={(e) => setTurnoSeleccionadoRecepcion(e.target.value)}
                    style={{ padding: '6px 10px', fontSize: '12px', fontWeight: 'bold', borderRadius: '6px', background: '#fef08a', border: '1px solid #ca8a04', cursor: 'pointer' }}>
                    <option value="todos">🌐 Todos los Turnos de Hoy</option>
                    <option value="1er">1er Turno (7:00 am - 3:00 pm)</option>
                    <option value="2do">2do Turno (3:00 pm - 11:00 pm)</option>
                    <option value="3er">3er Turno (11:00 pm - 7:00 am)</option>
                  </select>
                </div>
              </div>

              <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>
                Resumen de arqueo de caja y consumos facturados para la conciliación del turno seleccionado:
              </p>

              <div style={{ maxHeight: '380px', overflowY: 'auto', marginBottom: '20px' }}>
                {obtenerReportesRecepcionPorTurno().length === 0 ? (
                  <p style={{ fontSize: '13px', color: '#64748b', fontStyle: 'italic', textAlign: 'center', padding: '30px' }}>
                    No hay consumos facturados registrados para el turno seleccionado el día de hoy.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {obtenerReportesRecepcionPorTurno().map((rep, idx) => (
                      <div key={idx} style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px', marginBottom: '8px' }}>
                          <div>
                            <strong style={{ fontSize: '14px', color: '#1e3a8a' }}>Habitación {rep?.habitacion || 'N/A'}</strong>
                          </div>
                          <div style={{ fontSize: '11px', fontWeight: 'bold', background: '#e2e8f0', padding: '2px 6px', borderRadius: '4px' }}>
                            Asistente: {rep?.asistente || 'N/A'} — <span style={{ color: '#1d4ed8' }}>{rep?.turno || 'N/A'}</span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '8px' }}>
                          {Object.entries(rep?.desglose || {}).map(([idItem, qty]) => {
                            if (qty <= 0) return null;
                            const prod = (inventario || []).find(i => i.id === idItem);
                            const precioUnitario = prod?.price_usd || 0;
                            const subtotal = qty * precioUnitario;
                            return (
                              <div key={idItem} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                                <span>{qty}x {prod?.name || idItem} (${precioUnitario.toFixed(2)} c/u)</span>
                                <strong>${subtotal.toFixed(2)} USD</strong>
                              </div>
                            );
                          })}
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '16px', borderTop: '1px dashed #cbd5e1', paddingTop: '6px', fontSize: '13px', fontWeight: 'bold' }}>
                          <span>Total USD: ${(rep?.total_usd || 0).toFixed(2)}</span>
                          <span style={{ color: '#059669' }}>Total Bs: Bs. {(rep?.total_bs || 0).toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => window.print()} className="primary" style={{ flex: 1, background: '#1e3a8a' }}>
                  🖨️ Imprimir Relación de Turno Seleccionado
                </button>
                <button onClick={() => setMostrarReporteRecepcion(false)} style={{ background: '#cbd5e1', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL CAMBIAR ESTADO / SOLICITAR SERVICIO */}
        {roomToEditStatus && (
          <div className="modal-overlay">
            <div className="modal-card">
              <h3 style={{ margin: '0 0 12px 0', fontSize: '18px' }}>🏨 Gestionar Habitación {roomToEditStatus.number}</h3>
              <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>
                Estado actual: <strong>{roomToEditStatus.status}</strong>
                {roomToEditStatus.marca_sucia ? ` (${roomToEditStatus.marca_sucia})` : ''}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {((roomToEditStatus.status || '').toLowerCase().includes('ocupada')) && (
                  <button
                    onClick={() => handleToggleServicioHabitacion(roomToEditStatus)}
                    style={{
                      background: roomToEditStatus.servicio_solicitado ? '#61ee8e' : '#f4ce8d',
                      color: '#fff',
                      padding: '12px',
                      borderRadius: '8px',
                      fontWeight: 'bold',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '13px',
                      marginBottom: '8px',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>
                    {roomToEditStatus.servicio_solicitado ? '❌ Cancelar Solicitud de Servicio (Quitar S)' : '🧹 / 🛎️ Solicitar Servicio a Habitación Ocupada (Marcar S)'}
                  </button>
                )}

                <button
                  className="primary"
                  onClick={() => handleCambiarEstadoHabitacion(roomToEditStatus, 'Ocupada', { marca_sucia: null })}
                  style={{ background: '#0284c7' }}
                >
                  Marcar como OCUPADA
                </button>

                <button
                  className="primary"
                  onClick={() => {
                    const esSuciaActual = (roomToEditStatus.status || '').toLowerCase() === 'sucia';
                    if (esSuciaActual) {
                      handleCambiarEstadoHabitacion(roomToEditStatus, 'Sucia', { marca_sucia: 'G' });
                    } else {
                      handleCambiarEstadoHabitacion(roomToEditStatus, 'Garantizada', { marca_sucia: null });
                    }
                  }}
                  style={{ background: '#ca7814' }}
                >
                  Marcar como GARANTIZADA {(roomToEditStatus.status || '').toLowerCase() === 'sucia' ? '(Sucia · G)' : ''}
                </button>

                <button
                  className="primary"
                  onClick={() => {
                    const esSuciaActual = (roomToEditStatus.status || '').toLowerCase() === 'sucia';
                    if (esSuciaActual) {
                      handleCambiarEstadoHabitacion(roomToEditStatus, 'Sucia', { marca_sucia: 'NG' });
                    } else {
                      handleCambiarEstadoHabitacion(roomToEditStatus, 'Reservada', { marca_sucia: null });
                    }
                  }}
                  style={{ background: '#fda3d2', color: '#831843' }}
                >
                  Marcar como RESERVADA {(roomToEditStatus.status || '').toLowerCase() === 'sucia' ? '(Sucia · NG)' : ''}
                </button>

                <button
                  className="primary"
                  onClick={() => handleCambiarEstadoHabitacion(roomToEditStatus, 'Sucia', { marca_sucia: null })}
                  style={{ background: '#e1b32a', color: '#713f12' }}
                >
                  Marcar como SUCIA
                </button>

                <button
                  className="primary"
                  onClick={() => handleCambiarEstadoHabitacion(roomToEditStatus, 'Bloqueada', { marca_sucia: null })}
                  style={{ background: '#c01818' }}
                >
                  Marcar como BLOQUEADA
                </button>

                <button
                  className="primary"
                  onClick={() => handleCambiarEstadoHabitacion(roomToEditStatus, 'Disponible', { marca_sucia: null })}
                  style={{ background: '#2a9976' }}
                >
                  Marcar como DISPONIBLE
                </button>

                <button
                  onClick={() => setRoomToEditStatus(null)}
                  style={{ background: '#cbd5e1', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', marginTop: '8px' }}
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}

       {/* MODAL DE FACTURACIÓN */}
        {roomToBill && roomToBill.reporte && (
          <div className="modal-overlay">
            <div className="modal-card">
              <h3 style={{ margin: '0 0 8px 0', fontSize: '18px' }}>🧾 Facturación Check-Out — Habitación {roomToBill.number}</h3>
              <p style={{ fontSize: '12px', color: '#64748b' }}>
                Encargado/a: <strong>{roomToBill.reporte?.asistente || 'N/A'}</strong> — <span style={{ color: '#1e3a8a', fontWeight: 'bold' }}>{roomToBill.reporte?.turno || 'Turno N/A'}</span>
              </p>

              {/* 📸 EVIDENCIA MULTIMEDIA REDUCIDA */}
              {roomToBill.reporte?.evidencia?.url && (
                <div style={{ background: '#f1f5f9', padding: '10px', borderRadius: '8px', marginBottom: '12px', textAlign: 'center' }}>
                  <span style={{ fontSize: '11px', fontWeight: 'bold', display: 'block', marginBottom: '6px', textAlign: 'left' }}>📸 EVIDENCIA MULTIMEDIA:</span>
                  {roomToBill.reporte.evidencia.tipo === 'video' ? (
                    <video src={roomToBill.reporte.evidencia.url} controls style={{ maxWidth: '100%', height: '140px', borderRadius: '6px', objectFit: 'contain' }} />
                  ) : (
                    <img src={roomToBill.reporte.evidencia.url} alt="Evidencia" style={{ maxWidth: '100%', height: '140px', objectFit: 'cover', borderRadius: '6px', cursor: 'pointer' }} onClick={() => window.open(roomToBill.reporte.evidencia.url, '_blank')} title="Click para ver en tamaño completo" />
                  )}
                  <div style={{ fontSize: '10px', color: '#64748b', marginTop: '4px' }}>Haz clic en la imagen si deseas verla a mayor tamaño.</div>
                </div>
              )}

              {/* ⚠️ NOTA DE FALTANTE / PIEZA DAÑADA */}
              {roomToBill.reporte?.faltantes_obs && roomToBill.reporte.faltantes_obs.trim() !== '' && (
                <div style={{ background: '#fff3cd', border: '1px solid #ffeeba', padding: '10px', borderRadius: '8px', marginBottom: '12px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#856404', display: 'block', marginBottom: '2px' }}>
                    ⚠️ NOTA DE FALTANTE / DAÑO REPORTADO:
                  </span>
                  <p style={{ margin: 0, fontSize: '13px', color: '#533f03', fontWeight: 'bold' }}>
                    {roomToBill.reporte.faltantes_obs}
                  </p>
                </div>
              )}

              <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '12px', textTransform: 'uppercase' }}>Consumos:</h4>
                
                {(() => {
                  const consumosValidos = Object.entries(roomToBill.reporte?.consumos || {}).filter(([_, qty]) => qty > 0);
                  
                  if (consumosValidos.length === 0 || (roomToBill.reporte?.totalUSD || 0) === 0) {
                    return (
                      <div style={{ 
                        margin: '10px 0', 
                        fontSize: '25px', 
                        fontWeight: 'bold', 
                        color: '#059669', 
                        background: '#ecfdf5', 
                        padding: '8px 12px', 
                        borderRadius: '6px', 
                        border: '1px solid #a7f3d0' 
                      }}>
                        ✅ Habitación OK sin consumo
                      </div>
                    );
                  }

                  return consumosValidos.map(([id, qty]) => {
                    const item = inventario.find(i => i.id === id);
                    return (
                      <div key={id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', margin: '4px 0' }}>
                        <span>{qty}x {item?.name || id}</span>
                        <strong>${(qty * (item?.price_usd || 0)).toFixed(2)} USD</strong>
                      </div>
                    );
                  });
                })()}

                <hr style={{ margin: '10px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', fontWeight: 'bold' }}>
                  <span>TOTAL USD:</span>
                  <span>${(roomToBill.reporte?.totalUSD || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '16px', fontWeight: 'bold', color: '#059669', marginTop: '4px' }}>
                  <span>TOTAL BS (BCV {tasaBCV.toFixed(2)}):</span>
                  <span>Bs. {(roomToBill.reporte?.totalBs || 0).toFixed(2)}</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="success" onClick={() => handleConfirmarFacturacion(roomToBill)} style={{ flex: 1 }}>
                  ✅ Cobrado / Cambiar a Sucia
                </button>
                <button onClick={() => setRoomToBill(null)} style={{ background: '#cbd5e1', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}

{/* VISTA 2: ASISTENTE MÓVIL */}
        {role === 'asistente' && (
          <div style={{ maxWidth: '650px', margin: '0 auto', width: '100%' }} className="card-box">
            <h2 style={{ fontSize: '20px', margin: 0 }}>Check-Out e Inspección Móvil</h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Seleccionar Piso</label>
                <select value={selectedFloor} onChange={(e) => {
                  const pisoNum = parseInt(e.target.value);
                  setSelectedFloor(pisoNum);
                  const habsPiso = habitaciones.filter(h => h.floor === pisoNum);
                  setSelectedRoom(habsPiso[0] || null);
                }} style={{ width: '100%' }}>
                  {[3, 4, 5, 6, 7, 8, 9, 10].map(p => <option key={p} value={p}>Piso {p}</option>)}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Departamento / Rol</label>
                <select 
                  value={departamentoSeleccionado} 
                  onChange={(e) => {
                    setDepartamentoSeleccionado(e.target.value);
                    setAsistenteSeleccionada('');
                  }} 
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f1f5f9', fontWeight: 'bold' }}>
                  <option value="Asistente">🧹 Asistentes (Piso)</option>
                  <option value="supervisores">📋 Supervisores</option>
                  <option value="Equipo Nocturno">🌙 Equipo Nocturno</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Encargado/a de Turno</label>
                <select 
                  value={asistenteSeleccionada} 
                  onChange={(e) => setAsistenteSeleccionada(e.target.value)} 
                  style={{ width: '100%', maxHeight: '220px', overflowY: 'auto', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                  <option value="">-- Seleccionar Persona --</option>
                  {obtenerPersonalPorDepartamento().map(a => (
                    <option key={a.id} value={a.nombre}>
                      {a.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="card-box" style={{ background: '#f8fafc', width: '100%', boxSizing: 'border-box' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Habitación del Piso {selectedFloor}</label>
                <select value={selectedRoom?.id || ''} onChange={(e) => setSelectedRoom(habitaciones.find(h => h.id === e.target.value))} style={{ width: '100%' }}>
                  <option value="">Seleccione habitación...</option>
                  {habitaciones.filter(h => h.floor === selectedFloor).map(h => <option key={h.id} value={h.id}>Habitación {h.number} ({h.type}) — {h.status}</option>)}
                </select>
              </div>

              {selectedRoom && (
                <>
                  <div>
                    <h4 style={{ margin: '0 0 12px 0', fontSize: '13px', textTransform: 'uppercase', color: '#1e3a8a', borderBottom: '2px solid #1e3a8a', paddingBottom: '4px' }}>📦 Registro de Consumos e Inspección</h4>
                    
                    {/* 1. SECCIÓN: MINIBAR - BEBIDAS */}
                    <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#1e3a8a', backgroundColor: '#e0f2fe', padding: '6px 10px', borderRadius: '6px', margin: '10px 0 6px 0', textTransform: 'uppercase' }}>
                      Minibar - Bebidas
                    </div>
                    {inventario.filter(item => {
                      const cat = (item.category || '').toLowerCase();
                      const id = (item.id || '').toLowerCase();
                      const name = (item.name || '').toLowerCase();
                      return cat === 'minibar' && (
                        id.includes('agua') || id.includes('gatorade') || id.includes('pepsi') || 
                        id.includes('polar') || id.includes('redbull') || id.includes('solera') || 
                        id.includes('golden') || name.includes('agua') || name.includes('gatorade') || 
                        name.includes('pepsi') || name.includes('polar') || name.includes('redbull') || 
                        name.includes('solera') || name.includes('kolita')
                      );
                     }).map(item => {
  return (() => {
    const stockHab = Number(selectedRoom?.minibar_stock?.[item.id] ?? 0);
    const hayError = Boolean(errorStockLinea[item.id]);
    return (
      <div
        key={item.id}
        style={{
          display: 'flex',
          flexDirection: 'column',
          background: '#fff',
          padding: '10px',
          borderRadius: '8px',
          border: hayError ? '1px solid #ef4444' : '1px solid #cbd5e1',
          marginBottom: '8px',
          width: '100%',
          boxSizing: 'border-box'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ fontWeight: 'bold', fontSize: '13px' }}>{item.name}</span>
            <div style={{ fontSize: '11px', color: '#64748b' }}>
              ${Number(item.price_usd || 0).toFixed(2)} USD ·{' '}
              <span style={{ color: stockHab > 0 ? '#059669' : '#dc2626', fontWeight: 'bold' }}>
                Stock Hab. {selectedRoom?.number}: {stockHab}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button type="button" onClick={() => handleQtyChange(item.id, -1)} style={{ width: '32px', height: '32px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#f1f5f9', fontWeight: 'bold' }}>-</button>
            <span style={{ width: '24px', textAlign: 'center', fontWeight: 'bold' }}>{consumosSeleccionados[item.id] || 0}</span>
            <button type="button" onClick={() => handleQtyChange(item.id, 1)} style={{ width: '32px', height: '32px', borderRadius: '6px', border: 'none', background: '#1e3a8a', color: '#fff', fontWeight: 'bold' }}>+</button>
          </div>
        </div>

        {hayError && (
          <div
            role="alert"
            style={{
              marginTop: '8px',
              padding: '6px 10px',
              borderRadius: '6px',
              background: '#fef2f2',
              color: '#b91c1c',
              fontSize: '12px',
              fontWeight: 'bold'
            }}
          >
            ⚠️ {errorStockLinea[item.id]}
          </div>
        )}
      </div>
    );
   })()}
   )};
                  
                    {/* 2. SECCIÓN: MINIBAR - DULCES Y SNACKS */}
                    <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#1e3a8a', backgroundColor: '#e0f2fe', padding: '6px 10px', borderRadius: '6px', margin: '14px 0 6px 0', textTransform: 'uppercase' }}>
                      Minibar - Dulces y Snacks
                    </div>
                    {inventario.filter(item => {
                      const cat = (item.category || '').toLowerCase();
                      const id = (item.id || '').toLowerCase();
                      const name = (item.name || '').toLowerCase();
                      const esBebida = id.includes('agua') || id.includes('gatorade') || id.includes('pepsi') || 
                        id.includes('polar') || id.includes('redbull') || id.includes('solera') || 
                        id.includes('golden') || name.includes('agua') || name.includes('gatorade') || 
                        name.includes('pepsi') || name.includes('polar') || name.includes('redbull') || 
                        name.includes('solera') || name.includes('kolita');
                      return cat === 'minibar' && !esBebida;
                    }).map(item => {
  return (() => {
    const stockHab = Number(selectedRoom?.minibar_stock?.[item.id] ?? 0);
    const hayError = Boolean(errorStockLinea[item.id]);
    return (
      <div
        key={item.id}
        style={{
          display: 'flex',
          flexDirection: 'column',
          background: '#fff',
          padding: '10px',
          borderRadius: '8px',
          border: hayError ? '1px solid #ef4444' : '1px solid #cbd5e1',
          marginBottom: '8px',
          width: '100%',
          boxSizing: 'border-box'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ fontWeight: 'bold', fontSize: '13px' }}>{item.name}</span>
            <div style={{ fontSize: '11px', color: '#64748b' }}>
              ${Number(item.price_usd || 0).toFixed(2)} USD ·{' '}
              <span style={{ color: stockHab > 0 ? '#059669' : '#dc2626', fontWeight: 'bold' }}>
                Stock Hab. {selectedRoom?.number}: {stockHab}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button type="button" onClick={() => handleQtyChange(item.id, -1)} style={{ width: '32px', height: '32px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#f1f5f9', fontWeight: 'bold' }}>-</button>
            <span style={{ width: '24px', textAlign: 'center', fontWeight: 'bold' }}>{consumosSeleccionados[item.id] || 0}</span>
            <button type="button" onClick={() => handleQtyChange(item.id, 1)} style={{ width: '32px', height: '32px', borderRadius: '6px', border: 'none', background: '#1e3a8a', color: '#fff', fontWeight: 'bold' }}>+</button>
          </div>
        </div>

        {hayError && (
          <div
            role="alert"
            style={{
              marginTop: '8px',
              padding: '6px 10px',
              borderRadius: '6px',
              background: '#fef2f2',
              color: '#b91c1c',
              fontSize: '12px',
              fontWeight: 'bold'
            }}
          >
            ⚠️ {errorStockLinea[item.id]}
          </div>
        )}
      </div>
    );
   })()}
   )};

                   {/* 3. SECCIÓN: UTENSILIOS */}
                    <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#1e3a8a', backgroundColor: '#e0f2fe', padding: '6px 10px', borderRadius: '6px', margin: '14px 0 6px 0', textTransform: 'uppercase' }}>
                      Utensilios
                    </div>
                    {inventario.filter(item => (item.category || '').toLowerCase() === 'utensilios').map(item => (
                      <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '8px', width: '100%', boxSizing: 'border-box' }}>
                        <div>
                          <span style={{ fontWeight: 'bold', fontSize: '13px' }}>{item.name}</span>
                          <div style={{ fontSize: '11px', color: '#64748b' }}>${Number(item.price_usd || 0).toFixed(2)} USD</div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button type="button" onClick={() => handleQtyChange(item.id, -1)} style={{ width: '32px', height: '32px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#f1f5f9', fontWeight: 'bold' }}>-</button>
                          <span style={{ width: '24px', textAlign: 'center', fontWeight: 'bold' }}>{consumosSeleccionados[item.id] || 0}</span>
                          <button type="button" onClick={() => handleQtyChange(item.id, 1)} style={{ width: '32px', height: '32px', borderRadius: '6px', border: 'none', background: '#1e3a8a', color: '#fff', fontWeight: 'bold' }}>+</button>
                        </div>
                      </div>
                    ))}

                    {/* 4. SECCIÓN: LENCERÍA */}
                    <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#1e3a8a', backgroundColor: '#e0f2fe', padding: '6px 10px', borderRadius: '6px', margin: '14px 0 6px 0', textTransform: 'uppercase' }}>
                      Lencería
                    </div>
                    {inventario.filter(item => {
                      const cat = (item.category || '').toLowerCase();
                      return cat === 'lenceria' || cat === 'lencería';
                    }).map(item => (
                      <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '8px', width: '100%', boxSizing: 'border-box' }}>
                        <div>
                          <span style={{ fontWeight: 'bold', fontSize: '13px' }}>{item.name}</span>
                          <div style={{ fontSize: '11px', color: '#64748b' }}>${Number(item.price_usd || 0).toFixed(2)} USD</div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button type="button" onClick={() => handleQtyChange(item.id, -1)} style={{ width: '32px', height: '32px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#f1f5f9', fontWeight: 'bold' }}>-</button>
                          <span style={{ width: '24px', textAlign: 'center', fontWeight: 'bold' }}>{consumosSeleccionados[item.id] || 0}</span>
                          <button type="button" onClick={() => handleQtyChange(item.id, 1)} style={{ width: '32px', height: '32px', borderRadius: '6px', border: 'none', background: '#1e3a8a', color: '#fff', fontWeight: 'bold' }}>+</button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* CAMPO DE NOTIFICACIÓN DE FALTANTE / PIEZA EDITABLE */}
                  <div style={{ background: '#fff3cd', padding: '12px', borderRadius: '8px', border: '1px solid #ffeeba', marginTop: '14px' }}>
                    <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', color: '#856404', marginBottom: '4px' }}>
                      ⚠️ NOTIFICAR FALTANTE / PIEZA DAÑADA (OPCIONAL) 
                    </label>
                    <input 
                      type="text" 
                      placeholder="Ej: Control de TV faltante, Toalla dañada..."
                      value={itemPersonalizadoText}
                      onChange={(e) => setItemPersonalizadoText(e.target.value)}
                      style={{ background: '#fff', width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div style={{ background: '#fff', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '10px' }}>
                    <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>📸 ADJUNTAR EVIDENCIA (FOTO O VIDEO)</label>
                    <input type="file" accept="image/*,video/*" onChange={(e) => setArchivoEvidencia(e.target.files[0] || null)} />
                    {archivoEvidencia && <p style={{ fontSize: '11px', color: '#059669', fontWeight: 'bold', margin: '4px 0 0 0' }}>Archivo seleccionado: {archivoEvidencia.name}</p>}
                  </div>

                  <button className="primary" onClick={handleEjecutarCheckout} disabled={subiendoArchivo} style={{ marginTop: '10px' }}>
                    {subiendoArchivo ? '⏳ Subiendo evidencia y procesando...' : '🚀 PROCESAR CHECK-OUT'}
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* VISTA 3: SUPERVISORES */}
        {role === 'supervisores' && accesoSupervisores && (
            <div className="card-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0, fontSize: '18px' }}>📋 Panel de Supervisores</h3>
                <button
                  type="button"
                  onClick={() => {
                    setAccesoSupervisores(false);
                    setAccesoAdmin(false);
                    setRole('recepcion');
                  }}
                  style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
                >
                  🔒 Cerrar Sesión Privada
                </button>
              </div>
            <p style={{ fontSize: '12px', color: '#64748b' }}>Monitoreo de habitaciones, reportes de consumo y listados de reposición.</p>
            
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', background: '#f1f5f9', padding: '12px', borderRadius: '8px', alignItems: 'center' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Seleccionar Piso</label>
                <select value={pisosupervisores} onChange={(e) => setPisosupervisores(e.target.value)} style={{ width: '150px' }}>
                  <option value="todos">🌐 Todos los Pisos</option>
                  {[3, 4, 5, 6, 7, 8, 9, 10].map(p => <option key={p} value={p}>Piso {p}</option>)}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Período de Reporte</label>
                <select value={filtroTiempo} onChange={(e) => setFiltroTiempo(e.target.value)} style={{ width: '160px' }}>
                  <option value="dia">Diario (Hoy)</option>
                  <option value="semana">Semanal</option>
                  <option value="mes">Mensual</option>
                  <option value="todos_historico">🗓️ Histórico Completo</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '8px', marginLeft: 'auto', flexWrap: 'wrap' }}>
                <button onClick={() => setMostrarReporteFlotante(true)} className="primary" style={{ background: '#059669', padding: '10px 14px', fontSize: '12px' }}>
                  📊 Reporte General Consolidado
                </button>
                {/* 🟢 NUEVO BOTÓN DE EVIDENCIAS */}
                <button onClick={() => setMostrarModalEvidencias(true)} className="primary" style={{ background: '#0284c7', padding: '10px 14px', fontSize: '12px' }}>
                🖼️ Galería de Evidencias (Fotos / Videos)
                </button>
                <button onClick={() => setMostrarReporteHabitaciones(true)} className="primary" style={{ background: '#1e3a8a', padding: '10px 14px', fontSize: '12px' }}>
                  🏨 Reposición por Habitación
                </button>
                <button onClick={() => setMostrarControlMinibar(true)} className="primary" style={{ background: '#d97706', padding: '10px 14px', fontSize: '12px' }}>
                  🍾 Control Minibar por Habitación
                </button>
                <button onClick={() => setMostrarReporteAlmacenFaltantes(true)} className="primary" style={{ background: '#7c3aed', padding: '10px 14px', fontSize: '12px' }}>
                  📦 Reporte de Mercancía Faltante (Almacén)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMostrarControlAlmacen(false);
                    setMostrarModalReposicion(true);
                  }}
                  className="primary"
                  style={{ background: '#0f766e', padding: '10px 14px', fontSize: '12px' }}
                >
                  📦 Reposición y Control de Almacén
                </button>
              </div>
            </div>

            <div style={{ overflowX: 'auto', marginTop: '12px' }}>
              <table>
                <thead>
                  <tr>
                    <th>Habitación</th>
                    <th>Piso</th>
                    <th>Tipo</th>
                    <th>Estado</th>
                    <th>Saldo USD</th>
                  </tr>
                </thead>
                <tbody>
                  {habitaciones
                    .filter(h => pisosupervisores === 'todos' || h.floor === parseInt(pisosupervisores))
                    .map(h => (
                      <tr key={h.id}>
                        <td><strong>{h.number}</strong></td>
                        <td>Piso {h.floor}</td>
                        <td>{h.type}</td>
                        <td>
                          <span className={getStatusClass(h.status)} style={{ padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>{h.status}</span>
                          {h.servicio_solicitado && <span style={{ marginLeft: '6px', color: '#dc2626', fontWeight: 'bold' }}>(S)</span>}
                        </td>
                        <td>${h.amount || 0}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* REPORTE FLOTANTE: GENERAL CONSOLIDADO */}
        {mostrarReporteFlotante && (
  <div className="modal-overlay">
    <div className="modal-card" style={{ maxWidth: '760px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #1e3a8a', paddingBottom: '10px', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
        <h3 style={{ margin: 0, fontSize: '18px', color: '#1e3a8a' }}>📊 Reporte General Consolidado de Consumo</h3>
        <span style={{ fontSize: '12px', fontWeight: 'bold', background: '#fef08a', padding: '4px 8px', borderRadius: '4px' }}>
          {pisosupervisores === 'todos' ? '🌐 Todos los Pisos' : `Piso ${pisosupervisores}`} —{' '}
          {filtroTiempo === 'mes' ? `MES (${mesConsolidado})` : filtroTiempo === 'semana' ? `SEMANA (${fechaSemanaConsolidado})` : filtroTiempo.toUpperCase()}
        </span>
      </div>

      {/* BARRA DE PERÍODO Y CALENDARIO */}
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end', background: '#f8fafc', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '16px' }}>
        <div style={{ minWidth: '170px' }}>
          <label style={{ fontSize: '11px', fontWeight: 'bold', display: 'block', marginBottom: '4px', color: '#334155' }}>Tipo de Período:</label>
          <select
            value={filtroTiempo}
            onChange={(e) => setFiltroTiempo(e.target.value)}
            style={{ padding: '6px 8px', fontSize: '12px', fontWeight: 'bold', background: '#fff' }}
          >
            <option value="dia">📅 Diario (Hoy)</option>
            <option value="semana">📆 Semana (Elegir en calendario)</option>
            <option value="mes">🗓️ Mes (Elegir mes/año)</option>
            <option value="todos_historico">📚 Histórico Completo</option>
          </select>
        </div>

        {filtroTiempo === 'semana' && (
          <div style={{ minWidth: '185px' }}>
            <label style={{ fontSize: '11px', fontWeight: 'bold', display: 'block', marginBottom: '4px', color: '#1e3a8a' }}>
              Fecha de la Semana:
            </label>
            <input
              type="date"
              value={fechaSemanaConsolidado}
              onChange={(e) => setFechaSemanaConsolidado(e.target.value)}
              style={{ padding: '6px 8px', fontSize: '12px', fontWeight: 'bold', background: '#fff' }}
            />
          </div>
        )}

        {filtroTiempo === 'mes' && (
          <div style={{ minWidth: '185px' }}>
            <label style={{ fontSize: '11px', fontWeight: 'bold', display: 'block', marginBottom: '4px', color: '#1e3a8a' }}>
              Seleccionar Mes y Año:
            </label>
            <input
              type="month"
              value={mesConsolidado}
              onChange={(e) => setMesConsolidado(e.target.value)}
              style={{ padding: '6px 8px', fontSize: '12px', fontWeight: 'bold', background: '#fff' }}
            />
          </div>
        )}
      </div>

      <h4 style={{ fontSize: '14px', margin: '0 0 8px 0', textTransform: 'uppercase', color: '#0f172a' }}>📦 Listado General de Reposición:</h4>
      {calcularListadoReposicionConsolidado().length === 0 ? (
        <p style={{ fontSize: '13px', color: '#64748b', fontStyle: 'italic', marginBottom: '20px' }}>
          No hay consumos registrados para la selección en el período indicado.
        </p>
      ) : (
        <table style={{ marginBottom: '20px' }}>
          <thead>
            <tr>
              <th>Producto</th>
              <th>Categoría</th>
              <th style={{ textAlign: 'center' }}>Total a Reponer</th>
            </tr>
          </thead>
          <tbody>
            {calcularListadoReposicionConsolidado().map(item => (
              <tr key={item.id}>
                <td><strong>{item.nombre}</strong></td>
                <td style={{ textTransform: 'capitalize' }}>{item.categoria}</td>
                <td style={{ textAlign: 'center', fontWeight: 'bold', color: '#059669', fontSize: '14px' }}>
                  {item.totalFaltante} unidades
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h4 style={{ fontSize: '14px', margin: '0 0 8px 0', textTransform: 'uppercase', color: '#0f172a' }}>📋 Historial de Check-Outs del Período:</h4>
      <div style={{ maxHeight: '220px', overflowY: 'auto', marginBottom: '20px' }}>
        <table>
          <thead>
            <tr>
              <th>Hab.</th>
              <th>Encargado/a</th>
              <th>Turno</th>
              <th>Fecha</th>
              <th>Consumo / Desglose</th>
              <th>Total USD</th>
            </tr>
          </thead>
          <tbody>
            {obtenerReportesConsolidadoPorFecha().map((rep, idx) => {
              const detalleItems = Object.entries(rep.desglose || {})
                .filter(([_, qty]) => qty > 0)
                .map(([idItem, qty]) => {
                  const prod = inventario.find(i => i.id === idItem);
                  return `${qty}x ${prod?.name || idItem}`;
                })
                .join(', ');

              return (
                <tr key={rep.id || idx}>
                  <td><strong>Hab. {rep.habitacion}</strong></td>
                  <td>{rep.asistente}</td>
                  <td><small style={{ fontWeight: 'bold', color: '#1d4ed8' }}>{rep.turno || 'N/A'}</small></td>
                  <td>{rep.fecha ? new Date(rep.fecha).toLocaleString() : 'N/A'}</td>
                  <td style={{ fontSize: '11px' }}>{detalleItems || 'Sin consumo'}</td>
                  <td><strong>${Number(rep.total_usd || 0).toFixed(2)}</strong></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', gap: '8px' }}>
        <button onClick={() => window.print()} className="primary" style={{ flex: 1, background: '#1e3a8a' }}>
          🖨️ Imprimir / Guardar PDF
        </button>
        <button onClick={() => setMostrarReporteFlotante(false)} style={{ background: '#cbd5e1', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
          Cerrar
        </button>
      </div>
    </div>
  </div>
)}

        {/* NUEVO REPORTE FLOTANTE: MERCANCÍA FALTANTE PARA ALMACÉN */}
        {mostrarReporteAlmacenFaltantes && (
          <div className="modal-overlay">
            <div className="modal-card" style={{ maxWidth: '650px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #7c3aed', paddingBottom: '10px', marginBottom: '16px' }}>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#7c3aed' }}>📦 Solicitud de Compra / Surtido a Almacén</h3>
                <span style={{ fontSize: '12px', fontWeight: 'bold', background: '#ede9fe', color: '#6d28d9', padding: '4px 8px', borderRadius: '4px' }}>
                  {pisosupervisores === 'todos' ? '🌐 Todo el Hotel' : `Piso ${pisosupervisores}`} — Faltantes Pendientes
                </span>
              </div>

              <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>
                Listado consolidado de artículos que no pudieron ser repuestos en las habitaciones por falta de stock y que deben ser solicitados al almacén principal:
              </p>

              {calcularFaltantesSinStockAlmacen().length === 0 ? (
                <p style={{ fontSize: '13px', color: '#059669', fontStyle: 'italic', textAlign: 'center', padding: '30px', background: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0', marginBottom: '20px' }}>
                  ✅ ¡Excelente! No hay mercancía faltante pendiente de surtir en este momento.
                </p>
              ) : (
                <div style={{ maxHeight: '350px', overflowY: 'auto', marginBottom: '20px' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Artículo / Producto</th>
                        <th>Categoría</th>
                        <th style={{ textAlign: 'center' }}>Cantidad Requerida (Almacén)</th>
                        <th style={{ textAlign: 'center' }}>Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {calcularFaltantesSinStockAlmacen().map(item => (
                        <tr key={item.id}>
                          <td><strong>{item.nombre}</strong></td>
                          <td style={{ textTransform: 'capitalize' }}>{item.categoria}</td>
                          <td style={{ textAlign: 'center', fontWeight: 'bold', color: '#dc2626', fontSize: '14px' }}>
                            {item.totalFaltante} unidades
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <button
                              type="button"
                              onClick={() => handleMarcarCompradoAlmacen(item.id)}
                              style={{ background: '#059669', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}
                            >
                              ✅ Ya comprado
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => window.print()} className="primary" style={{ flex: 1, background: '#7c3aed' }}>
                  🖨️ Imprimir / Guardar Reporte de Almacén
                </button>
                <button onClick={() => setMostrarReporteAlmacenFaltantes(false)} style={{ background: '#cbd5e1', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* REPORTE FLOTANTE: REPOSICIÓN DETALLADA POR HABITACIÓN */}
        {mostrarReporteHabitaciones && (
          <div className="modal-overlay">
            <div className="modal-card" style={{ maxWidth: '750px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #1e3a8a', paddingBottom: '10px', marginBottom: '16px' }}>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#1e3a8a' }}>🏨 Reposición Detallada por Habitación</h3>
                <span style={{ fontSize: '12px', fontWeight: 'bold', background: '#bbf7d0', color: '#065f46', padding: '4px 8px', borderRadius: '4px' }}>
                  {pisosupervisores === 'todos' ? '🌐 Todos los Pisos' : `Piso ${pisosupervisores}`} — {filtroTiempo.toUpperCase()}
                </span>
              </div>

              <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>Desglose de artículos faltantes por reponer. Indique la cantidad que físicamente va a ingresar:</p>

              <div style={{ maxHeight: '350px', overflowY: 'auto', marginBottom: '20px' }}>
                {obtenerReportesFiltradosSupervisores().length === 0 ? (
                  <p style={{ fontSize: '13px', color: '#64748b', fontStyle: 'italic', textAlign: 'center', padding: '20px' }}>No hay registros de consumos por habitación para el filtro seleccionado.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {obtenerReportesFiltradosSupervisores().map((rep, idx) => (
                      <div key={idx} style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                          <div>
                            <strong style={{ fontSize: '14px', color: '#1e3a8a' }}>Habitación {rep.habitacion}</strong>
                            <span style={{ fontSize: '11px', color: '#64748b', marginLeft: '8px' }}>({new Date(rep.fecha).toLocaleDateString()})</span>
                          </div>
                          
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                            <span style={{ fontSize: '11px', fontWeight: 'bold', background: '#e2e8f0', padding: '2px 6px', borderRadius: '4px' }}>
                              Encargado/a: {rep.asistente} ({rep.turno || 'N/A'})
                            </span>
                            <button 
                              onClick={() => abrirModalReposicion(rep)} 
                              style={{ background: '#059669', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}>
                              🛒 Reponer / Registrar Faltantes
                            </button>
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                          {Object.entries(rep.desglose || {}).map(([idItem, qty]) => {
                            if (qty <= 0) return null;
                            const prod = inventario.find(i => i.id === idItem);
                            return (
                              <div key={idItem} style={{ background: '#fff', border: '1px solid #e2e8f0', padding: '4px 10px', borderRadius: '6px', fontSize: '12px' }}>
                                <span>{prod?.name || idItem}: </span>
                                <strong style={{ color: '#dc2626' }}>{qty} unds por reponer</strong>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => window.print()} className="primary" style={{ flex: 1, background: '#1e3a8a' }}>
                  🖨️ Imprimir / Guardar PDF
                </button>
                <button onClick={() => setMostrarReporteHabitaciones(false)} style={{ background: '#cbd5e1', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL GESTIÓN DE FALTANTES / REPOSICIÓN PARCIAL */}
        {modalReposicionItem && (
          <div className="modal-overlay">
            <div className="modal-card" style={{ maxWidth: '560px' }}>
              <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', color: '#1e3a8a' }}>
                🛒 Reposición de Minibar — Hab. {modalReposicionItem.habitacion}
              </h3>
              <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>
                Marque los productos que <strong>sí se repusieron</strong>. Si un producto <strong>no hay en almacén</strong>, márquelo como sin stock para pasarlo a la lista de compra.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
                {Object.entries(modalReposicionItem.desglose || {}).map(([idItem, qtyRequerida]) => {
                  if (qtyRequerida <= 0) return null;
                  const prod = inventario.find(i => i.id === idItem);
                  const qtyIngresada = cantidadesRepuestas[idItem] !== undefined ? cantidadesRepuestas[idItem] : qtyRequerida;
                  const sinStock = qtyIngresada === 0;
                  const faltante = qtyRequerida - qtyIngresada;

                  return (
                    <div
                      key={idItem}
                      style={{
                        background: sinStock ? '#fef2f2' : '#f0fdf4',
                        border: sinStock ? '1px solid #fca5a5' : '1px solid #86efac',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        flexWrap: 'wrap'
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '13px', color: '#0f172a' }}>{prod?.name || idItem}</strong>
                        <div style={{ fontSize: '11px', color: '#475569' }}>
                          Requerido: <strong>{qtyRequerida} unds</strong>
                        </div>
                        {faltante > 0 && (
                          <div style={{ fontSize: '11px', color: '#dc2626', fontWeight: 'bold', marginTop: '2px' }}>
                            ⚠️ A lista "No hay en almacén": {faltante} unds
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => setCantidadesRepuestas(prev => ({ ...prev, [idItem]: qtyRequerida }))}
                          style={{
                            background: !sinStock && faltante === 0 ? '#059669' : '#e2e8f0',
                            color: !sinStock && faltante === 0 ? '#fff' : '#334155',
                            border: 'none',
                            padding: '6px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 'bold',
                            cursor: 'pointer'
                          }}
                        >
                          ✅ Repuesto
                        </button>

                        <button
                          type="button"
                          onClick={() => setCantidadesRepuestas(prev => ({ ...prev, [idItem]: 0 }))}
                          style={{
                            background: sinStock ? '#dc2626' : '#e2e8f0',
                            color: sinStock ? '#fff' : '#334155',
                            border: 'none',
                            padding: '6px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 'bold',
                            cursor: 'pointer'
                          }}
                        >
                          ❌ No hay en almacén
                        </button>

                        <input
                          type="number"
                          min="0"
                          max={qtyRequerida}
                          value={qtyIngresada}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10) || 0;
                            setCantidadesRepuestas(prev => ({
                              ...prev,
                              [idItem]: Math.min(qtyRequerida, Math.max(0, val))
                            }));
                          }}
                          title="Cantidad repuesta"
                          style={{ width: '52px', textAlign: 'center', fontWeight: 'bold', padding: '5px' }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={handleConfirmarReposicionParcial} className="primary" style={{ flex: 1, background: '#059669' }}>
                  💾 Confirmar Reposición y Registrar Faltantes
                </button>
                <button onClick={() => setModalReposicionItem(null)} style={{ background: '#cbd5e1', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* REPORTE FLOTANTE: CONTROL DE MINIBAR ESTILO PLANILLA FÍSICA */}
        {mostrarControlMinibar && (
          <div className="modal-overlay">
            <div className="modal-card" style={{ maxWidth: '1250px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #1e3a8a', paddingBottom: '10px', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#1e3a8a', textAlign: 'center', flex: 1 }}>CONTROL DE MINIBAR — PISO {pisoModalMinibar}</h3>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#1e293b' }}>Piso:</label>
                  <select 
                    value={pisoModalMinibar} 
                    onChange={(e) => setPisoModalMinibar(e.target.value)} 
                    style={{ width: '130px', padding: '6px', fontSize: '12px', fontWeight: 'bold', background: '#f8fafc' }}>
                    {[3, 4, 5, 6, 7, 8, 9, 10].map(p => <option key={p} value={String(p)}>Piso {p}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ maxHeight: '480px', overflowY: 'auto', marginBottom: '20px' }}>
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: '180px', background: '#e2e8f0', textAlign: 'center' }}>ARTICULOS</th>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                        <th key={n} style={{ textAlign: 'center', width: '70px', background: '#e2e8f0' }}>{pisoModalMinibar}0{n}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {/* FILA STATUS */}
                    <tr style={{ background: '#f8fafc' }}>
                      <td style={{ fontWeight: 'bold', textAlign: 'center', background: '#cbd5e1' }}>STATUS</td>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => {
                        const hab = habitaciones.find(h => String(h.number) === `${pisoModalMinibar}0${n}`);
                        return (
                          <td key={n} style={{ textAlign: 'center', fontSize: '10px', fontWeight: 'bold' }}>
                            {hab ? (hab.status.includes('Ocupada') ? 'OCUP.' : hab.status.includes('Sucia') ? 'SUC.' : hab.status.includes('Disponible') ? 'DISP.' : hab.status.substring(0,6)) : ''}
                          </td>
                        );
                      })}
                    </tr>

                    {/* ENCABEZADO SECCIÓN BEBIDAS */}
                    <tr style={{ background: '#dbeafe' }}>
                      <td colSpan="10" style={{ fontWeight: 'bold', textAlign: 'center', fontSize: '12px', color: '#1e3a8a' }}>
                        🥤 BEBIDAS
                      </td>
                    </tr>

                    {/* FILAS DE BEBIDAS */}
                    {bebidasMinibarLista.map(prod => (
                      <tr key={prod.id}>
                        <td style={{ fontWeight: 'bold', fontSize: '11px' }}>{prod.name}</td>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => {
                          const hab = habitaciones.find(h => String(h.number) === `${pisoModalMinibar}0${n}`);
                          const stockHab = hab?.minibar_stock || {};
                          const qty = stockHab[prod.id] !== undefined ? stockHab[prod.id] : 0;
                          return (
                            <td key={n} style={{ textAlign: 'center', padding: '2px' }}>
                              <input
                                type="number"
                                min="0"
                                value={qty}
                                onChange={(e) => {
                                  if (!hab) return;
                                  const nuevoVal = parseInt(e.target.value) || 0;
                                  const minibarActualizado = { ...stockHab, [prod.id]: nuevoVal };
                                  handleActualizarStockMinibarHabitacion(hab, minibarActualizado);
                                }}
                                style={{ width: '45px', textAlign: 'center', padding: '2px', fontSize: '11px', fontWeight: 'bold', border: 'none', background: 'transparent' }}
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}

                    {/* SUBTOTAL BEBIDAS */}
                    <tr style={{ background: '#eff6ff', fontWeight: 'bold', borderBottom: '3px solid #1e3a8a' }}>
                      <td style={{ textAlign: 'center', color: '#1e3a8a', fontSize: '11px' }}>TOTAL BEBIDAS</td>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => {
                        const hab = habitaciones.find(h => String(h.number) === `${pisoModalMinibar}0${n}`);
                        const stockHab = hab?.minibar_stock || {};
                        const totalBebidas = bebidasMinibarLista.reduce((acc, prod) => acc + (parseInt(stockHab[prod.id]) || 0), 0);
                        return (
                          <td key={n} style={{ textAlign: 'center', color: '#1e3a8a', fontSize: '12px' }}>
                            {totalBebidas}
                          </td>
                        );
                      })}
                    </tr>

                    {/* ENCABEZADO SECCIÓN SNACKS Y DULCES */}
                    <tr style={{ background: '#fef3c7' }}>
                      <td colSpan="10" style={{ fontWeight: 'bold', textAlign: 'center', fontSize: '12px', color: '#92400e' }}>
                        🍫 SNACKS Y DULCES
                      </td>
                    </tr>

                    {/* FILAS DE SNACKS Y DULCES */}
                    {snacksMinibarLista.map(prod => (
                      <tr key={prod.id}>
                        <td style={{ fontWeight: 'bold', fontSize: '11px' }}>{prod.name}</td>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => {
                          const hab = habitaciones.find(h => String(h.number) === `${pisoModalMinibar}0${n}`);
                          const stockHab = hab?.minibar_stock || {};
                          const qty = stockHab[prod.id] !== undefined ? stockHab[prod.id] : 0;
                          return (
                            <td key={n} style={{ textAlign: 'center', padding: '2px' }}>
                              <input
                                type="number"
                                min="0"
                                value={qty}
                                onChange={(e) => {
                                  if (!hab) return;
                                  const nuevoVal = parseInt(e.target.value) || 0;
                                  const minibarActualizado = { ...stockHab, [prod.id]: nuevoVal };
                                  handleActualizarStockMinibarHabitacion(hab, minibarActualizado);
                                }}
                                style={{ width: '45px', textAlign: 'center', padding: '2px', fontSize: '11px', fontWeight: 'bold', border: 'none', background: 'transparent' }}
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}

                    {/* SUBTOTAL SNACKS */}
                    <tr style={{ background: '#fffbeb', fontWeight: 'bold', borderBottom: '3px solid #92400e' }}>
                      <td style={{ textAlign: 'center', color: '#92400e', fontSize: '11px' }}>TOTAL SNACKS</td>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => {
                        const hab = habitaciones.find(h => String(h.number) === `${pisoModalMinibar}0${n}`);
                        const stockHab = hab?.minibar_stock || {};
                        const totalSnacks = snacksMinibarLista.reduce((acc, prod) => acc + (parseInt(stockHab[prod.id]) || 0), 0);
                        return (
                          <td key={n} style={{ textAlign: 'center', color: '#92400e', fontSize: '12px' }}>
                            {totalSnacks}
                          </td>
                        );
                      })}
                    </tr>

                    {/* FILA TOTAL GENERAL DE ARTÍCULOS */}
                    <tr style={{ background: '#e2e8f0', fontWeight: 'bold' }}>
                      <td style={{ textAlign: 'center', fontSize: '12px' }}>TOTAL GENERAL ARTÍCULOS</td>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => {
                        const hab = habitaciones.find(h => String(h.number) === `${pisoModalMinibar}0${n}`);
                        const stockHab = hab?.minibar_stock || {};
                        const totalHab = [...bebidasMinibarLista, ...snacksMinibarLista].reduce(
                          (acc, prod) => acc + (parseInt(stockHab[prod.id]) || 0),
                          0
                        );
                        return (
                          <td key={n} style={{ textAlign: 'center', color: '#0f172a', fontSize: '13px' }}>
                            {totalHab}
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => window.print()} className="primary" style={{ flex: 1, background: '#1e3a8a' }}>
                  🖨️ Imprimir / Guardar Formato Físico (Piso {pisoModalMinibar})
                </button>
                <button onClick={() => setMostrarControlMinibar(false)} style={{ background: '#cbd5e1', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* VISTA 4: AMA DE LLAVES */}
        {role === 'amadelhaves' && (
          <div className="card-box">
            <h3 style={{ margin: 0, fontSize: '18px' }}>🔑 Gestión de Ama de Llaves por Piso</h3>
            <p style={{ fontSize: '12px', color: '#64748b' }}>Seleccione el piso y filtre por estado para priorizar la limpieza y el servicio.</p>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f1f5f9', padding: '12px', borderRadius: '8px', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Piso:</label>
                <select value={pisoAmaLlaves} onChange={(e) => setPisoAmaLlaves(e.target.value)} style={{ width: '180px' }}>
                  <option value="todos">🌐 Todos los Pisos</option>
                  {[3, 4, 5, 6, 7, 8, 9, 10].map(p => <option key={p} value={p}>Piso {p}</option>)}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b' }}>Filtrar:</span>
                
                <button 
                  onClick={() => setFiltroAmaLlaves('todas')}
                  style={{ background: filtroAmaLlaves === 'todas' ? '#1e3a8a' : '#e2e8f0', color: filtroAmaLlaves === 'todas' ? '#fff' : '#1e293b', border: 'none', padding: '6px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>
                  Todas
                </button>

                <button 
                  onClick={() => setFiltroAmaLlaves('servicio')}
                  style={{ background: '#b31b1b', color: '#ffffff', border: filtroAmaLlaves === 'servicio' ? '2px solid #1e293b' : 'none', padding: '6px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>
                  🔔 Con Solicitud (S)
                </button>

                <button 
                  onClick={() => setFiltroAmaLlaves('sucia')}
                  style={{ background: '#f8e78f', color: '#713f12', border: filtroAmaLlaves === 'sucia' ? '2px solid #1e293b' : '1px solid #ca8a04', padding: '6px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>
                   Sucias
                </button>

                <button 
                  onClick={() => setFiltroAmaLlaves('garantizada')}
                  style={{ background: '#f3874e', color: '#ffffff', border: filtroAmaLlaves === 'garantizada' ? '2px solid #1e293b' : 'none', padding: '6px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>
                   Garantizadas
                </button>

                <button 
                  onClick={() => setFiltroAmaLlaves('no_garantizada')}
                  style={{ background: '#f590c4', color: '#831843', border: filtroAmaLlaves === 'no_garantizada' ? '2px solid #1e293b' : 'none', padding: '6px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>
                   No Garantizadas
                </button>
              </div>
            </div>

            <div style={{ overflowX: 'auto', marginTop: '12px' }}>
              <table>
                <thead>
                  <tr>
                    <th>Habitación</th>
                    <th>Piso</th>
                    <th>Tipo</th>
                    <th>Estatus Actual</th>
                    <th style={{ textAlign: 'center' }}>Acciones de Limpieza / Prioridad</th>
                  </tr>
                </thead>
                <tbody>
                  {obtenerHabitacionesAmaLlaves().length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', color: '#64748b', padding: '20px' }}>
                        No hay habitaciones que coincidan con este filtro {pisoAmaLlaves === 'todos' ? 'en todo el hotel' : `en el Piso ${pisoAmaLlaves}`}.
                      </td>
                    </tr>
                  ) : (
                    obtenerHabitacionesAmaLlaves().map(h => (
                      <tr key={h.id}>
                        <td><strong>Hab. {h.number}</strong></td>
                        <td>Piso {h.floor}</td>
                        <td>{h.type}</td>
                        <td>
                          <span className={getStatusClass(h.status)} style={{ padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>{h.status}</span>
                          {h.servicio_solicitado && (
                            <span style={{ marginLeft: '8px', background: '#fef08a', color: '#dc2626', fontWeight: '900', padding: '2px 6px', borderRadius: '4px', border: '1px solid #dc2626', fontSize: '11px' }}>
                              S - Servicio Solicitado
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center', display: 'flex', gap: '8px', justifyContent: 'center' }}>
                          {h.servicio_solicitado && (
                            <button onClick={() => handleToggleServicioHabitacion(h)} style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '6px 10px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}>
                              ✅ Atender Servicio (Quitar S)
                            </button>
                          )}
                          {((h.status || '').toLowerCase().includes('sucia')) && (
                            <button
                              onClick={() => {
                                const estadoDestino =
                                  h.marca_sucia === 'G'
                                    ? 'Garantizada'
                                    : h.marca_sucia === 'NG'
                                    ? 'Reservada'
                                    : 'Disponible';
                                handleCambiarEstadoHabitacion(h, estadoDestino, { marca_sucia: null });
                              }}
                              style={{
                                background: '#059669',
                                color: '#fff',
                                border: 'none',
                                padding: '6px 10px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontWeight: 'bold',
                                fontSize: '11px'
                              }}>
                              Marcar Limpia {h.marca_sucia === 'G' ? '(Garantizada)' : h.marca_sucia === 'NG' ? '(No Garantizada)' : '(Disponible)'}
                            </button>
                          )}
                          {((h.status || '').toLowerCase().includes('reservada')) && (
                            <span style={{ fontSize: '11px', color: '#b45309', fontWeight: 'bold', alignSelf: 'center' }}>
                              ⚠️ Habitación Reservada (Prioridad de Servicio)
                            </span>
                          )}
                          {((h.status || '').toLowerCase().includes('ocupada')) && !h.servicio_solicitado && (
                            <span style={{ fontSize: '11px', color: '#0369a1', fontWeight: 'bold', alignSelf: 'center' }}>
                              🔵 Habitación Ocupada (En Estancia)
                            </span>
                          )}
                          {((h.status || '').toLowerCase().includes('bloqueada')) && (
                            <span style={{ fontSize: '11px', color: '#dc2626', fontWeight: 'bold', alignSelf: 'center' }}>
                              🔴 Habitación en Mantenimiento / Bloqueada
                            </span>
                          )}
                          {(h.status === 'Disponible') && (
                            <span style={{ fontSize: '11px', color: '#059669', fontWeight: 'bold', alignSelf: 'center' }}>
                              ✅ Lista para Ocupar
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* VISTA 5: ADMINISTRACIÓN */}
          {role === 'admin' && accesoAdmin && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div className="card-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: '18px' }}>📦 Gestión de Inventario y Precios</h3>
                  <button
                    type="button"
                    onClick={() => {
                      setAccesoSupervisores(false);
                      setAccesoAdmin(false);
                      setRole('recepcion');
                    }}
                    style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
                  >
                    🔒 Cerrar Sesión Privada
                  </button>
                </div>
              <form onSubmit={handleGuardarInventario} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <input placeholder="ID (ej: abrelatas)" value={nuevoItem.id} onChange={e => setNuevoItem({...nuevoItem, id: e.target.value})} style={{ width: '120px' }} />
                <input placeholder="Nombre del Producto" value={nuevoItem.name} onChange={e => setNuevoItem({...nuevoItem, name: e.target.value})} style={{ flex: 1, minWidth: '180px' }} />
                
                <select value={nuevoItem.category} onChange={e => setNuevoItem({...nuevoItem, category: e.target.value})} style={{ width: '130px' }}>
                  <option value="minibar">Minibar</option>
                  <option value="bebida">Bebida</option>
                  <option value="lenceria">Lencería</option>
                  <option value="amenidad">Amenidad</option>
                </select>

                <input type="number" step="0.01" placeholder="Precio ($)" value={nuevoItem.price_usd || ''} onChange={e => setNuevoItem({...nuevoItem, price_usd: e.target.value})} style={{ width: '100px' }} />
                <input type="number" placeholder="Stock" value={nuevoItem.stock || ''} onChange={e => setNuevoItem({...nuevoItem, stock: e.target.value})} style={{ width: '80px' }} />
                <button type="submit" className="primary" style={{ width: 'auto' }}>+ Guardar</button>
              </form>

              <div style={{ overflowX: 'auto', marginTop: '12px' }}>
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Producto</th>
                      <th>Categoría</th>
                      <th>Precio (USD)</th>
                      <th>Stock</th>
                      <th style={{ width: '140px', textAlign: 'center' }}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordenarInventarioJerarquico(inventario).map(item => (
                      <tr key={item.id}>
                        <td><code>{item.id}</code></td>
                        <td><strong>{item.name}</strong></td>
                        <td style={{ textTransform: 'capitalize' }}>{item.category}</td>
                        <td>
                          {editandoItem?.id === item.id ? (
                            <input 
                              type="number" 
                              step="0.01" 
                              value={editandoItem.price_usd} 
                              onChange={e => setEditandoItem({...editandoItem, price_usd: e.target.value})} 
                              style={{ width: '80px', padding: '4px' }} 
                            />
                          ) : (
                            `$${Number(item.price_usd || 0).toFixed(2)}`
                          )}
                        </td>
                        <td>{item.stock} unidades</td>
                        <td style={{ textAlign: 'center', display: 'flex', gap: '4px', justifyContent: 'center' }}>
                          {editandoItem?.id === item.id ? (
                            <button onClick={() => handleActualizarPrecioInventario(editandoItem)} style={{ background: '#059669', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px' }}>
                              Guardar
                            </button>
                          ) : (
                            <button onClick={() => setEditandoItem(item)} style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px' }}>
                              Modificar
                            </button>
                          )}
                          <button onClick={() => handleEliminarInventario(item.id)} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px' }}>
                            Eliminar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card-box">
              <h3 style={{ margin: 0, fontSize: '18px' }}>👥 Gestión de Personal</h3>
              <form onSubmit={handleAgregarPersonal} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <input 
                  placeholder="Nombre y Apellido" 
                  value={nuevoPersonal.nombre} 
                  onChange={e => setNuevoPersonal({...nuevoPersonal, nombre: e.target.value})} 
                  style={{ flex: '1', minWidth: '180px' }} 
                />
                <select 
                  value={nuevoPersonal.rol} 
                  onChange={e => setNuevoPersonal({...nuevoPersonal, rol: e.target.value})} 
                  style={{ width: '180px' }}>
                  <option value="Asistente">Asistente (Piso)</option>
                  <option value="supervisores">Supervisores</option>
                  <option value="Equipo Nocturno">Equipo Nocturno</option>
                </select>
                <input 
                  placeholder="Turno / Pisos Asignados" 
                  value={nuevoPersonal.turno} 
                  onChange={e => setNuevoPersonal({...nuevoPersonal, turno: e.target.value})} 
                  style={{ flex: '1', minWidth: '200px' }} 
                />
                <button type="submit" className="primary" style={{ width: 'auto' }}>+ Agregar Personal</button>
              </form>

              <div style={{ marginTop: '16px' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Rol</th>
                      <th>Turno / Asignación</th>
                      <th style={{ width: '80px', textAlign: 'center' }}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {personal.length === 0 ? (
                      <tr>
                        <td colSpan="4" style={{ textAlign: 'center', color: '#64748b', padding: '16px' }}>
                          No hay personal registrado. Agregue uno nuevo arriba.
                        </td>
                      </tr>
                    ) : (
                      personal.map(p => (
                        <tr key={p.id}>
                          <td><strong>{p.nombre}</strong></td>
                          <td>{p.rol}</td>
                          <td>{p.turno}</td>
                          <td style={{ textAlign: 'center' }}>
                            <button onClick={() => handleEliminarPersonal(p.id)} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px' }}>
                              Eliminar
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>   
        )}
        {/* MODAL GALERÍA DE EVIDENCIAS (FOTOS Y VIDEOS) */}
{mostrarModalEvidencias && (
  <div className="modal-overlay">
    <div className="modal-card" style={{ maxWidth: '950px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #0284c7', paddingBottom: '10px', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
        <h3 style={{ margin: 0, fontSize: '18px', color: '#0284c7' }}>🖼️ Registro de Evidencias Fotográficas y Videos</h3>
        <span style={{ fontSize: '12px', fontWeight: 'bold', background: '#e0f2fe', color: '#0369a1', padding: '4px 8px', borderRadius: '4px' }}>
          {pisosupervisores === 'todos' ? '🌐 Todos los Pisos' : `Piso ${pisosupervisores}`} — {filtroTiempo.toUpperCase()}
        </span>
      </div>


      {/* FILTROS: FECHA DE REGISTRO, MES ESPECÍFICO, PISO, HABITACIÓN Y ASISTENTE */}
  <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap', background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
    <div style={{ flex: 1, minWidth: '160px' }}>
      <label style={{ fontSize: '11px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Fecha de Registro:</label>
      <select
        value={filtroFechaEvidencia}
        onChange={(e) => setFiltroFechaEvidencia(e.target.value)}
        style={{ padding: '6px', fontSize: '12px', fontWeight: 'bold', background: '#fff' }}
      >
        <option value="todos">🗓️ Todos los Registros</option>
        <option value="dia">📅 Día (Hoy)</option>
        <option value="semana">📆 Semana (Últimos 7 días)</option>
        <option value="mes">🗓️ Mes (Seleccionar mes)</option>
      </select>
    </div>

    {filtroFechaEvidencia === 'mes' && (
      <div style={{ minWidth: '165px' }}>
        <label style={{ fontSize: '11px', fontWeight: 'bold', display: 'block', marginBottom: '4px', color: '#0284c7' }}>Mes y Año:</label>
        <input
          type="month"
          value={mesEvidencia}
          onChange={(e) => setMesEvidencia(e.target.value)}
          style={{ padding: '6px', fontSize: '12px', fontWeight: 'bold', background: '#fff' }}
        />
      </div>
    )}

    <div style={{ minWidth: '145px' }}>
      <label style={{ fontSize: '11px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Piso:</label>
      <select
        value={filtroPisoEvidencia}
        onChange={(e) => setFiltroPisoEvidencia(e.target.value)}
        style={{ padding: '6px', fontSize: '12px', fontWeight: 'bold', background: '#fff' }}
      >
        <option value="todos">🌐 Todos los Pisos</option>
        {[3, 4, 5, 6, 7, 8, 9, 10].map(p => (
          <option key={p} value={String(p)}>Piso {p}</option>
        ))}
      </select>
    </div>

    <div style={{ flex: 1, minWidth: '140px' }}>
      <label style={{ fontSize: '11px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Buscar Habitación:</label>
      <input
        type="text"
        placeholder="Ej: 305"
        value={filtroHabitacionEvidencia}
        onChange={(e) => setFiltroHabitacionEvidencia(e.target.value)}
        style={{ padding: '6px', fontSize: '12px' }}
      />
    </div>

    <div style={{ flex: 1, minWidth: '160px' }}>
      <label style={{ fontSize: '11px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Buscar Asistente:</label>
      <input
        type="text"
        placeholder="Ej: Daimar"
        value={filtroAsistenteEvidencia}
        onChange={(e) => setFiltroAsistenteEvidencia(e.target.value)}
        style={{ padding: '6px', fontSize: '12px' }}
      />
    </div>
  </div>

      {/* GRILLA DE EVIDENCIAS */}
      <div style={{ maxHeight: '450px', overflowY: 'auto', marginBottom: '20px' }}>
        {(() => {
          const ahora = new Date();
          const inicioHoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 0, 0, 0);
          const finHoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 23, 59, 59);
          const hace7Dias = new Date(ahora.getTime() - 7 * 24 * 60 * 60 * 1000);

          const reportesConEvidencia = reportesHistorial.filter(rep => {
        const ev = rep.evidencia || rep.reporte?.evidencia;
        if (!ev || !ev.url) return false;

        if (filtroPisoEvidencia !== 'todos') {
          const habStr = String(rep.habitacion || '');
          const pisoHab = habStr.length === 4
            ? parseInt(habStr.substring(0, 2), 10)
            : parseInt(habStr.substring(0, 1), 10);
          if (pisoHab !== parseInt(filtroPisoEvidencia, 10)) return false;
        }

        if (filtroFechaEvidencia !== 'todos' && rep.fecha) {
          const fechaRep = new Date(rep.fecha);
          if (filtroFechaEvidencia === 'dia') {
            if (!(fechaRep >= inicioHoy && fechaRep <= finHoy)) return false;
          } else if (filtroFechaEvidencia === 'semana') {
            if (!(fechaRep >= hace7Dias)) return false;
          } else if (filtroFechaEvidencia === 'mes') {
            const [anioSel, mesSel] = (mesEvidencia || mesActualISO).split('-').map(Number);
            const coincideMes =
              fechaRep.getFullYear() === anioSel &&
              (fechaRep.getMonth() + 1) === mesSel;
            if (!coincideMes) return false;
          }
        }

        if (filtroHabitacionEvidencia.trim() !== '') {
          if (!String(rep.habitacion).includes(filtroHabitacionEvidencia.trim())) return false;
        }

        if (filtroAsistenteEvidencia.trim() !== '') {
          const asis = (rep.asistente || '').toLowerCase();
          if (!asis.includes(filtroAsistenteEvidencia.trim().toLowerCase())) return false;
        }

        return true;
      });

          if (reportesConEvidencia.length === 0) {
            return (
              <p style={{ fontSize: '13px', color: '#64748b', fontStyle: 'italic', textAlign: 'center', padding: '40px', background: '#f8fafc', borderRadius: '8px' }}>
                📷 No se encontraron fotos o videos registrados en el historial para los filtros seleccionados.
              </p>
            );
          }

          return (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '14px' }}>
              {reportesConEvidencia.map((rep, idx) => {
                const ev = rep.evidencia || rep.reporte?.evidencia;
                return (
                  <div key={idx} style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', borderBottom: '1px solid #f1f5f9', paddingBottom: '4px' }}>
                      <strong style={{ color: '#1e3a8a' }}>Habitación {rep.habitacion}</strong>
                      <span style={{ fontSize: '10px', color: '#64748b' }}>{new Date(rep.fecha).toLocaleDateString()}</span>
                    </div>

                    <div style={{ fontSize: '11px', color: '#334155' }}>
                      👤 Encargado/a: <strong>{rep.asistente || 'N/A'}</strong> <br />
                      🕒 Turno: <span style={{ color: '#1d4ed8', fontWeight: 'bold' }}>{rep.turno || 'N/A'}</span>
                    </div>

                    {/* REPRODUCTOR MULTIMEDIA */}
                    <div style={{ background: '#000', borderRadius: '6px', height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                      {ev.tipo === 'video' ? (
                        <video src={ev.url} controls style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                      ) : (
                        <img 
                          src={ev.url} 
                          alt={`Evidencia Hab ${rep.habitacion}`} 
                          style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }}
                          onClick={() => window.open(ev.url, '_blank')}
                          title="Clic para ampliar imagen"
                        />
                      )}
                    </div>

                    {/* FALTANTES / OBS */}
                    {(rep.faltantes_obs || rep.reporte?.faltantes_obs) && (
                      <div style={{ fontSize: '10px', background: '#fff3cd', color: '#856404', padding: '4px 6px', borderRadius: '4px', border: '1px solid #ffeeba' }}>
                        ⚠️ <strong>Nota:</strong> {rep.faltantes_obs || rep.reporte?.faltantes_obs}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>
      <div style={{ display: 'flex', gap: '8px' }}>
        <button onClick={() => window.print()} className="primary" style={{ flex: 1, background: '#0284c7' }}>
          🖨️ Imprimir / Reporte de Evidencias
        </button>
        <button onClick={() => setMostrarModalEvidencias(false)} style={{ background: '#cbd5e1', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
          Cerrar
        </button>
      </div>
    </div>
  </div>
)}

{mostrarModalAmenidades && (
  <div className="modal-overlay" style={{ zIndex: 1200 }}>
    <div
      className="modal-card"
      style={{
        maxWidth: '1120px',
        width: '96vw',
        maxHeight: '92vh',
        overflowY: 'auto',
        background: '#ffffff',
        color: '#0f172a',
        padding: '18px'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
        <div>
          <h3 style={{ margin: 0 }}>Reporte de Asistentes Integrales — Control de Amenidades</h3>
          <small style={{ color: '#475569' }}>Control diario por piso (Hab. 01 a 09) — Independiente del consumo facturable de huéspedes</small>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {/* PEGAR AQUÍ */}
          <button
            type="button"
            onClick={() => {
              setMostrarConsolidadoAmenidades(true);
              generarReporteConsumoAmenidades(tipoReporteAmenidades, alcanceConsolidadoAmenidades);
            }}
          >
            📊 Reporte Consumibles (Piso / General)
          </button>
          <button
            type="button"
            disabled={guardandoAmenidades}
            onClick={guardarAmenidadesDiaPiso}
            style={{ background: '#0f766e', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            {guardandoAmenidades ? 'Guardando...' : '💾 Guardar Día / Piso'}
          </button>
          <button type="button" onClick={() => window.print()}>🖨 Imprimir</button>
          <button type="button" onClick={() => setMostrarModalAmenidades(false)}>Cerrar</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '14px', padding: '12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
  <div>
    <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', marginBottom: '4px' }}>Piso:</label>
    <select
      value={pisoAmenidades}
      onChange={(e) => setPisoAmenidades(e.target.value)}
      style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
    >
      {['3', '4', '5', '6', '7', '8', '9', '10'].map((p) => (
        <option key={p} value={p}>Piso {p}</option>
      ))}
    </select>
  </div>

  <div>
    <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', marginBottom: '4px' }}>Fecha:</label>
    <input
      type="date"
      value={fechaAmenidades}
      onChange={(e) => setFechaAmenidades(e.target.value)}
      style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
    />
  </div>
</div>

<div style={{ overflowX: 'auto', marginTop: '14px' }}>
  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
    <thead>
      <tr style={{ background: '#0f172a', color: '#ffffff' }}>
        <th style={{ padding: '8px', textAlign: 'left', border: '1px solid #cbd5e1', minWidth: '160px' }}>Artículo / Amenidad</th>
        {HABITACIONES_PISO_SLOT.map((slot) => (
          <th key={slot} style={{ padding: '8px', textAlign: 'center', border: '1px solid #cbd5e1' }}>
            {pisoAmenidades}{slot}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {ARTICULOS_AMENIDADES.map((art) => (
        <tr key={art.key}>
          <td style={{ padding: '6px 8px', fontWeight: '600', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
            {art.label}
          </td>
          {HABITACIONES_PISO_SLOT.map((slot) => (
            <td key={slot} style={{ padding: '4px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
              <input
                type="number"
                min="0"
                value={matrizAmenidades[`${pisoAmenidades}${slot}`]?.[art.key] ?? 0}
                onChange={(e) => cambiarCantidadAmenidad(`${pisoAmenidades}${slot}`, art.key, e.target.value)}
                style={{ width: '48px', padding: '4px', textAlign: 'center', border: '1px solid #cbd5e1', borderRadius: '4px' }}
              />
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
</div>

{mostrarConsolidadoAmenidades && (
  <div style={{ marginTop: '16px', padding: '14px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
      <h4 style={{ margin: 0, color: '#166534' }}>Consolidado de Consumibles</h4>
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          type="button"
          onClick={() => {
            const nuevoAlcance = alcanceConsolidadoAmenidades === 'piso' ? 'general' : 'piso';
            setAlcanceConsolidadoAmenidades(nuevoAlcance);
            cargarConsolidadoAmenidades(fechaAmenidades, pisoAmenidades, nuevoAlcance);
          }}
          style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid #16a34a', background: '#ffffff', cursor: 'pointer' }}
        >
          Ver: {alcanceConsolidadoAmenidades === 'piso' ? `Solo Piso ${pisoAmenidades}` : 'General (Todos los pisos)'}
        </button>
        <button
          type="button"
          onClick={() => setMostrarConsolidadoAmenidades(false)}
          style={{ padding: '4px 10px', borderRadius: '6px', border: 'none', background: '#cbd5e1', cursor: 'pointer' }}
        >
          Ocultar
        </button>
      </div>
    </div>

    {cargandoConsolidadoAmenidades ? (
      <p style={{ margin: 0 }}>Cargando consolidado...</p>
    ) : filasConsolidadoAmenidades.length === 0 ? (
      <p style={{ margin: 0, color: '#475569' }}>No hay registros de amenidades para esta fecha.</p>
    ) : (
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', background: '#ffffff' }}>
        <thead>
          <tr style={{ background: '#166534', color: '#ffffff' }}>
            <th style={{ padding: '6px 8px', textAlign: 'left', border: '1px solid #cbd5e1' }}>Artículo</th>
            <th style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #cbd5e1' }}>Total Consumido</th>
          </tr>
        </thead>
        <tbody>
          {filasConsolidadoAmenidades.map((fila, idx) => (
            <tr key={idx}>
              <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0' }}>{fila.label || fila.articulo}</td>
              <td style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #e2e8f0', fontWeight: 'bold' }}>{fila.total ?? fila.cantidad ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </div>
)}
    </div>
  </div>
)}

{mostrarModalReposicion && (
  <div className="modal-overlay">
    <div className="modal-card" style={{ maxWidth: '960px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px', borderBottom: '2px solid #1e3a8a', paddingBottom: '12px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '18px', color: '#1e3a8a' }}>🏨 Reposición Detallada y Control de Almacén</h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b' }}>
            Primero ingresa compras al almacén y luego ejecuta la reposición física para sumar al minibar de cada habitación.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setMostrarControlAlmacen(prev => !prev)}
            style={{ background: '#d97706', color: '#fff', border: 'none', padding: '10px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
          >
            {mostrarControlAlmacen ? '📋 Ver Reposición por Habitación' : '📦 Cuadro Control de Almacén'}
          </button>
          <button
            type="button"
            onClick={() => setMostrarModalReposicion(false)}
            style={{ background: '#cbd5e1', color: '#1e293b', border: 'none', padding: '10px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
          >
            Cerrar
          </button>
        </div>
      </div>

      {mostrarControlAlmacen ? (
        <div style={{ marginTop: '16px', overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Artículo</th>
                <th style={{ textAlign: 'center' }}>Stock Almacén</th>
                <th style={{ textAlign: 'center' }}>Pendiente Hab.</th>
                <th style={{ textAlign: 'center' }}>Disponible Real</th>
                <th style={{ textAlign: 'center' }}>Compra Proveedor</th>
              </tr>
            </thead>
            <tbody>
              {inventario.map((item) => {
                const stockAlmacen = Number(item.stock || 0);
                const pendienteHab = obtenerPendienteHabitacionesPorItem(item.id);
                const disponibleReal = stockAlmacen - pendienteHab;

                return (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong></td>
                    <td style={{ textAlign: 'center', fontWeight: 'bold', color: '#1d4ed8' }}>{stockAlmacen}</td>
                    <td style={{ textAlign: 'center', fontWeight: 'bold', color: '#b45309' }}>{pendienteHab}</td>
                    <td style={{ textAlign: 'center', fontWeight: 'bold', color: disponibleReal < 0 ? '#dc2626' : '#059669' }}>
                      {disponibleReal}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                        <input
                          type="number"
                          min="1"
                          placeholder="Cant."
                          value={cantidadesCompraAlmacen[item.id] || ''}
                          onChange={(e) =>
                            setCantidadesCompraAlmacen(prev => ({ ...prev, [item.id]: e.target.value }))
                          }
                          style={{ width: '75px', textAlign: 'center', padding: '6px' }}
                        />
                        <button
                          type="button"
                          onClick={() => handleRegistrarCompraAlmacen(item.id)}
                          style={{ background: '#059669', color: '#fff', border: 'none', padding: '6px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}
                        >
                          + Sumar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {reportesHistorial
            .filter(rep => rep.desglose && Object.values(rep.desglose).some(q => Number(q) > 0))
            .map((rep) => {
              const listoEnAlmacen = (rep.faltantes_obs || '').includes('[COMPRADO - LISTO PARA REPONER]');
              return (
                <div key={rep.id || `${rep.habitacion}-${rep.fecha}`} style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '12px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '14px', color: '#1e3a8a' }}>Habitación {rep.habitacion}</strong>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 'bold',
                        background: listoEnAlmacen ? '#dcfce7' : '#fef3c7',
                        color: listoEnAlmacen ? '#166534' : '#92400e'
                      }}>
                        {listoEnAlmacen ? '✅ Listo para reponer en habitación' : '⏳ Verificar stock / compra'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleEjecutarReposicionHabitacion(rep, null)}
                      style={{ background: '#1e3a8a', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}
                    >
                      🛒 Reponer Todo en Habitación
                    </button>
                  </div>

                  <ul style={{ margin: '10px 0 0 0', paddingLeft: '18px', fontSize: '12px', color: '#334155' }}>
                    {Object.entries(rep.desglose || {}).map(([idItem, qty]) => {
                      if (Number(qty) <= 0) return null;
                      const prod = inventario.find(i => i.id === idItem);
                      const stockDisp = Number(prod?.stock || 0);
                      return (
                        <li key={idItem} style={{ marginBottom: '4px' }}>
                          <span>{prod ? prod.name : idItem}: </span>
                          <strong>Faltan {qty} und.</strong>{' '}
                          <span style={{ color: '#64748b' }}>(Almacén: {stockDisp})</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
        </div>
      )}
    </div>
  </div>
)}

      </main>
      {/* 🟢 COPIA EL PIE DE PÁGINA AQUÍ */}
      <footer style={{ textAlign: 'center', padding: '20px', marginTop: '30px', borderTop: '1px solid #e2e8f0', color: '#64748b', fontSize: '12px' }}>
        <p style={{ margin: 0 }}>©2026 Hotel Condor Suites—Todos los derechos reservados</p>
        <p>Desarrollador: Ruben Abinazar Figarella.</p>
      </footer>
    </div>
  );
}