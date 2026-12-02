'use client';

import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase';

const WHATSAPP_ARIENZO = '593959520325';
const RENDER_FRONTAL = 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-Exterior-Frontal.jpg';
const PISOS_EDIFICIO = [6, 5, 4, 3, 2];

// INVENTARIO DE RESPALDO (Alineado a los metrajes vigentes de planos)
const INVENTARIO_FALLBACK = [
  { id: '604', piso: 6, tipo: '2 Dormitorios', vista: 'Wyndham Poseidón / Mar', precio: 205865, area: 106.65, estado: 'RESERVADO' },
  { id: '603', piso: 6, tipo: '3 Dorms (Esquinero)', vista: 'Panorámica a La Quadra / Umiña / Mar', precio: 293967, area: 150.14, estado: 'DISPONIBLE' },
  { id: '602', piso: 6, tipo: '1 Dormitorio', vista: 'La Quadra / Umiña / Mar', precio: 169369, area: 86.78, estado: 'DISPONIBLE' },
  { id: '601', piso: 6, tipo: '3 Dormitorios', vista: 'La Quadra / Umiña / Mar', precio: 308760, area: 158.77, estado: 'RESERVADO' },
  { id: '504', piso: 5, tipo: '2 Dormitorios', vista: 'Wyndham Poseidón / Mar', precio: 201794, area: 106.65, estado: 'RESERVADO' },
  { id: '503', piso: 5, tipo: '3 Dorms (Esquinero)', vista: 'Panorámica a La Quadra / Umiña / Mar', precio: 290840, area: 150.14, estado: 'DISPONIBLE' },
  { id: '502', piso: 5, tipo: '1 Dormitorio', vista: 'La Quadra / Umiña / Mar', precio: 165702, area: 86.78, estado: 'DISPONIBLE' },
  { id: '501', piso: 5, tipo: '3 Dormitorios', vista: 'La Quadra / Umiña / Mar', precio: 303228, area: 158.77, estado: 'DISPONIBLE' },

  // PISO 4 - 5 UNIDADES
  { id: '401', piso: 4, tipo: '1 Dormitorio', vista: 'Vista a la Ciudad', precio: 132000, area: 69.43, estado: 'DISPONIBLE' },
  { id: '405', piso: 4, tipo: '2 Dormitorios', vista: 'Wyndham Poseidón / Mar', precio: 154000, area: 100.02, estado: 'DISPONIBLE' },
  { id: '404', piso: 4, tipo: '2 Dormitorios', vista: 'Panorámica a La Quadra / Umiña / Mar', precio: 286000, area: 129.42, estado: 'DISPONIBLE' },
  { id: '403', piso: 4, tipo: '1 Dormitorio', vista: 'La Quadra / Umiña / Mar', precio: 163000, area: 86.78, estado: 'DISPONIBLE' },
  { id: '402', piso: 4, tipo: '2 Dormitorios', vista: 'La Quadra / Umiña / Mar', precio: 223000, area: 121.61, estado: 'DISPONIBLE' },

  // PISO 3 - 5 UNIDADES
  { id: '301', piso: 3, tipo: '1 Dormitorio', vista: 'Vista a la Ciudad', precio: 131529, area: 69.43, estado: 'DISPONIBLE' },
  { id: '305', piso: 3, tipo: '2 Dormitorios', vista: 'Wyndham Poseidón / Mar', precio: 152779, area: 100.02, estado: 'DISPONIBLE' },
  { id: '304', piso: 3, tipo: '2 Dormitorios', vista: 'Panorámica a La Quadra / Umiña / Mar', precio: 284732, area: 129.42, estado: 'DISPONIBLE' },
  { id: '303', piso: 3, tipo: '1 Dormitorio', vista: 'La Quadra / Umiña / Mar', precio: 161128, area: 86.78, estado: 'DISPONIBLE' },
  { id: '302', piso: 3, tipo: '2 Dormitorios', vista: 'La Quadra / Umiña / Mar', precio: 221487, area: 121.61, estado: 'DISPONIBLE' },

  // PISO 2 - 4 UNIDADES
  { id: '204', piso: 2, tipo: '2 Dormitorios', vista: 'Wyndham Poseidón / Mar', precio: 195000, area: 106.65, estado: 'DISPONIBLE' },
  { id: '203', piso: 2, tipo: '3 Dorms (Esquinero)', vista: 'Panorámica a La Quadra / Umiña / Mar', precio: 281458, area: 150.14, estado: 'DISPONIBLE' },
  { id: '202', piso: 2, tipo: '1 Dormitorio', vista: 'La Quadra / Umiña / Mar', precio: 159095, area: 86.78, estado: 'RESERVADO' },
  { id: '201', piso: 2, tipo: '3 Dormitorios', vista: 'La Quadra / Umiña / Mar', precio: 295000, area: 158.77, estado: 'DISPONIBLE' },
];

const LAYOUT_FACHADA: Record<number, string[]> = {
  6: ['604', '603', '602', '601'],
  5: ['504', '503', '502', '501'],
  4: ['401', '405', '404', '403', '402'],
  3: ['301', '305', '304', '303', '302'],
  2: ['204', '203', '202', '201'],
};

const FOTOS_VISTAS: Record<string, { titulo: string; url: string }> = {
  urb: {
    titulo: 'Vista a la Ciudad',
    url: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/vistas%20arienzo/vista%20a%20la%20urbanizacion%20(1).jpg',
  },
  wyndham: {
    titulo: 'Vista Lateral · Wyndham / Mar',
    url: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/vistas%20arienzo/vista%20a%20mikonos.jpg',
  },
  panoramica: {
    titulo: 'Vista Panorámica Frontal',
    url: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/vistas%20arienzo/vista%20principal%20(1).jpg',
  },
};

const obtenerKeyVista = (unidad: any) => {
  if (!unidad) return 'panoramica';
  const idUnidad = String(unidad.id);

  if (['604', '504', '405', '305', '204'].includes(idUnidad)) {
    return 'wyndham';
  }

  const vistaText = String(unidad.vista || '').toLowerCase();
  if (vistaText.includes('urbanización') || vistaText.includes('urb') || vistaText.includes('ciudad')) return 'urb';
  if (vistaText.includes('wyndham') || vistaText.includes('lateral')) return 'wyndham';

  return 'panoramica';
};

const obtenerUrlPlano = (area: number) => {
  if (area < 78) return 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/1D_%2069,43m2.png';
  if (area >= 78 && area < 95) return 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/1D_86,78m2.png';
  if (area >= 95 && area < 103) return 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/2D_100.2m2.png';
  if (area >= 103 && area < 115) return 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/2D_106,65m2.png';
  if (area >= 115 && area < 125) return 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/2D_121,61m2.png';
  if (area >= 125 && area < 140) return 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/2d_129,42m2.png';
  if (area >= 140 && area < 155) return 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/3D_150,14m2.png';
  if (area >= 155) return 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/3D_158,77m2.png';
  return null;
};

const traducirTipologia = (tipologiaDB: string) => {
  const t = String(tipologiaDB || '').toLowerCase();
  if (t.includes('suite') || t.includes('1 dorm')) return '1 Dormitorio';
  if (t.includes('2 dorm')) return '2 Dormitorios';
  if (t.includes('3 dorm')) return '3 Dormitorios';
  return tipologiaDB;
};

const PlanIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" d="M4 4v16h16V4H4zm4 0v16m8-16v16M4 12h16" />
  </svg>
);

const ViewIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const HeartIcon = ({ filled = false, className = 'w-5 h-5' }: { filled?: boolean; className?: string }) => (
  <svg className={className} fill={filled ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={filled ? '1.5' : '1.8'}
      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
    />
  </svg>
);

const EyeMiniIcon = () => (
  <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
);

const ChatIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
  </svg>
);

const ArrowLeftIcon = () => (
  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" d="M15 19l-7-7 7-7" />
  </svg>
);

const ArrowRightIcon = () => (
  <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" d="M9 5l7 7-7 7" />
  </svg>
);

export default function ReservaExpressPage() {
  const [paso, setPaso] = useState<'acceso' | 'filtro' | 'mapa' | 'formulario' | 'exito'>('acceso');
  const [inventario, setInventario] = useState<any[]>(INVENTARIO_FALLBACK);
  const [sessionId, setSessionId] = useState('');

  const [emailAcceso, setEmailAcceso] = useState('');
  const [cargandoAcceso, setCargandoAcceso] = useState(false);
  const [errorAcceso, setErrorAcceso] = useState('');

  const [filtroTipo, setFiltroTipo] = useState<string | null>(null);
  const [unidadSeleccionada, setUnidadSeleccionada] = useState<any>(null);

  const [vistaActiva, setVistaActiva] = useState<string | null>(null);
  const [planoUrlActivo, setPlanoUrlActivo] = useState<string | null>(null);

  // FAVORITOS EN SESIÓN (Persistidos por correo en localStorage)
  const [favoritos, setFavoritos] = useState<string[]>([]);
  const [mostrarFavoritos, setMostrarFavoritos] = useState(false);

  const [formData, setFormData] = useState({ nombres: '', cedula: '', email: '', telefono: '' });
  const [cargandoReserva, setCargandoReserva] = useState(false);

  const getFavoritosStorageKey = (correo?: string) => {
    const limpio = (correo || formData.email || emailAcceso || 'invitado').trim().toLowerCase();
    return `arienzo_favoritos_${limpio}`;
  };

  const cargarFavoritosGuardados = (correo: string) => {
    try {
      const raw = localStorage.getItem(getFavoritosStorageKey(correo));
      if (!raw) {
        setFavoritos([]);
        return;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) setFavoritos(parsed.map(String));
    } catch {
      setFavoritos([]);
    }
  };

  const registrarAccionInicial = async (sid: string, accion: string, detalleAdicional?: string) => {
    try {
      const { error } = await supabase.from('tracking_inventario').insert([{
        session_id: sid,
        accion: accion,
        detalle: detalleAdicional || null,
        metadata: { url: window.location.href }
      }]);
      if (error) console.error('❌ Supabase bloqueó la acción inicial:', error);
    } catch (error) {
      console.error('Error de conexión:', error);
    }
  };

  useEffect(() => {
    const id = localStorage.getItem('arienzo_session_id') || `sess_${Math.random().toString(36).substring(2, 11)}`;
    localStorage.setItem('arienzo_session_id', id);
    setSessionId(id);
    registrarAccionInicial(id, 'VISITA_LANDING', 'Ingresó al Inventario VIP');
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (planoUrlActivo) setPlanoUrlActivo(null);
      else if (vistaActiva) setVistaActiva(null);
      else if (mostrarFavoritos) setMostrarFavoritos(false);
      else if (unidadSeleccionada) setUnidadSeleccionada(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [planoUrlActivo, vistaActiva, mostrarFavoritos, unidadSeleccionada]);

  const registrarAccion = async (accion: string, idUnidad?: string, detalleAdicional?: string) => {
    const correoActivo = formData.email || emailAcceso || null;
    const sid = sessionId || localStorage.getItem('arienzo_session_id') || 'sess_init';
    try {
      const { error } = await supabase.from('tracking_inventario').insert([{
        session_id: sid,
        email_cliente: correoActivo,
        accion: accion,
        unidad_id: idUnidad || null,
        detalle: detalleAdicional || null
      }]);
      if (error) console.error('❌ Supabase bloqueó el radar:', error);
    } catch (error) {
      console.error('Error de conexión:', error);
    }
  };

  const toggleFavorito = (unidad: any) => {
    if (!unidad) return;
    const idStr = String(unidad.id);
    const yaExiste = favoritos.includes(idStr);
    const nuevaLista = yaExiste
      ? favoritos.filter(id => id !== idStr)
      : [...favoritos, idStr];

    setFavoritos(nuevaLista);
    try {
      localStorage.setItem(getFavoritosStorageKey(), JSON.stringify(nuevaLista));
    } catch {}

    registrarAccion(
      yaExiste ? 'QUITO_FAVORITO' : 'MARCO_FAVORITO',
      idStr,
      yaExiste
        ? `Quitó Dpto. ${idStr} de sus favoritos`
        : `Guardó Dpto. ${idStr} (${unidad.tipo} · $${unidad.precio?.toLocaleString('en-US')}) como favorito`
    );
  };

  const calcularM2Lanzamiento = useMemo(() => {
    if (!unidadSeleccionada) return 0;
    const is3Dorm = (unidadSeleccionada.tipo || '').includes('3 Dorm');
    const valorAnexosDesc = is3Dorm ? 19000 : 10450;
    const precioSoloDepto = Math.max(0, (unidadSeleccionada.precio || 0) - valorAnexosDesc);
    const precioM2 = (unidadSeleccionada.area || 0) > 0 ? precioSoloDepto / unidadSeleccionada.area : 0;
    return precioM2;
  }, [unidadSeleccionada]);

  const cargarInventarioEnTiempoReal = async () => {
    try {
      const { data, error } = await supabase.from('propiedades').select('*');
      if (error) throw error;

      if (data && data.length > 0) {
        const inventarioTraducido = data.map(item => {
          const idUnidad = String(item.unidad || item.id);
          const fallbackData = INVENTARIO_FALLBACK.find(f => f.id === idUnidad);
          const areaEncontrada = item.area_total || item.area || item.area_util || item.m2 || item.area_m2 || item.metraje || item.superficie || fallbackData?.area || 0;
          let vistaEncontrada = item.vista || item.orientacion || fallbackData?.vista || 'Por definir';

          if (vistaEncontrada.toLowerCase().includes('urbanización') || vistaEncontrada.toLowerCase().includes('urb') || vistaEncontrada.toLowerCase().includes('ciudad')) {
            vistaEncontrada = 'Vista a la Ciudad';
          }

          const precioEncontrado = item.precio || item.precio_total || item.precio_lista || fallbackData?.precio || 0;

          return {
            ...item,
            id: idUnidad,
            piso: item.piso || fallbackData?.piso || Number(idUnidad[0]) || 0,
            tipo: traducirTipologia(item.tipologia || item.tipo || fallbackData?.tipo || ''),
            estado: item.estado ? String(item.estado).toUpperCase().trim() : 'DISPONIBLE',
            precio: Number(precioEncontrado),
            area: Number(areaEncontrada),
            vista: vistaEncontrada
          };
        });
        setInventario(inventarioTraducido);
      }
    } catch (err) {
      console.error('❌ Usando Fallback. Error con Supabase:', err);
    }
  };

  useEffect(() => {
    cargarInventarioEnTiempoReal();
  }, []);

  const esReservado = (estado: string) =>
    ['RESERVADO', 'VENDIDO', 'BLOQUEADO', 'SEPARADO'].includes(String(estado || '').toUpperCase().trim());

  const coincideFiltro = (tipoUnidad: string, filtro: string | null) => {
    if (!filtro) return false;
    return traducirTipologia(tipoUnidad) === filtro;
  };

  // Metraje mínimo calculado en vivo desde el inventario real para cada tipología
  const metrajesMinimos = useMemo(() => {
    const calcularMin = (tipo: string, defecto: number) => {
      const unidadesTipo = inventario.filter(u => coincideFiltro(u.tipo, tipo) && Number(u.area) > 0);
      const disponibles = unidadesTipo.filter(u => !esReservado(u.estado));
      const base = disponibles.length > 0 ? disponibles : unidadesTipo;
      if (base.length === 0) return defecto;
      const menor = Math.min(...base.map(u => Number(u.area)));
      return Math.floor(menor);
    };

    return {
      '1 Dormitorio': calcularMin('1 Dormitorio', 69),
      '2 Dormitorios': calcularMin('2 Dormitorios', 100),
      '3 Dormitorios': calcularMin('3 Dormitorios', 150),
    };
  }, [inventario]);

  const disponiblesEnFiltro = useMemo(() => {
    return inventario.filter(u => !esReservado(u.estado) && coincideFiltro(u.tipo, filtroTipo)).length;
  }, [inventario, filtroTipo]);

  const unidadesFavoritas = useMemo(() => {
    return favoritos
      .map(id => inventario.find(u => String(u.id) === id))
      .filter(Boolean);
  }, [favoritos, inventario]);

  const volverAFiltro = () => {
    setUnidadSeleccionada(null);
    setVistaActiva(null);
    setPlanoUrlActivo(null);
    setMostrarFavoritos(false);
    setPaso('filtro');
  };

  const abrirDesdeFavoritos = (unidad: any) => {
    setMostrarFavoritos(false);
    setFiltroTipo(traducirTipologia(unidad.tipo));
    setPaso('mapa');
    if (!esReservado(unidad.estado)) {
      setUnidadSeleccionada(unidad);
      registrarAccion('ABRIO_UNIDAD', String(unidad.id), 'Abrió unidad desde su lista de Favoritos');
    }
  };

  const notificarIngresoSilencioso = async (email: string) => {
    try {
      fetch('/api/notificar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: 'ingreso_vip',
          datos: { email: email, fecha: new Date().toLocaleString('es-EC') }
        })
      }).catch(() => {});
    } catch (e) {}
  };

  const verificarAcceso = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargandoAcceso(true);
    setErrorAcceso('');
    const correoLimpio = emailAcceso.trim().toLowerCase();

    try {
      const { data, error } = await supabase.from('accesos_inventario').select('expira_en').eq('email', correoLimpio).single();
      if (error || !data) {
        setErrorAcceso('Este correo no cuenta con una invitación activa.');
        setCargandoAcceso(false);
        registrarAccion('INTENTO_FALLIDO_ACCESO', undefined, `Correo no autorizado: ${correoLimpio}`);
        return;
      }
      const ahora = new Date();
      if (ahora > new Date(data.expira_en)) {
        setErrorAcceso('Tu invitación ha expirado.');
        setCargandoAcceso(false);
        registrarAccion('INTENTO_FALLIDO_ACCESO', undefined, `Pase caducado: ${correoLimpio}`);
        return;
      }

      setFormData({ ...formData, email: correoLimpio });
      cargarFavoritosGuardados(correoLimpio);
      setPaso('filtro');

      notificarIngresoSilencioso(correoLimpio);
      registrarAccion('INGRESO_EXITOSO_INVENTARIO', undefined, `Logueado exitosamente como: ${correoLimpio}`);
    } catch (err) {
      setErrorAcceso('Ocurrió un error al verificar.');
    }
    setCargandoAcceso(false);
  };

  const procesarReserva = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargandoReserva(true);
    try {
      registrarAccion('RESERVA_COMPLETADA', unidadSeleccionada?.id, `Reserva web generada a nombre de ${formData.nombres}`);

      await fetch('/api/notificar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: 'reserva',
          datos: {
            nombres: formData.nombres,
            cedula: formData.cedula,
            telefono: formData.telefono,
            email: formData.email,
            unidadId: unidadSeleccionada.id,
            tipoUnidad: unidadSeleccionada.tipo,
            precio: unidadSeleccionada.precio.toLocaleString('en-US')
          }
        })
      });
    } catch (error) {}
    setCargandoReserva(false);
    setPaso('exito');
  };

  const seleccionarFiltro = (tipo: string) => {
    setUnidadSeleccionada(null);
    setVistaActiva(null);
    setPlanoUrlActivo(null);
    setMostrarFavoritos(false);
    setFiltroTipo(tipo);
    setPaso('mapa');
    registrarAccion('USO_FILTRO', undefined, `Buscó tipología: ${tipo}`);
  };

  const obtenerDatosUnidad = (idBuscado: string | null) => {
    if (!idBuscado) return null;
    return inventario.find(u => String(u.id) === idBuscado) || null;
  };

  const contactarAsesor = () => {
    registrarAccion('CLIC_WHATSAPP', unidadSeleccionada?.id, 'Intentó contactar al asesor por WhatsApp');
    const mensaje = `Hola, estoy revisando el inventario VIP de Arienzo Living y me interesa cotizar la *Unidad ${unidadSeleccionada?.id}* (${unidadSeleccionada?.tipo}). ¿Podemos conversar?`;
    window.open(`https://wa.me/${WHATSAPP_ARIENZO}?text=${encodeURIComponent(mensaje)}`, '_blank');
  };

  const cotizarFavoritosWhatsApp = () => {
    const disponibles = unidadesFavoritas.filter(u => !esReservado(u.estado));
    const lista = (disponibles.length > 0 ? disponibles : unidadesFavoritas)
      .map(u => `• *Dpto. ${u.id}* (${u.tipo} · ${u.area} m²) — $${u.precio?.toLocaleString('en-US')}`)
      .join('\n');

    registrarAccion(
      'CLIC_WHATSAPP_FAVORITOS',
      disponibles.map(u => u.id).join(','),
      `Solicitó cotización de ${disponibles.length} unidades favoritas`
    );

    const mensaje = `Hola, estoy revisando el inventario VIP de Arienzo Living y guardé estas opciones como favoritas:\n\n${lista}\n\n¿Me ayudas con los planes de pago de estas unidades?`;
    window.open(`https://wa.me/${WHATSAPP_ARIENZO}?text=${encodeURIComponent(mensaje)}`, '_blank');
  };

  const enviarNotificacionReservaWhatsApp = () => {
    registrarAccion('CLIC_WHATSAPP_NOTIFICAR_RESERVA', unidadSeleccionada?.id, 'Avisó a asesor por WhatsApp sobre el bloqueo');
    const mensaje = `🚨 *¡NUEVA RESERVA EN LÍNEA (Soft Block)!* 🚨\n\nEl cliente *${formData.nombres}* acaba de realizar una solicitud de bloqueo web:\n\n🏢 *Unidad:* ${unidadSeleccionada?.id} (${unidadSeleccionada?.tipo})\n💵 *Precio:* $${unidadSeleccionada?.precio.toLocaleString('en-US')}\n🆔 *Cédula:* ${formData.cedula}\n📱 *WhatsApp:* ${formData.telefono}\n📧 *Email:* ${formData.email}\n\n¡Comunícate con el cliente y valida el pago de $2,500 para bloquear oficialmente la unidad en el CRM!`;
    window.open(`https://wa.me/${WHATSAPP_ARIENZO}?text=${encodeURIComponent(mensaje)}`, '_blank');
  };

  const esModoPantallaCompleta = paso === 'mapa';
  const esUnidadSeleccionadaFavorita = unidadSeleccionada ? favoritos.includes(String(unidadSeleccionada.id)) : false;

  return (
    <div
      className={`${
        esModoPantallaCompleta ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'
      } bg-[#F4F1EC] font-sans antialiased relative text-[#21242E] flex flex-col items-center`}
    >
      {/* HEADER (COMPACTO CON BOTÓN ATRÁS Y ACCESO A FAVORITOS) */}
      {paso !== 'acceso' && (
        <header className="bg-white/95 backdrop-blur-md border-b border-[#E5DED4] w-full px-3 sm:px-6 py-2.5 md:py-3.5 shrink-0 z-40 shadow-sm">
          <div className="max-w-5xl mx-auto grid grid-cols-3 items-center">
            <div className="flex items-center justify-start">
              {paso === 'mapa' && (
                <button
                  onClick={volverAFiltro}
                  className="inline-flex items-center gap-1.5 bg-[#F4F1EC] border border-[#D8CFC2] hover:border-[#964B36] text-[#21242E] hover:text-[#964B36] px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-bold tracking-wide transition-all"
                >
                  <ArrowLeftIcon />
                  <span className="sm:hidden">Atrás</span>
                  <span className="hidden sm:inline">Cambiar tipología</span>
                </button>
              )}
            </div>

            <div
              className="text-center cursor-pointer flex justify-center items-center hover:opacity-80 transition-opacity"
              onClick={volverAFiltro}
            >
              <img
                src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/arienzo-logo-terracota.svg"
                alt="Arienzo Living"
                className="h-6 sm:h-7 md:h-8 w-auto"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              {unidadesFavoritas.length > 0 ? (
                <button
                  onClick={() => {
                    setMostrarFavoritos(true);
                    registrarAccion('ABRIO_FAVORITOS', undefined, `Consultó sus ${unidadesFavoritas.length} unidades favoritas`);
                  }}
                  className="inline-flex items-center gap-1.5 bg-[#964B36] hover:bg-[#7d3e2c] text-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-bold shadow-sm transition-all"
                >
                  <HeartIcon filled className="w-4 h-4 text-[#E8D9AD]" />
                  <span className="hidden sm:inline">Favoritos</span>
                  <span className="bg-white/20 px-1.5 py-0.5 rounded-md text-[11px] leading-none">
                    {unidadesFavoritas.length}
                  </span>
                </button>
              ) : (
                paso === 'mapa' && (
                  <span className="text-[11px] sm:text-xs font-bold text-[#964B36] bg-[#964B36]/10 px-2.5 py-1 rounded-full uppercase tracking-wider">
                    Paso 2/2
                  </span>
                )
              )}
            </div>
          </div>
        </header>
      )}

      {/* PASO 1: ACCESO VIP INMERSIVO CON RENDER DE FONDO */}
      {paso === 'acceso' && (
        <div className="relative min-h-[100dvh] w-full flex flex-col items-center justify-center p-5 overflow-hidden bg-[#21242E]">
          <img
            src={RENDER_FRONTAL}
            alt="Arienzo Living"
            className="absolute inset-0 w-full h-full object-cover z-0 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#21242E]/85 via-[#21242E]/75 to-[#21242E]/90 backdrop-blur-[2px] z-0" />

          <div className="relative z-10 bg-white/98 backdrop-blur-md p-8 md:p-11 rounded-3xl border border-[#D1C292]/40 shadow-[0_25px_70px_rgba(0,0,0,0.45)] max-w-md w-full text-center overflow-hidden animate-in fade-in zoom-in-95 duration-500">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#D1C292] via-[#964B36] to-[#D1C292]" />

            <div className="flex justify-center mt-2 mb-7">
              <img
                src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/arienzo-logo-terracota.svg"
                alt="Arienzo Living"
                className="h-9 md:h-11 w-auto"
              />
            </div>

            <span className="inline-block text-xs font-bold tracking-[0.22em] text-[#964B36] uppercase mb-2">
              Portal Privado · Barbasquillo
            </span>
            <h2 className="text-2xl md:text-3xl font-bold text-[#21242E] mb-3 tracking-tight">
              Inventario Exclusivo
            </h2>
            <p className="text-sm md:text-[15px] text-neutral-600 mb-8 leading-relaxed">
              Ingresa tu correo autorizado para consultar precios de lanzamiento, planos y disponibilidad en tiempo real.
            </p>

            <form onSubmit={verificarAcceso} className="space-y-4">
              <div>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={emailAcceso}
                  onChange={(e) => setEmailAcceso(e.target.value)}
                  placeholder="tucorreo@ejemplo.com"
                  className="w-full bg-[#F9F7F5] border border-neutral-300 rounded-xl p-4 text-base font-medium text-center focus:outline-none focus:border-[#964B36] focus:ring-2 focus:ring-[#964B36]/15 transition-all text-[#21242E] placeholder:text-neutral-500"
                />
              </div>

              {errorAcceso && (
                <p className="text-sm font-semibold text-[#964B36] bg-[#964B36]/10 py-3 px-4 rounded-xl border border-[#964B36]/25">
                  {errorAcceso}
                </p>
              )}

              <button
                type="submit"
                disabled={cargandoAcceso}
                className="w-full bg-[#21242E] text-white font-bold uppercase tracking-[0.16em] text-sm py-4 rounded-xl hover:bg-[#964B36] transition-all shadow-lg disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {cargandoAcceso ? 'Verificando...' : 'Acceder al Inventario'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CONTENIDO PRINCIPAL */}
      {paso !== 'acceso' && (
        <main
          className={
            esModoPantallaCompleta
              ? 'flex-1 min-h-0 w-full max-w-5xl px-2.5 sm:px-5 py-2.5 sm:py-3.5 flex flex-col gap-2 sm:gap-3'
              : 'w-full max-w-4xl px-4 sm:px-6 py-8 md:py-12 flex flex-col items-center justify-center flex-1'
          }
        >
          {/* PASO 2: SELECCIÓN DE TIPOLOGÍA CON METRAJES REALES */}
          {paso === 'filtro' && (
            <div className="w-full max-w-3xl mx-auto text-center space-y-7 md:space-y-10 animate-in zoom-in-95 duration-500">
              <div className="space-y-3">
                <span className="inline-block text-xs sm:text-sm font-bold tracking-[0.22em] text-[#964B36] bg-[#964B36]/10 px-4 py-1.5 rounded-full uppercase">
                  Paso 1 de 2 · Elige tu formato
                </span>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#21242E] tracking-tight leading-tight">
                  ¿Qué departamento buscas?
                </h2>
                <p className="text-base sm:text-lg md:text-xl text-neutral-700 max-w-xl mx-auto leading-relaxed">
                  Selecciona el número de dormitorios para ver las unidades disponibles en el edificio.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
                {[
                  {
                    num: '1',
                    titulo: '1 Dormitorio',
                    labelDesktop: 'Dormitorio',
                    valor: '1 Dormitorio' as const,
                    desc: `Desde ${metrajesMinimos['1 Dormitorio']} m²`,
                  },
                  {
                    num: '2',
                    titulo: '2 Dormitorios',
                    labelDesktop: 'Dormitorios',
                    valor: '2 Dormitorios' as const,
                    desc: `Desde ${metrajesMinimos['2 Dormitorios']} m²`,
                  },
                  {
                    num: '3',
                    titulo: '3 Dormitorios',
                    labelDesktop: 'Dormitorios',
                    valor: '3 Dormitorios' as const,
                    desc: `Desde ${metrajesMinimos['3 Dormitorios']} m²`,
                  },
                ].map((item) => (
                  <button
                    key={item.valor}
                    onClick={() => seleccionarFiltro(item.valor)}
                    className="bg-white border-2 border-[#DDD4C6] p-5 sm:p-8 rounded-2xl sm:rounded-3xl shadow-md hover:border-[#964B36] hover:shadow-xl hover:-translate-y-1 transition-all group flex flex-row sm:flex-col items-center justify-between sm:justify-center gap-4 w-full text-left sm:text-center"
                  >
                    <div className="flex items-center sm:flex-col gap-4 sm:gap-4">
                      <span className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl sm:rounded-full bg-[#21242E] text-[#E8D9AD] text-2xl sm:text-4xl font-extrabold flex items-center justify-center group-hover:bg-[#964B36] group-hover:text-white transition-colors shadow-md shrink-0">
                        {item.num}
                      </span>
                      <div>
                        <h3 className="text-xl sm:text-2xl font-extrabold text-[#21242E] tracking-tight group-hover:text-[#964B36] transition-colors">
                          <span className="sm:hidden">{item.titulo}</span>
                          <span className="hidden sm:inline">{item.labelDesktop}</span>
                        </h3>
                        <p className="text-sm sm:text-base font-semibold text-neutral-600 mt-0.5 sm:mt-1.5">
                          {item.desc}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-sm font-bold text-[#964B36] sm:mt-2 shrink-0">
                      <span className="hidden sm:inline uppercase tracking-wider text-xs">Ver unidades</span>
                      <span className="w-9 h-9 sm:w-auto sm:h-auto rounded-full bg-[#964B36]/10 sm:bg-transparent flex items-center justify-center group-hover:translate-x-1 transition-transform">
                        <ArrowRightIcon />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* PASO 3: MAQUETA EN UNA SOLA PANTALLA (CERO SCROLL EN MÓVIL Y DESKTOP) */}
          {paso === 'mapa' && (
            <>
              {/* FRANJA PANORÁMICA COMPACTA CON RENDER Y CONTADOR */}
              <div className="relative w-full shrink-0 rounded-2xl overflow-hidden shadow-md border border-[#D1C292]/35 bg-[#21242E]">
                <img
                  src={RENDER_FRONTAL}
                  alt="Fachada Arienzo Living"
                  className="absolute inset-0 w-full h-full object-cover opacity-30"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#21242E]/95 via-[#21242E]/85 to-[#21242E]/70" />

                <div className="relative z-10 px-4 py-2.5 sm:px-6 sm:py-3.5 flex flex-row items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight leading-tight truncate">
                      {filtroTipo}
                    </h2>
                    <p className="text-xs sm:text-sm text-neutral-200 mt-0.5 truncate">
                      <strong className="text-[#E8D9AD] font-bold">{disponiblesEnFiltro}</strong>{' '}
                      {disponiblesEnFiltro === 1 ? 'disponible' : 'disponibles'} · Toca un depto. blanco
                    </p>
                  </div>

                  {/* LEYENDA COMPACTA */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-1.5 sm:gap-4 bg-black/35 backdrop-blur-md px-3 py-2 rounded-xl border border-white/10 shrink-0">
                    <div className="flex items-center gap-1.5">
                      <span className="w-3.5 h-3.5 bg-white border-2 border-[#964B36] rounded-sm" />
                      <span className="text-[11px] sm:text-xs font-bold text-white uppercase tracking-wide">Disponible</span>
                    </div>
                    {unidadesFavoritas.length > 0 ? (
                      <div className="flex items-center gap-1.5">
                        <HeartIcon filled className="w-3.5 h-3.5 text-[#E8D9AD]" />
                        <span className="text-[11px] sm:text-xs font-bold text-[#E8D9AD] uppercase tracking-wide">Favorito</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <span className="w-3.5 h-3.5 bg-white/10 border border-white/20 rounded-sm" />
                        <span className="text-[11px] sm:text-xs font-medium text-white/60 uppercase tracking-wide">No disp.</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* MAQUETA OSCURA DEL EDIFICIO (ADAPTA SU ALTURA AL 100% RESTANTE DE LA PANTALLA) */}
              <div className="flex-1 min-h-0 bg-[#21242E] p-2.5 sm:p-4 md:p-5 rounded-2xl md:rounded-3xl border-2 border-[#D1C292]/35 shadow-2xl w-full flex flex-col gap-1.5 sm:gap-2 overflow-hidden">

                {/* ROOFTOP */}
                <div className="flex items-stretch gap-1.5 md:gap-2.5 shrink-0">
                  <div className="w-8 sm:w-16 md:w-20 shrink-0 text-[10px] sm:text-xs font-bold text-[#E8D9AD]/75 uppercase tracking-wider flex items-center justify-end pr-1">
                    <span className="sm:hidden">Top</span>
                    <span className="hidden sm:inline">Cima</span>
                  </div>
                  <div className="flex-1 bg-[#D1C292]/15 border border-[#D1C292]/45 py-1.5 sm:py-2 px-2 rounded-t-xl text-center flex items-center justify-center">
                    <span className="text-[11px] sm:text-xs md:text-sm font-bold text-[#E8D9AD] uppercase tracking-[0.14em]">
                      Rooftop · Piscina · Gym · BBQ
                    </span>
                  </div>
                </div>

                {/* BOTONES DE VISTAS */}
                <div className="flex items-stretch gap-1.5 md:gap-2.5 shrink-0">
                  <div className="w-8 sm:w-16 md:w-20 shrink-0 flex items-center justify-end pr-1">
                    <span className="text-[10px] sm:text-xs font-bold text-white/60 uppercase tracking-wider">
                      Vistas
                    </span>
                  </div>
                  <div className="flex-1 grid grid-cols-3 md:grid-cols-[12fr_18fr_70fr] gap-1.5 md:gap-2">
                    <button
                      onClick={() => {
                        setVistaActiva('urb');
                        registrarAccion('VIO_VISTA_GENERAL', undefined, 'Vio vista general a la Ciudad');
                      }}
                      className="w-full bg-white/10 hover:bg-white/20 rounded-xl py-1.5 sm:py-2 px-1.5 flex items-center justify-center gap-1 border border-white/20 transition-colors text-white"
                    >
                      <EyeMiniIcon />
                      <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wide truncate">
                        Ciudad
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        setVistaActiva('wyndham');
                        registrarAccion('VIO_VISTA_GENERAL', undefined, 'Vio vista general al Wyndham');
                      }}
                      className="w-full bg-sky-400/15 hover:bg-sky-400/25 rounded-xl py-1.5 sm:py-2 px-1.5 flex items-center justify-center gap-1 border border-sky-300/35 transition-colors text-sky-200"
                    >
                      <EyeMiniIcon />
                      <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wide truncate">
                        <span className="sm:hidden">Lateral</span>
                        <span className="hidden sm:inline">Wyndham / Mar</span>
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        setVistaActiva('panoramica');
                        registrarAccion('VIO_VISTA_GENERAL', undefined, 'Vio vista Panorámica Frontal');
                      }}
                      className="w-full bg-[#964B36]/35 hover:bg-[#964B36]/55 rounded-xl py-1.5 sm:py-2 px-1.5 flex items-center justify-center gap-1 border border-[#D1C292]/55 transition-colors text-[#F9F7F5]"
                    >
                      <EyeMiniIcon />
                      <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wide truncate">
                        <span className="sm:hidden">Panorámica</span>
                        <span className="hidden sm:inline">Vista Panorámica Frontal · La Quadra / Mar</span>
                      </span>
                    </button>
                  </div>
                </div>

                {/* LOS 5 PISOS (SE REPARTEN EL ESPACIO RESTANTE SIN SCROLL) */}
                <div className="flex-1 min-h-0 flex flex-col gap-1.5 sm:gap-2">
                  {PISOS_EDIFICIO.map((piso) => {
                    const esPisoDe4Departamentos = piso === 6 || piso === 5 || piso === 2;
                    const gridCols = esPisoDe4Departamentos
                      ? '22fr 33fr 15fr 30fr'
                      : '12fr 18fr 25fr 15fr 30fr';

                    return (
                      <div key={piso} className="flex-1 min-h-0 flex items-stretch gap-1.5 md:gap-2.5 w-full">
                        <div className="w-8 sm:w-16 md:w-20 shrink-0 flex items-center justify-end pr-1 text-xs sm:text-sm font-bold text-[#E8D9AD] uppercase tracking-wider">
                          <span className="sm:hidden">P{piso}</span>
                          <span className="hidden sm:inline">Piso {piso}</span>
                        </div>

                        <div className="flex-1 grid gap-1.5 md:gap-2 h-full" style={{ gridTemplateColumns: gridCols }}>
                          {LAYOUT_FACHADA[piso].map((idUnidad, colIndex) => {
                            if (!idUnidad) return <div key={`empty-${piso}-${colIndex}`} className="invisible" />;
                            const unidad = obtenerDatosUnidad(idUnidad);
                            if (!unidad) return <div key={`notfound-${idUnidad}`} className="invisible" />;

                            const noCoincide = !coincideFiltro(unidad.tipo, filtroTipo);
                            const reservado = esReservado(unidad.estado);
                            const desactivado = noCoincide || reservado;
                            const esFavorito = favoritos.includes(String(unidad.id));

                            const botonEstilo = desactivado
                              ? 'border border-white/10 bg-white/[0.04] cursor-not-allowed'
                              : esFavorito
                                ? 'bg-[#FFFBF2] border-2 border-[#D1C292] ring-2 ring-[#D1C292]/50 shadow-[0_6px_18px_rgba(209,194,146,0.3)] cursor-pointer hover:bg-white active:scale-[0.98] relative z-20'
                                : 'bg-white border-2 border-[#964B36] shadow-[0_4px_14px_rgba(0,0,0,0.35)] cursor-pointer hover:bg-[#FFF8F3] hover:border-[#D1C292] active:scale-[0.98] relative z-10';

                            const textoIdEstilo = desactivado ? 'text-white/25' : 'text-[#964B36]';

                            return (
                              <button
                                key={unidad.id}
                                disabled={desactivado}
                                onClick={() => {
                                  if (!desactivado) {
                                    setUnidadSeleccionada(unidad);
                                    registrarAccion('ABRIO_UNIDAD', String(unidad.id), 'Revisó detalles de unidad');
                                  }
                                }}
                                className={`relative w-full h-full flex flex-col items-center justify-center px-1 rounded-xl transition-all duration-150 overflow-hidden select-none touch-manipulation ${botonEstilo}`}
                              >
                                {/* INSIGNIA DE FAVORITO EN LA FACHADA */}
                                {!desactivado && esFavorito && (
                                  <span
                                    className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#964B36] text-[#E8D9AD] flex items-center justify-center shadow-sm"
                                    title="Guardado en favoritos"
                                  >
                                    <HeartIcon filled className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                                  </span>
                                )}

                                <span className={`text-sm sm:text-base md:text-lg font-extrabold tracking-tight leading-none ${textoIdEstilo}`}>
                                  {unidad.id}
                                </span>

                                {!desactivado && (
                                  <>
                                    <span className="hidden md:block mt-1 text-[11px] font-semibold text-[#21242E] leading-tight truncate max-w-full px-1">
                                      {unidad.area} m² · Ver precio
                                    </span>
                                    <span
                                      className={`md:hidden mt-1 w-2 h-2 rounded-full ${
                                        esFavorito ? 'bg-[#D1C292]' : 'bg-[#964B36]'
                                      }`}
                                    />
                                  </>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* PLANTA BAJA */}
                <div className="flex items-stretch gap-1.5 md:gap-2.5 shrink-0">
                  <div className="w-8 sm:w-16 md:w-20 shrink-0 text-[10px] sm:text-xs font-bold text-white/60 uppercase tracking-wider flex items-center justify-end pr-1">
                    PB
                  </div>
                  <div className="flex-1 bg-black/45 py-2 sm:py-2.5 px-2 rounded-b-xl text-center flex flex-col justify-center border border-white/15">
                    <span className="text-[11px] sm:text-xs md:text-sm font-bold text-[#E8D9AD] uppercase tracking-[0.14em]">
                      Planta Baja · Ingreso Principal
                    </span>
                    <span className="hidden sm:block text-[11px] mt-0.5 text-white/65">
                      Lobby · Locales Comerciales · Parqueos Subterráneos
                    </span>
                  </div>
                </div>

              </div>
            </>
          )}

          {/* MODAL MIS FAVORITOS (COMPARADOR RÁPIDO) */}
          {mostrarFavoritos && (
            <div
              className="fixed inset-0 bg-[#21242E]/80 z-[55] flex items-center justify-center p-4 sm:p-6 backdrop-blur-sm animate-in fade-in"
              onClick={() => setMostrarFavoritos(false)}
            >
              <div
                className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[88dvh] animate-in zoom-in-95"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="bg-[#21242E] p-5 sm:p-6 flex items-center justify-between shrink-0">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.2em] text-[#E8D9AD] uppercase">
                      <HeartIcon filled className="w-3.5 h-3.5" />
                      Tu selección
                    </span>
                    <h3 className="text-2xl font-bold text-white mt-1 tracking-tight">
                      Departamentos Favoritos ({unidadesFavoritas.length})
                    </h3>
                  </div>
                  <button
                    onClick={() => setMostrarFavoritos(false)}
                    className="bg-white/15 text-white w-10 h-10 text-2xl rounded-full flex items-center justify-center font-bold hover:bg-white/25 transition-colors"
                    aria-label="Cerrar favoritos"
                  >
                    &times;
                  </button>
                </div>

                <div className="p-5 sm:p-6 overflow-y-auto space-y-3 flex-1 bg-[#F9F7F5]">
                  {unidadesFavoritas.length === 0 ? (
                    <div className="text-center py-10 text-neutral-500">
                      <p className="text-base font-medium">Aún no has guardado departamentos.</p>
                      <p className="text-sm mt-1">Toca cualquier unidad disponible y pulsa <strong>Favorito</strong> para compararla aquí.</p>
                    </div>
                  ) : (
                    unidadesFavoritas.map((u) => {
                      const noDisponible = esReservado(u.estado);
                      return (
                        <div
                          key={u.id}
                          className="bg-white border border-[#E5DED4] rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-lg font-extrabold text-[#21242E]">
                                Dpto. {u.id}
                              </span>
                              <span className="text-xs font-bold text-[#964B36] bg-[#964B36]/10 px-2 py-0.5 rounded-md">
                                Piso {u.piso}
                              </span>
                              {noDisponible && (
                                <span className="text-[11px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded-md uppercase">
                                  No disponible
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-neutral-600 font-medium mt-1">
                              {u.tipo} · {u.area} m²
                            </p>
                            <p className="text-lg font-extrabold text-[#21242E] mt-1">
                              &#36;{u.precio?.toLocaleString('en-US') || 0}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {!noDisponible && (
                              <button
                                onClick={() => abrirDesdeFavoritos(u)}
                                className="flex-1 sm:flex-initial bg-[#21242E] hover:bg-[#964B36] text-white text-xs font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl transition-colors"
                              >
                                Ver unidad
                              </button>
                            )}
                            <button
                              onClick={() => toggleFavorito(u)}
                              className="bg-[#F4F1EC] hover:bg-red-50 text-neutral-500 hover:text-red-700 border border-[#E5DED4] px-3 py-2.5 rounded-xl text-xs font-bold transition-colors"
                              title="Quitar de favoritos"
                            >
                              Quitar
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {unidadesFavoritas.length > 0 && (
                  <div className="p-4 sm:p-5 bg-white border-t border-[#E5DED4] shrink-0">
                    <button
                      onClick={cotizarFavoritosWhatsApp}
                      className="w-full bg-[#25D366] hover:bg-[#1DA851] text-white font-bold uppercase tracking-[0.14em] text-xs sm:text-sm py-4 rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
                    >
                      <ChatIcon /> Cotizar mis favoritos por WhatsApp
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MODAL DE VISTA FOTOGRÁFICA */}
          {vistaActiva && (
            <div
              className="fixed inset-0 bg-[#21242E]/92 z-[60] flex flex-col items-center justify-center p-4 sm:p-6 backdrop-blur-md animate-in fade-in duration-300"
              onClick={() => setVistaActiva(null)}
            >
              <div
                className="relative w-full max-w-4xl max-h-[92dvh] bg-white p-3 md:p-4 rounded-2xl shadow-2xl flex flex-col items-center animate-in zoom-in-95"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => setVistaActiva(null)}
                  className="absolute top-5 right-5 bg-white/95 text-[#21242E] w-10 h-10 text-2xl rounded-full flex items-center justify-center font-bold hover:bg-neutral-100 z-10 shadow-md transition-colors"
                  aria-label="Cerrar vista"
                >
                  &times;
                </button>
                <div className="w-full rounded-xl overflow-hidden bg-[#F9F7F5] flex items-center justify-center min-h-[260px]">
                  <img
                    src={FOTOS_VISTAS[vistaActiva]?.url}
                    alt={FOTOS_VISTAS[vistaActiva]?.titulo}
                    className="w-full max-h-[70vh] object-cover md:object-contain"
                  />
                </div>
                <div className="mt-4 text-center pb-2 w-full">
                  <h3 className="text-lg font-bold text-[#21242E] uppercase tracking-wider">
                    {FOTOS_VISTAS[vistaActiva]?.titulo}
                  </h3>
                  <span className="text-xs font-semibold text-neutral-500 uppercase tracking-widest mt-1 block">
                    Arienzo Living · Barbasquillo
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* MODAL DE PLANO ARQUITECTÓNICO */}
          {planoUrlActivo && (
            <div
              className="fixed inset-0 bg-[#21242E]/92 z-[60] flex flex-col items-center justify-center p-4 sm:p-6 backdrop-blur-md animate-in fade-in duration-300"
              onClick={() => setPlanoUrlActivo(null)}
            >
              <div
                className="relative w-full max-w-3xl max-h-[92dvh] bg-white p-3 md:p-5 rounded-2xl shadow-2xl flex flex-col items-center animate-in zoom-in-95"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => setPlanoUrlActivo(null)}
                  className="absolute top-5 right-5 bg-white/95 text-[#21242E] w-10 h-10 text-2xl rounded-full flex items-center justify-center font-bold hover:bg-neutral-100 z-10 shadow-md transition-colors"
                  aria-label="Cerrar plano"
                >
                  &times;
                </button>
                <div className="w-full rounded-xl overflow-hidden bg-[#F9F7F5] flex items-center justify-center min-h-[340px]">
                  <img
                    src={planoUrlActivo}
                    alt="Plano de Distribución"
                    className="w-full max-h-[72vh] object-contain mix-blend-multiply drop-shadow-md"
                  />
                </div>
                <div className="mt-4 text-center pb-2 w-full">
                  <h3 className="text-lg font-bold text-[#21242E] uppercase tracking-wider">
                    Plano Arquitectónico
                  </h3>
                  <span className="text-xs font-semibold text-neutral-500 uppercase tracking-widest mt-1 block">
                    Distribución Interna · Arienzo Living
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* MODAL UNIDAD SELECCIONADA */}
          {unidadSeleccionada && paso === 'mapa' && !vistaActiva && !planoUrlActivo && !mostrarFavoritos && (
            <div
              className="fixed inset-0 bg-[#21242E]/75 z-50 flex items-center justify-center p-4 sm:p-6 backdrop-blur-sm animate-in fade-in"
              onClick={() => setUnidadSeleccionada(null)}
            >
              <div
                className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden transform transition-transform animate-in zoom-in-95 mx-auto max-h-[92dvh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="bg-[#21242E] p-5 sm:p-6 relative flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold tracking-[0.2em] text-[#E8D9AD] uppercase border border-[#E8D9AD]/35 bg-[#E8D9AD]/10 px-2.5 py-1 rounded-md">
                        Unidad Disponible
                      </span>
                      {esUnidadSeleccionadaFavorita && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#21242E] bg-[#E8D9AD] px-2 py-1 rounded-md uppercase tracking-wider">
                          <HeartIcon filled className="w-3 h-3 text-[#964B36]" />
                          Favorito
                        </span>
                      )}
                    </div>
                    <h3 className="text-3xl font-bold text-white mt-2 tracking-tight">
                      Dpto. {unidadSeleccionada.id}
                    </h3>
                  </div>
                  <button
                    onClick={() => setUnidadSeleccionada(null)}
                    className="bg-white/15 text-white w-10 h-10 text-2xl rounded-full flex items-center justify-center font-bold hover:bg-white/25 transition-colors"
                    aria-label="Cerrar unidad"
                  >
                    &times;
                  </button>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="space-y-3.5 mb-5">
                    <div className="flex justify-between items-center pb-3 border-b border-neutral-100">
                      <span className="text-xs md:text-sm font-bold text-neutral-500 uppercase tracking-wider">Tipología</span>
                      <span className="font-bold text-[#21242E] text-base md:text-lg">{unidadSeleccionada.tipo}</span>
                    </div>

                    <div className="flex justify-between items-center pb-3 border-b border-neutral-100">
                      <span className="text-xs md:text-sm font-bold text-neutral-500 uppercase tracking-wider">Área Total</span>
                      <span className="font-bold text-[#21242E] text-base md:text-lg">{unidadSeleccionada.area} m²</span>
                    </div>

                    <div className="flex justify-between items-start pb-3 border-b border-neutral-100">
                      <div className="flex flex-col">
                        <span className="text-xs md:text-sm font-bold text-neutral-500 uppercase tracking-wider">Valor por m²</span>
                        <span className="text-xs text-[#964B36] font-semibold mt-0.5">Precio de lanzamiento</span>
                      </div>
                      <div className="text-right flex flex-col items-end">
                        <span className="font-bold text-[#21242E] text-base md:text-lg font-mono">
                          &#36;{calcularM2Lanzamiento.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                        <span className="text-xs text-neutral-500 mt-0.5">Sin anexos</span>
                      </div>
                    </div>

                    {/* 3 ACCIONES RÁPIDAS: PLANO · VISTA · FAVORITO */}
                    <div className="grid grid-cols-3 gap-2.5 pt-1">
                      <button
                        onClick={() => {
                          setPlanoUrlActivo(obtenerUrlPlano(unidadSeleccionada.area));
                          registrarAccion('VIO_PLANO_INTERNO', String(unidadSeleccionada.id), 'Abrió imagen del plano');
                        }}
                        className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border-2 border-[#E5DED4] bg-[#F9F7F5] hover:border-[#964B36] hover:bg-white transition-colors group"
                      >
                        <div className="text-[#964B36]"><PlanIcon /></div>
                        <span className="text-[11px] sm:text-xs font-bold text-[#21242E] uppercase tracking-wide group-hover:text-[#964B36] transition-colors">
                          Ver Plano
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          setVistaActiva(obtenerKeyVista(unidadSeleccionada));
                          registrarAccion('VIO_IMAGEN_VISTA', String(unidadSeleccionada.id), `Vio vista: ${unidadSeleccionada.vista}`);
                        }}
                        className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border-2 border-[#E5DED4] bg-[#F9F7F5] hover:border-[#964B36] hover:bg-white transition-colors group"
                      >
                        <div className="text-[#964B36]"><ViewIcon /></div>
                        <span className="text-[11px] sm:text-xs font-bold text-[#21242E] uppercase tracking-wide group-hover:text-[#964B36] transition-colors">
                          Ver Vista
                        </span>
                      </button>

                      <button
                        onClick={() => toggleFavorito(unidadSeleccionada)}
                        className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border-2 transition-all ${
                          esUnidadSeleccionadaFavorita
                            ? 'bg-[#964B36] border-[#964B36] text-white shadow-sm'
                            : 'border-[#E5DED4] bg-[#F9F7F5] text-[#21242E] hover:border-[#964B36] hover:bg-white'
                        }`}
                      >
                        <div className={esUnidadSeleccionadaFavorita ? 'text-[#E8D9AD]' : 'text-[#964B36]'}>
                          <HeartIcon filled={esUnidadSeleccionadaFavorita} />
                        </div>
                        <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wide">
                          {esUnidadSeleccionadaFavorita ? 'Guardado' : 'Favorito'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="bg-[#F9F7F5] p-4 sm:p-5 rounded-2xl border border-[#D1C292]/60 mb-5 flex justify-between items-center gap-3">
                    <div>
                      <span className="text-xs font-bold text-neutral-600 uppercase tracking-wider block mb-0.5">
                        Inversión Total
                      </span>
                      <span className="text-xs text-[#964B36] font-semibold">
                        {(unidadSeleccionada.tipo || '').includes('3 Dorm')
                          ? 'Incluye 2 parqueos y 1 bodega'
                          : 'Incluye 1 parqueo y 1 bodega'}
                      </span>
                    </div>
                    <span className="text-2xl md:text-[28px] font-extrabold text-[#21242E] tracking-tight shrink-0">
                      &#36;{unidadSeleccionada.precio?.toLocaleString('en-US') || 0}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <button
                      onClick={() => {
                        setPaso('formulario');
                        registrarAccion('ABRIO_FORMULARIO_RESERVA', String(unidadSeleccionada.id), 'Dio clic en botón de bloqueo web');
                      }}
                      className="w-full bg-[#964B36] text-white font-bold uppercase tracking-[0.14em] text-xs md:text-sm py-4 rounded-xl hover:bg-[#7d3e2c] transition-all shadow-md"
                    >
                      Bloquear Unidad Web (&#36;2,500)
                    </button>
                    <button
                      onClick={contactarAsesor}
                      className="w-full bg-white border-2 border-[#21242E] text-[#21242E] font-bold uppercase tracking-[0.14em] text-xs md:text-sm py-3.5 rounded-xl hover:bg-[#21242E] hover:text-white transition-all flex items-center justify-center gap-2"
                    >
                      <ChatIcon /> Cotizar con Asesor
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PASO 4: FORMULARIO DE RESERVA */}
          {paso === 'formulario' && (
            <div className="max-w-md w-full mx-auto bg-white p-7 md:p-9 rounded-3xl border border-[#E5DED4] shadow-xl animate-in slide-in-from-right-8 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1.5 bg-[#964B36]" />
              <button
                onClick={() => setPaso('mapa')}
                className="inline-flex items-center gap-2 bg-[#F9F7F5] border border-[#E5DED4] hover:border-[#964B36] text-[#21242E] hover:text-[#964B36] px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider mb-6 transition-all"
              >
                <ArrowLeftIcon />
                Volver al edificio
              </button>
              <h3 className="text-2xl md:text-3xl font-bold text-[#21242E] mb-2 tracking-tight">
                Registro de Inversión
              </h3>
              <p className="text-sm md:text-base text-neutral-600 mb-6">
                Completa tus datos para procesar el bloqueo del <strong>Dpto. {unidadSeleccionada.id}</strong>.
              </p>

              <form onSubmit={procesarReserva} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#21242E] uppercase tracking-wider mb-1.5">
                    Nombres Completos
                  </label>
                  <input
                    required
                    type="text"
                    autoComplete="name"
                    value={formData.nombres}
                    onChange={e => setFormData({ ...formData, nombres: e.target.value })}
                    className="w-full bg-[#F9F7F5] border border-neutral-300 rounded-xl p-4 text-base font-medium text-[#21242E] focus:outline-none focus:border-[#964B36] transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#21242E] uppercase tracking-wider mb-1.5">
                    Cédula / Pasaporte
                  </label>
                  <input
                    required
                    type="text"
                    value={formData.cedula}
                    onChange={e => setFormData({ ...formData, cedula: e.target.value })}
                    className="w-full bg-[#F9F7F5] border border-neutral-300 rounded-xl p-4 text-base font-medium text-[#21242E] focus:outline-none focus:border-[#964B36] transition-colors"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#21242E] uppercase tracking-wider mb-1.5">
                      WhatsApp
                    </label>
                    <input
                      required
                      type="tel"
                      autoComplete="tel"
                      value={formData.telefono}
                      onChange={e => setFormData({ ...formData, telefono: e.target.value.replace(/\D/g, '').slice(0, 15) })}
                      className="w-full bg-[#F9F7F5] border border-neutral-300 rounded-xl p-4 text-base font-medium text-[#21242E] focus:outline-none focus:border-[#964B36] transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#21242E] uppercase tracking-wider mb-1.5">
                      Correo
                    </label>
                    <input
                      required
                      type="email"
                      value={formData.email}
                      readOnly
                      className="w-full bg-neutral-100 border border-neutral-300 rounded-xl p-4 text-base font-medium text-neutral-500 cursor-not-allowed"
                    />
                  </div>
                </div>
                <div className="pt-5 mt-2 border-t border-neutral-100">
                  <button
                    type="submit"
                    disabled={cargandoReserva}
                    className="w-full bg-[#21242E] text-white font-bold uppercase tracking-[0.15em] text-sm py-4 rounded-xl hover:bg-[#964B36] transition-all shadow-md disabled:opacity-70 flex justify-center items-center"
                  >
                    {cargandoReserva ? <span className="animate-pulse">Procesando...</span> : 'Confirmar Reserva Oficial'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* PASO 5: ÉXITO */}
          {paso === 'exito' && (
            <div className="max-w-md w-full mx-auto bg-white p-8 md:p-11 rounded-3xl border border-[#E5DED4] shadow-2xl text-center animate-in zoom-in-95 duration-500 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1.5 bg-[#D1C292]" />
              <div className="w-20 h-20 bg-[#D1C292]/15 text-[#964B36] rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-[#21242E] mb-3 tracking-tight">
                ¡Solicitud Recibida!
              </h2>
              <p className="text-base text-neutral-600 mb-8 leading-relaxed">
                La solicitud de bloqueo para la <strong>Unidad {unidadSeleccionada.id}</strong> ha sido enviada con éxito a nuestro equipo comercial.
              </p>
              <div className="mb-6">
                <button
                  onClick={enviarNotificacionReservaWhatsApp}
                  className="w-full bg-[#25D366] hover:bg-[#1DA851] text-white font-bold uppercase tracking-[0.14em] text-sm py-4 rounded-xl transition-all shadow-md flex justify-center items-center gap-2"
                >
                  <ChatIcon /> Notificar por WhatsApp
                </button>
              </div>
              <button
                onClick={() => window.location.reload()}
                className="mt-2 text-xs md:text-sm font-bold text-neutral-500 hover:text-[#964B36] uppercase tracking-wider transition-colors"
              >
                Finalizar y volver al inicio
              </button>
            </div>
          )}
        </main>
      )}
    </div>
  );
}