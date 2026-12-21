'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

// Evita el desfase de 1 día en zona horaria Ecuador (UTC-5) al formatear fechas YYYY-MM-DD
const formatearFechaLocal = (fechaStr?: string | null) => {
  if (!fechaStr) return 'N/A';
  const soloFecha = String(fechaStr).split('T')[0];
  const partes = soloFecha.split('-');
  if (partes.length === 3) {
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }
  return new Date(fechaStr).toLocaleDateString('es-EC');
};

export default function FinanzasDashboardPage() {
  const [activeTab, setActiveTab] = useState<'resumen' | 'tesoreria' | 'presupuesto' | 'intercompania'>('resumen');
  
  const [mesProyeccion, setMesProyeccion] = useState('2026-12');
  const [cargando, setCargando] = useState(true);

  // ================= ESTADOS DE DATOS Y EDICIÓN =================
  const [editandoMovId, setEditandoMovId] = useState<string | null>(null);
  const [editandoPresupuestoId, setEditandoPresupuestoId] = useState<string | null>(null);
  const [editandoDeudaId, setEditandoDeudaId] = useState<string | null>(null);
  
  const [movimientos, setMovimientos] = useState<any[]>([]);
  const [inversionesPorHacer, setInversionesPorHacer] = useState<any[]>([]);
  const [unidadesVendidas, setUnidadesVendidas] = useState<any[]>([]);
  const [clientes, setClientes] = useState<any[]>([]);
  const [deudasSocios, setDeudasSocios] = useState<any[]>([]);
  
  const [saldoBancarioReal, setSaldoBancarioReal] = useState<string>(''); 
  const [guardandoSaldo, setGuardandoSaldo] = useState(false);

  // ================= FILTROS TESORERÍA =================
  const [filtroCategoria, setFiltroCategoria] = useState('Todas');
  const [filtroCuenta, setFiltroCuenta] = useState('Todas');
  const [filtroFactura, setFiltroFactura] = useState('Todos');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [busquedaMov, setBusquedaMov] = useState('');

  // ================= FILTROS PRESUPUESTO =================
  const [filtroPresCategoria, setFiltroPresCategoria] = useState('Todas');
  const [presFechaDesde, setPresFechaDesde] = useState('');
  const [presFechaHasta, setPresFechaHasta] = useState('');

  // ================= FILTROS INTERCOMPAÑÍA =================
  const [filtroAcreedor, setFiltroAcreedor] = useState('Todos');
  const [filtroEstadoDeuda, setFiltroEstadoDeuda] = useState('Todos');
  const [deudaFechaDesde, setDeudaFechaDesde] = useState('');
  const [deudaFechaHasta, setDeudaFechaHasta] = useState('');

  const [metricas, setMetricas] = useState({
    cajaSistema: 0,
    totalIngresosHistoricos: 0,
    ingresosTesoreria: 0,
    egresosTesoreria: 0,
    cobradoCRM: 0,
    porCobrarCRM: 0,
    presupuestoFuturo: 0,
    comisionesManualesIngresadas: 0,
    comisionesKonkeriGanadas: 0,  
    anticiposRealesKonkeri: 0,
    aportesEspeciePendientes: 0,
    totalClientesAbonadoReal: 0
  });

  // ================= FORMULARIOS =================
  const [movForm, setMovForm] = useState({
    fecha_transaccion: new Date().toISOString().split('T')[0],
    cuenta_bancaria: 'Cta. Arienzo S.A.S.',
    tipo: 'Ingreso',
    categoria: 'Aporte de Socios / Capital',
    descripcion: '',
    monto: '',
    estado_comprobante: 'Recibo Interno',
  });

  const [proyeccionForm, setProyeccionForm] = useState({
    categoria: 'Trámites y Permisos',
    detalle: '',
    monto_estimado: '',
    fecha_estimada: new Date().toISOString().split('T')[0]
  });

  const [deudaForm, setDeudaForm] = useState({
    fecha_registro: new Date().toISOString().split('T')[0],
    acreedor: 'Saúl Intriago (Socio)',
    concepto: '',
    monto: ''
  });

  // ================= CEREBRO FINANCIERO =================
  useEffect(() => {
    cargarDatos();
  }, [mesProyeccion]);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const { data: movs } = await supabase.from('finanzas_movimientos').select('*').order('fecha_transaccion', { ascending: false });
      const { data: pres } = await supabase.from('finanzas_presupuestos').select('*').order('fecha_estimada', { ascending: true });
      const { data: ventas } = await supabase.from('cotizaciones').select('*').eq('estado', 'Venta - En Cierre'); 
      const { data: clis } = await supabase.from('clientes').select('*');
      const { data: deudas } = await supabase.from('finanzas_deudas_intercompania').select('*').order('fecha_registro', { ascending: false });
      
      const { data: config } = await supabase.from('finanzas_configuracion').select('valor').eq('id', 'saldo_bancario_real').maybeSingle();

      if (config && config.valor) {
        setSaldoBancarioReal(config.valor);
      } else {
        setSaldoBancarioReal('0');
      }

      const movsData = movs || [];
      const presData = pres || [];
      const ventasData = ventas || [];
      const clisData = clis || [];
      const deudasData = deudas || [];

      setMovimientos(movsData);
      setInversionesPorHacer(presData);
      setUnidadesVendidas(ventasData);
      setClientes(clisData);
      setDeudasSocios(deudasData);

      let inTesoreria = 0;
      let outTesoreria = 0;
      let comisionesManualesIngresadas = 0;
      let antKonk = 0;
      let reservasManuales = 0;

      movsData.forEach(m => {
        const monto = Number(m.monto);
        if (m.tipo === 'Ingreso') {
          inTesoreria += monto;
          if (m.categoria.includes('Comisiones')) comisionesManualesIngresadas += monto;
          if (m.categoria.includes('Reserva')) reservasManuales += monto;
        }
        if (m.tipo === 'Egreso') {
          outTesoreria += monto;
          if (m.categoria.includes('Anticipo')) antKonk += monto;
        }
      });

      let cobradoCRM = 0;
      let porCobrarCRM = 0;
      let comisionesGanadasTotal = 0; 
      const limitePresupuesto = `${mesProyeccion}-31`;

      ventasData.forEach(v => {
        const valorNegocio = Number(v.precio_total || v.precio_final || 0);
        comisionesGanadasTotal += (valorNegocio * 0.04) * 0.70;

        if (v.cronograma_pagos && Array.isArray(v.cronograma_pagos)) {
          v.cronograma_pagos.forEach((cuota: any) => {
            const montoCuota = Number(cuota.amount || 0);
            if (cuota.pagado === true) {
              cobradoCRM += montoCuota;
            } else if (cuota.date && cuota.date <= limitePresupuesto) {
              porCobrarCRM += montoCuota;
            }
          });
        }
      });

      // Total ingresado: CRM (clientes) + Tesorería (manuales)
      const totalIngresosHistoricos = cobradoCRM + inTesoreria;
      const cajaSistema = totalIngresosHistoricos - outTesoreria;
      const totalClientesAbonadoReal = cobradoCRM + reservasManuales;

      const presupuestoFiltrado = presData.filter(p => !p.fecha_estimada || p.fecha_estimada <= limitePresupuesto);
      const presupuestoFuturo = presupuestoFiltrado.reduce((acc, curr) => acc + Number(curr.monto_estimado), 0);

      let sumAportesPendientes = 0;
      deudasData.forEach(d => {
        if (d.estado === 'Pendiente') sumAportesPendientes += Number(d.monto);
      });

      setMetricas({
        cajaSistema,
        totalIngresosHistoricos,
        ingresosTesoreria: inTesoreria,
        egresosTesoreria: outTesoreria,
        cobradoCRM,
        porCobrarCRM,
        presupuestoFuturo,
        comisionesManualesIngresadas,
        comisionesKonkeriGanadas: comisionesGanadasTotal,
        anticiposRealesKonkeri: antKonk,
        aportesEspeciePendientes: sumAportesPendientes,
        totalClientesAbonadoReal
      });

    } catch (error) {
      console.error("Error cargando finanzas:", error);
    } finally {
      setCargando(false);
    }
  };

  const guardarSaldoBancario = async () => {
    setGuardandoSaldo(true);
    try {
      const { error } = await supabase.from('finanzas_configuracion').upsert({ id: 'saldo_bancario_real', valor: saldoBancarioReal || '0' }, { onConflict: 'id' });
      if (error) throw error;
      alert('¡Saldo bancario guardado correctamente en la nube!');
      cargarDatos(); 
    } catch (err: any) { alert('Error al guardar el saldo: ' + (err.message || 'Fallo desconocido')); } finally { setGuardandoSaldo(false); }
  };

  const registrarMovimiento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movForm.monto) return alert("Ingrese un monto válido.");
    try {
      const datos = {
        fecha_transaccion: movForm.fecha_transaccion,
        entidad: movForm.cuenta_bancaria,
        tipo: movForm.tipo,
        categoria: movForm.categoria,
        descripcion: movForm.descripcion,
        monto: Number(movForm.monto),
        estado_facturacion: movForm.estado_comprobante
      };
      if (editandoMovId) {
        await supabase.from('finanzas_movimientos').update(datos).eq('id', editandoMovId);
        setEditandoMovId(null);
      } else {
        await supabase.from('finanzas_movimientos').insert([datos]);
      }
      setMovForm({ fecha_transaccion: new Date().toISOString().split('T')[0], cuenta_bancaria: 'Cta. Arienzo S.A.S.', tipo: 'Ingreso', categoria: 'Aporte de Socios / Capital', descripcion: '', monto: '', estado_comprobante: 'Recibo Interno' });
      cargarDatos();
    } catch (err) { alert("Error al guardar en el servidor."); }
  };

  const cargarParaEditarMov = (mov: any) => {
    setMovForm({ fecha_transaccion: mov.fecha_transaccion, cuenta_bancaria: mov.entidad, tipo: mov.tipo, categoria: mov.categoria, descripcion: mov.descripcion || '', monto: mov.monto.toString(), estado_comprobante: mov.estado_facturacion || 'Recibo Interno' });
    setEditandoMovId(mov.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelarEdicionMov = () => {
    setEditandoMovId(null);
    setMovForm({ fecha_transaccion: new Date().toISOString().split('T')[0], cuenta_bancaria: 'Cta. Arienzo S.A.S.', tipo: 'Ingreso', categoria: 'Aporte de Socios / Capital', descripcion: '', monto: '', estado_comprobante: 'Recibo Interno' });
  };

  const eliminarMovimiento = async (id: string) => {
    if (!window.confirm("¿Confirma la eliminación? Esto recalculará los saldos.")) return;
    await supabase.from('finanzas_movimientos').delete().eq('id', id);
    cargarDatos();
  };

  const registrarPresupuesto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proyeccionForm.monto_estimado) return alert("Ingrese un monto.");
    try {
      const datos = {
        categoria: proyeccionForm.categoria,
        detalle: proyeccionForm.detalle,
        monto_estimado: Number(proyeccionForm.monto_estimado),
        fecha_estimada: proyeccionForm.fecha_estimada
      };
      if (editandoPresupuestoId) {
        await supabase.from('finanzas_presupuestos').update(datos).eq('id', editandoPresupuestoId);
        setEditandoPresupuestoId(null);
      } else {
        await supabase.from('finanzas_presupuestos').insert([datos]);
      }
      setProyeccionForm({ categoria: 'Trámites y Permisos', detalle: '', monto_estimado: '', fecha_estimada: new Date().toISOString().split('T')[0] });
      cargarDatos();
    } catch (err) { alert("Error al guardar presupuesto."); }
  };

  const cargarParaEditarPresupuesto = (pres: any) => {
    setProyeccionForm({ categoria: pres.categoria, detalle: pres.detalle, monto_estimado: pres.monto_estimado.toString(), fecha_estimada: pres.fecha_estimada || '' });
    setEditandoPresupuestoId(pres.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelarEdicionPresupuesto = () => {
    setEditandoPresupuestoId(null);
    setProyeccionForm({ categoria: 'Trámites y Permisos', detalle: '', monto_estimado: '', fecha_estimada: new Date().toISOString().split('T')[0] });
  };

  const eliminarPresupuesto = async (id: string) => {
    if (!window.confirm("¿Eliminar este rubro del presupuesto?")) return;
    await supabase.from('finanzas_presupuestos').delete().eq('id', id);
    cargarDatos();
  };

  const registrarDeudaSocio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deudaForm.monto) return alert("Ingrese un monto.");
    try {
      const datos = {
        fecha_registro: deudaForm.fecha_registro,
        acreedor: deudaForm.acreedor,
        concepto: deudaForm.concepto,
        monto: Number(deudaForm.monto)
      };
      if (editandoDeudaId) {
        const { error } = await supabase.from('finanzas_deudas_intercompania').update(datos).eq('id', editandoDeudaId);
        if (error) throw error;
        setEditandoDeudaId(null);
      } else {
        const { error } = await supabase.from('finanzas_deudas_intercompania').insert([{ ...datos, estado: 'Pendiente' }]);
        if (error) throw error;
      }
      setDeudaForm({ fecha_registro: new Date().toISOString().split('T')[0], acreedor: 'Saúl Intriago (Socio)', concepto: '', monto: '' });
      cargarDatos();
    } catch (err: any) { alert("Error al guardar: " + (err.message || 'La tabla puede no existir o tener bloqueos de seguridad.')); }
  };

  const cargarParaEditarDeuda = (deuda: any) => {
    setDeudaForm({ fecha_registro: deuda.fecha_registro, acreedor: deuda.acreedor, concepto: deuda.concepto, monto: deuda.monto.toString() });
    setEditandoDeudaId(deuda.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelarEdicionDeuda = () => {
    setEditandoDeudaId(null);
    setDeudaForm({ fecha_registro: new Date().toISOString().split('T')[0], acreedor: 'Saúl Intriago (Socio)', concepto: '', monto: '' });
  };

  const saldarDeudaSocio = async (id: string) => {
    if (!window.confirm("¿Confirma que Arienzo ya pagó o reembolsó este valor?\n\nRecuerde registrar el EGRESO correspondiente en la pestaña de Tesorería.")) return;
    await supabase.from('finanzas_deudas_intercompania').update({ estado: 'Saldado' }).eq('id', id);
    cargarDatos();
  };

  const eliminarDeudaSocio = async (id: string) => {
    if (!window.confirm("¿Desea eliminar este registro permanentemente?")) return;
    await supabase.from('finanzas_deudas_intercompania').delete().eq('id', id);
    cargarDatos();
  };

  const handlePrint = () => {
    window.print();
  };

  // ================= FILTRADO TESORERÍA =================
  const limpiarFiltrosTesoreria = () => {
    setFiltroCategoria('Todas');
    setFiltroCuenta('Todas');
    setFiltroFactura('Todos');
    setFechaDesde('');
    setFechaHasta('');
    setBusquedaMov('');
  };

  const hayFiltrosTesoreria =
    filtroCategoria !== 'Todas' ||
    filtroCuenta !== 'Todas' ||
    filtroFactura !== 'Todos' ||
    Boolean(fechaDesde) ||
    Boolean(fechaHasta) ||
    Boolean(busquedaMov.trim());

  const movimientosFiltrados = movimientos.filter(mov => {
    if (filtroCategoria === 'Solo Ingresos' && mov.tipo !== 'Ingreso') return false;
    if (filtroCategoria === 'Solo Egresos' && mov.tipo !== 'Egreso') return false;
    if (
      filtroCategoria !== 'Todas' &&
      filtroCategoria !== 'Solo Ingresos' &&
      filtroCategoria !== 'Solo Egresos' &&
      !String(mov.categoria || '').includes(filtroCategoria)
    ) {
      return false;
    }

    if (filtroCuenta !== 'Todas' && mov.entidad !== filtroCuenta) return false;
    if (filtroFactura !== 'Todos' && (mov.estado_facturacion || 'Recibo Interno') !== filtroFactura) return false;

    const fechaMov = String(mov.fecha_transaccion || '').split('T')[0];
    if (fechaDesde && fechaMov < fechaDesde) return false;
    if (fechaHasta && fechaMov > fechaHasta) return false;

    if (busquedaMov.trim()) {
      const q = busquedaMov.trim().toLowerCase();
      const texto = `${mov.descripcion || ''} ${mov.categoria || ''} ${mov.entidad || ''}`.toLowerCase();
      if (!texto.includes(q)) return false;
    }

    return true;
  });

  const ingresosFiltrados = movimientosFiltrados.filter(m => m.tipo === 'Ingreso').reduce((acc, curr) => acc + Number(curr.monto), 0);
  const egresosFiltrados = movimientosFiltrados.filter(m => m.tipo === 'Egreso').reduce((acc, curr) => acc + Number(curr.monto), 0);
  const balanceFiltrado = ingresosFiltrados - egresosFiltrados;

  const exportarTesoreriaCSV = () => {
    if (movimientosFiltrados.length === 0) {
      alert('No hay movimientos para exportar con el filtro actual.');
      return;
    }
    const headers = ['Fecha', 'Cuenta', 'Tipo', 'Categoría', 'Detalle', 'Comprobante', 'Monto USD'];
    const filas = movimientosFiltrados.map(m => [
      formatearFechaLocal(m.fecha_transaccion),
      `"${String(m.entidad || '').replace(/"/g, '""')}"`,
      m.tipo,
      `"${String(m.categoria || '').replace(/"/g, '""')}"`,
      `"${String(m.descripcion || '').replace(/"/g, '""')}"`,
      `"${String(m.estado_facturacion || 'Recibo Interno').replace(/"/g, '""')}"`,
      m.tipo === 'Ingreso' ? Number(m.monto).toFixed(2) : (-Number(m.monto)).toFixed(2)
    ]);

    const csv = '\uFEFF' + [headers.join(','), ...filas.map(f => f.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const sufijoFecha = fechaDesde || fechaHasta ? `_${fechaDesde || 'inicio'}_a_${fechaHasta || 'hoy'}` : '';
    link.download = `arienzo_tesoreria${sufijoFecha}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // ================= FILTRADO PRESUPUESTOS =================
  const presupuestosFiltrados = inversionesPorHacer.filter(inv => {
    if (filtroPresCategoria !== 'Todas' && inv.categoria !== filtroPresCategoria) return false;
    const fechaInv = String(inv.fecha_estimada || '').split('T')[0];
    if (presFechaDesde && (!fechaInv || fechaInv < presFechaDesde)) return false;
    if (presFechaHasta && (!fechaInv || fechaInv > presFechaHasta)) return false;
    return true;
  });

  const totalPresupuestosFiltrado = presupuestosFiltrados.reduce((acc, curr) => acc + Number(curr.monto_estimado), 0);
  const totalPresupuestosGlobal = inversionesPorHacer.reduce((acc, curr) => acc + Number(curr.monto_estimado), 0);

  // ================= FILTRADO INTERCOMPAÑÍA =================
  const deudasFiltradas = deudasSocios.filter(d => {
    if (filtroAcreedor !== 'Todos' && d.acreedor !== filtroAcreedor) return false;
    if (filtroEstadoDeuda !== 'Todos' && d.estado !== filtroEstadoDeuda) return false;
    const fechaDeuda = String(d.fecha_registro || '').split('T')[0];
    if (deudaFechaDesde && fechaDeuda < deudaFechaDesde) return false;
    if (deudaFechaHasta && fechaDeuda > deudaFechaHasta) return false;
    return true;
  });

  const totalDeudasFiltrado = deudasFiltradas.reduce((acc, curr) => acc + Number(curr.monto), 0);

  if (cargando) return <div className="flex items-center justify-center min-h-screen"><div className="text-sm font-bold text-[#415364] uppercase tracking-widest animate-pulse">Estructurando Finanzas...</div></div>;

  const bancoReal = Number(saldoBancarioReal) || 0;
  
  // ================= LÓGICA DE AUDITORÍA DE CAJA =================
  // Diferencia = (Lo que hay en banco + Lo que se ha gastado) - (Todo lo que ha ingresado)
  const diferenciaConciliacion = (bancoReal + metricas.egresosTesoreria) - metricas.totalIngresosHistoricos;
  const brechaCobertura = bancoReal - metricas.totalClientesAbonadoReal;
  const netoIntercompania = metricas.comisionesKonkeriGanadas - metricas.anticiposRealesKonkeri + metricas.aportesEspeciePendientes;

  const etiquetaPeriodoTesoreria =
    fechaDesde || fechaHasta
      ? `${fechaDesde ? formatearFechaLocal(fechaDesde) : 'Inicio'} al ${fechaHasta ? formatearFechaLocal(fechaHasta) : 'Hoy'}`
      : 'Histórico Completo';

  return (
    <div className="min-h-screen bg-[#F9F7F5] p-4 md:p-8 font-sans text-[#415364] print:bg-white print:p-0">
      
      {/* 🎯 REPORTE PROFESIONAL PARA IMPRESIÓN (SOLO SE VE AL IMPRIMIR) */}
      <div className="hidden print:block text-black font-sans text-sm max-w-4xl mx-auto">
        <div className="border-b-2 border-black pb-4 mb-6 flex justify-between items-end">
          <div>
            <h1 className="text-2xl font-bold uppercase tracking-widest text-[#21242E]">ARIENZO S.A.S.</h1>
            <h2 className="text-lg font-medium text-gray-700">Reporte de Inteligencia Financiera</h2>
          </div>
          <div className="text-right text-xs text-gray-500">
            <p>Emitido el: {new Date().toLocaleDateString('es-EC')}</p>
            <p>Proyección hasta: {mesProyeccion}</p>
          </div>
        </div>

        <div className="mb-8">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gray-800 border-b border-gray-300 mb-3 pb-1">1. Posición de Liquidez Proyectada (Hasta {mesProyeccion})</h3>
          <table className="w-full text-left border-collapse text-sm">
            <tbody>
              <tr className="border-b border-gray-100">
                <td className="py-2.5 text-gray-600">Caja Real (En Banco Hoy)</td>
                <td className="py-2.5 text-right font-mono font-bold">${bancoReal.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
              </tr>
              <tr className="border-b border-gray-100">
                <td className="py-2.5 text-gray-600">(+) Por Cobrar CRM (Ventas en Firme)</td>
                <td className="py-2.5 text-right font-mono text-green-700">+${metricas.porCobrarCRM.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
              </tr>
              <tr className="border-b border-gray-100">
                <td className="py-2.5 text-gray-600">(-) Presupuestos Futuros (Obligaciones Programadas)</td>
                <td className="py-2.5 text-right font-mono text-red-700">-${metricas.presupuestoFuturo.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
              </tr>
              <tr className="bg-gray-100 font-bold border-b border-gray-300">
                <td className="py-3 px-2">Liquidez Proyectada</td>
                <td className="py-3 px-2 text-right font-mono text-lg">${(bancoReal + metricas.porCobrarCRM - metricas.presupuestoFuturo).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-800 border-b border-gray-300 mb-3 pb-1">2. Flujo Acumulado</h3>
            <table className="w-full text-left border-collapse text-sm">
              <tbody>
                <tr className="border-b border-gray-100">
                  <td className="py-2 text-gray-600">Total Capital Ingresado</td>
                  <td className="py-2 text-right font-mono font-bold text-green-700">${metricas.totalIngresosHistoricos.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="py-2 text-gray-600">Total Histórico Gastado</td>
                  <td className="py-2 text-right font-mono font-bold text-red-700">-${metricas.egresosTesoreria.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="py-2 text-gray-600">Saldo Neto Intercompañía</td>
                  <td className="py-2 text-right font-mono font-bold">${netoIntercompania.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-800 border-b border-gray-300 mb-3 pb-1">3. Cobertura a Clientes</h3>
            <table className="w-full text-left border-collapse text-sm">
              <tbody>
                <tr className="border-b border-gray-100">
                  <td className="py-2 text-gray-600">Total Abonado por Clientes</td>
                  <td className="py-2 text-right font-mono font-bold">${metricas.totalClientesAbonadoReal.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="py-2 text-gray-600">Caja Real (Respaldo en Banco)</td>
                  <td className="py-2 text-right font-mono font-bold">${bancoReal.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                </tr>
                <tr className="bg-gray-100 border-b border-gray-300">
                  <td className="py-2 px-2 font-bold">Brecha de Cobertura</td>
                  <td className="py-2 px-2 text-right font-mono font-bold">{brechaCobertura >= 0 ? '+' : '-'}${Math.abs(brechaCobertura).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="mb-8">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gray-800 border-b border-gray-300 mb-3 pb-1">4. Auditoría de Ventas Cerradas ({unidadesVendidas.length})</h3>
          <table className="w-full text-left text-sm border border-gray-300">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 border-b border-gray-300 text-xs text-gray-600">Unidad</th>
                <th className="p-2 border-b border-gray-300 text-xs text-gray-600">Inversionista</th>
                <th className="p-2 border-b border-gray-300 text-xs text-gray-600 text-right">Valor Negocio</th>
              </tr>
            </thead>
            <tbody>
              {unidadesVendidas.length > 0 ? (
                unidadesVendidas.map(v => {
                  const cliente = clientes.find(c => c.id === v.cliente_id);
                  return (
                    <tr key={`print-venta-${v.id}`} className="border-b border-gray-200">
                      <td className="p-2 font-bold text-gray-800">Dpto {v.unidad_numero || 'N/A'}</td>
                      <td className="p-2 text-gray-700">{cliente ? `${cliente.nombres} ${cliente.apellidos}` : 'N/A'}</td>
                      <td className="p-2 text-right font-mono font-bold text-gray-800">${Number(v.precio_total || v.precio_final || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                    </tr>
                  );
                })
              ) : (
                <tr><td colSpan={3} className="p-4 text-center text-gray-500 italic">No hay ventas registradas en CRM.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-gray-800 border-b border-gray-300 mb-3 pb-1">
            5. Detalle de Tesorería · {etiquetaPeriodoTesoreria} ({movimientosFiltrados.length} movs.)
          </h3>
          <table className="w-full text-left text-xs border border-gray-300">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 border-b border-gray-300">Fecha</th>
                <th className="p-2 border-b border-gray-300">Cuenta</th>
                <th className="p-2 border-b border-gray-300">Categoría / Detalle</th>
                <th className="p-2 border-b border-gray-300 text-right">Monto</th>
              </tr>
            </thead>
            <tbody>
              {movimientosFiltrados.length > 0 ? (
                movimientosFiltrados.map(mov => (
                  <tr key={`print-mov-${mov.id}`} className="border-b border-gray-200">
                    <td className="p-2 font-mono">{formatearFechaLocal(mov.fecha_transaccion)}</td>
                    <td className="p-2">{mov.entidad}</td>
                    <td className="p-2">
                      <strong>{mov.categoria}</strong>
                      {mov.descripcion ? ` · ${mov.descripcion}` : ''}
                    </td>
                    <td className="p-2 text-right font-mono font-bold">
                      {mov.tipo === 'Ingreso' ? '+' : '-'}${Number(mov.monto).toLocaleString('en-US', {minimumFractionDigits: 2})}
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={4} className="p-4 text-center text-gray-500 italic">Sin movimientos en el período seleccionado.</td></tr>
              )}
            </tbody>
            <tfoot>
              <tr className="bg-gray-100 font-bold">
                <td colSpan={3} className="p-2 text-right">Ingresos: +${ingresosFiltrados.toLocaleString('en-US', {minimumFractionDigits: 2})} | Egresos: -${egresosFiltrados.toLocaleString('en-US', {minimumFractionDigits: 2})} | Neto:</td>
                <td className="p-2 text-right font-mono">{balanceFiltrado >= 0 ? '+' : '-'}${Math.abs(balanceFiltrado).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* 🎯 TODO EL SISTEMA VISUAL NORMAL SE OCULTA AL IMPRIMIR (print:hidden) */}
      <div className="max-w-7xl mx-auto space-y-8 print:hidden">
        
        {/* CABECERA */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center border-b border-neutral-200 pb-6 gap-4">
          <div>
            <span className="text-[10px] font-bold tracking-widest text-[#B94A36] uppercase block">Módulo Financiero Integrado</span>
            <h1 className="text-3xl font-bold tracking-tight text-[#21242E] mt-1">Centro de Control de Capital</h1>
            
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={handlePrint} className="bg-white border border-neutral-300 text-[#415364] hover:bg-neutral-50 px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-colors shadow-sm flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
                Exportar Reporte PDF
              </button>
              {activeTab === 'tesoreria' && (
                <button onClick={exportarTesoreriaCSV} className="bg-emerald-700 text-white hover:bg-emerald-800 px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-colors shadow-sm flex items-center gap-2">
                  Exportar Excel / CSV ({movimientosFiltrados.length})
                </button>
              )}
            </div>
          </div>
          
          <div className="flex bg-white p-1.5 rounded-xl border border-neutral-200 shadow-sm gap-1 overflow-x-auto w-full lg:w-auto">
            <button onClick={() => setActiveTab('resumen')} className={`px-4 py-2.5 text-[11px] font-bold tracking-wider uppercase rounded-lg transition-all whitespace-nowrap ${activeTab === 'resumen' ? 'bg-[#21242E] text-white shadow-md' : 'text-[#415364]/70 hover:bg-neutral-50'}`}>Dashboard Gerencial</button>
            <button onClick={() => setActiveTab('tesoreria')} className={`px-4 py-2.5 text-[11px] font-bold tracking-wider uppercase rounded-lg transition-all whitespace-nowrap ${activeTab === 'tesoreria' ? 'bg-[#21242E] text-white shadow-md' : 'text-[#415364]/70 hover:bg-neutral-50'}`}>Tesorería y Caja</button>
            <button onClick={() => setActiveTab('presupuesto')} className={`px-4 py-2.5 text-[11px] font-bold tracking-wider uppercase rounded-lg transition-all whitespace-nowrap ${activeTab === 'presupuesto' ? 'bg-[#21242E] text-white shadow-md' : 'text-[#415364]/70 hover:bg-neutral-50'}`}>Presupuestos</button>
            <button onClick={() => setActiveTab('intercompania')} className={`px-4 py-2.5 text-[11px] font-bold tracking-wider uppercase rounded-lg transition-all whitespace-nowrap ${activeTab === 'intercompania' ? 'bg-[#21242E] text-white shadow-md' : 'text-[#415364]/70 hover:bg-neutral-50'}`}>Cuentas Intercompañía</button>
          </div>
        </div>

        {/* PESTAÑA 1: DASHBOARD GERENCIAL */}
        {activeTab === 'resumen' && (
          <div className="space-y-6 animate-in fade-in max-w-6xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-200 flex flex-col justify-center">
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block mb-2">Caja Real Hoy</span>
                <span className="text-3xl font-mono font-bold text-[#21242E]">${bancoReal.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
              </div>
              <div className="bg-sky-50/50 p-6 rounded-2xl border border-sky-100 flex flex-col justify-center">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-bold text-sky-800 uppercase tracking-widest block">(+) Por Cobrar CRM</span>
                </div>
                <span className="text-2xl font-mono font-bold text-sky-700">+${metricas.porCobrarCRM.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
              </div>
              <div className="bg-amber-50/50 p-6 rounded-2xl border border-amber-100 flex flex-col justify-center">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-bold text-amber-800 uppercase tracking-widest block">(-) Presupuestos Futuros</span>
                </div>
                <span className="text-2xl font-mono font-bold text-amber-700">-${metricas.presupuestoFuturo.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
              </div>
              <div className="bg-[#21242E] p-6 rounded-2xl shadow-md flex flex-col justify-center relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#D1C292] opacity-10 rounded-full blur-2xl -mr-10 -mt-10"></div>
                <div className="flex justify-between items-center mb-2 relative z-10">
                  <span className="text-[10px] font-bold text-[#D1C292] uppercase tracking-widest block">Liquidez Proyectada</span>
                  <input type="month" value={mesProyeccion} onChange={e => setMesProyeccion(e.target.value)} className="text-[9px] font-bold text-white border border-neutral-600 rounded p-1 outline-none bg-neutral-800" />
                </div>
                <span className="text-3xl font-mono font-bold text-white relative z-10">
                  ${(bancoReal + metricas.porCobrarCRM - metricas.presupuestoFuturo).toLocaleString('en-US', {minimumFractionDigits: 2})}
                </span>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 overflow-hidden">
              <div className="bg-neutral-50 p-4 border-b border-neutral-200 flex justify-between items-center">
                <h2 className="text-[11px] font-bold text-[#415364] uppercase tracking-widest">Auditoría: Ventas en Firme ({unidadesVendidas.length})</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-100 text-[9px] text-neutral-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Unidad</th>
                      <th className="px-4 py-3">Cliente Inversionista</th>
                      <th className="px-4 py-3 text-center">Estatus CRM</th>
                      <th className="px-4 py-3 text-right">Valor Total Negocio</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {unidadesVendidas.length > 0 ? (
                      unidadesVendidas.map(v => {
                        const cliente = clientes.find(c => c.id === v.cliente_id);
                        return (
                          <tr key={`venta-${v.id}`} className="hover:bg-neutral-50">
                            <td className="px-4 py-3 font-bold text-[#21242E]">Dpto {v.unidad_numero || 'N/A'}</td>
                            <td className="px-4 py-3 font-medium text-neutral-700">{cliente ? `${cliente.nombres} ${cliente.apellidos}` : 'Cliente no asignado'}</td>
                            <td className="px-4 py-3 text-center"><span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[9px] font-bold uppercase">{v.estado}</span></td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-sky-700">${Number(v.precio_total || v.precio_final || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr><td colSpan={4} className="py-6 text-center text-neutral-400 text-xs italic">No hay ventas registradas en estatus 'Venta - En Cierre'.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-6">
                <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 overflow-hidden flex flex-col justify-between h-full">
                  <div className="bg-neutral-50 p-4 border-b border-neutral-200"><h2 className="text-[11px] font-bold text-[#415364] uppercase tracking-widest">Balance Histórico Acumulado</h2></div>
                  <div className="p-6 space-y-4 flex-1 flex flex-col justify-center">
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100 flex justify-between items-center">
                      <div>
                        <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-widest block">Total Ingresos Históricos</span>
                        <span className="text-[9px] text-emerald-600">Todo el capital que ha entrado (Ventas + Aportes)</span>
                      </div>
                      <span className="text-xl font-mono font-bold text-emerald-700">+${metricas.totalIngresosHistoricos.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
                    </div>
                    <div className="p-4 rounded-xl bg-red-50 border border-red-100 flex justify-between items-center">
                      <div>
                        <span className="text-[10px] font-bold text-[#ea0029] uppercase tracking-widest block">Total Histórico Gastado</span>
                        <span className="text-[9px] text-[#ea0029]/70">Todo el capital utilizado (Obras, comisiones, etc)</span>
                      </div>
                      <span className="text-xl font-mono font-bold text-[#ea0029]">-${metricas.egresosTesoreria.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="md:col-span-1">
                <div className="bg-neutral-900 text-white p-6 rounded-2xl shadow-lg border border-neutral-800 h-full flex flex-col">
                  <span className="text-[10px] font-bold text-[#D1C292] uppercase tracking-widest block mb-4 border-b border-neutral-700 pb-3">Ratio de Cobertura Clientes</span>
                  <div className="flex-1 flex flex-col justify-center space-y-5">
                    <div>
                      <span className="text-[9px] text-neutral-400 uppercase tracking-wider block mb-1">Caja Real (En Banco Hoy)</span>
                      <span className="text-2xl font-mono font-bold text-white">${bancoReal.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-neutral-400 uppercase tracking-wider block mb-1">Total Abonado por Clientes</span>
                      <span className="text-2xl font-mono font-bold text-white">${metricas.totalClientesAbonadoReal.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
                    </div>
                  </div>
                  <div className="mt-6 pt-4 border-t border-neutral-700">
                    <span className="text-[9px] text-neutral-400 uppercase tracking-wider block mb-1">Brecha / Diferencia</span>
                    <span className={`text-xl font-mono font-bold ${brechaCobertura >= 0 ? 'text-emerald-400' : 'text-[#ea0029]'}`}>
                      {brechaCobertura >= 0 ? '+' : '-'}${Math.abs(brechaCobertura).toLocaleString('en-US', {minimumFractionDigits: 2})}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PESTAÑA 2: TESORERÍA */}
        {activeTab === 'tesoreria' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in">
            <div className="lg:col-span-1 space-y-6">
              
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-neutral-200">
                <h2 className="text-[11px] font-bold text-[#21242E] uppercase tracking-widest border-b border-neutral-100 pb-3 mb-4 flex justify-between items-center">
                  <span>Auditor de Caja</span><span>⚖️</span>
                </h2>
                <div className="space-y-4">
                  <div>
                    <label className="text-[9px] font-bold text-neutral-500 uppercase block mb-1">Saldo Real en Bancos Hoy:</label>
                    <div className="flex gap-2">
                      <input type="number" value={saldoBancarioReal} onChange={e => setSaldoBancarioReal(e.target.value)} className="w-full text-xl font-mono font-bold p-3 rounded-lg border border-neutral-300 bg-neutral-50 outline-none" placeholder="0.00" />
                      <button onClick={guardarSaldoBancario} disabled={guardandoSaldo} className="bg-[#21242E] text-white px-4 rounded-lg text-[10px] font-bold uppercase tracking-wider hover:bg-neutral-800 whitespace-nowrap transition-all">
                        {guardandoSaldo ? '...' : 'Guardar'}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 py-3 border-y border-neutral-100">
                    <div className="flex justify-between items-center text-[10px] text-neutral-500">
                      <span>(+) Saldo Real en Banco:</span>
                      <span className="font-mono">${bancoReal.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] text-neutral-500">
                      <span>(+) Total Gastado/Invertido:</span>
                      <span className="font-mono">${metricas.egresosTesoreria.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-bold text-neutral-600">
                      <span>(-) Total Ingresado (CRM + Extras):</span>
                      <span className="font-mono">-${metricas.totalIngresosHistoricos.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
                    </div>
                  </div>
                  
                  <div className={`p-4 rounded-xl border ${diferenciaConciliacion === 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
                    <span className="text-[9px] font-bold uppercase tracking-widest block mb-1 text-neutral-500">Diferencia a Justificar:</span>
                    <span className={`text-2xl font-mono font-bold ${diferenciaConciliacion === 0 ? 'text-emerald-600' : 'text-[#ea0029]'}`}>
                      {diferenciaConciliacion < 0 ? '-' : ''}${Math.abs(diferenciaConciliacion).toLocaleString('en-US', {minimumFractionDigits: 2})}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-sm border border-neutral-200">
                <div className="flex justify-between items-center border-b border-neutral-100 pb-3 mb-5">
                  <h2 className="text-[11px] font-bold text-[#21242E] uppercase tracking-widest">
                    {editandoMovId ? '✏️ Editando Movimiento' : 'Registrar Movimiento'}
                  </h2>
                  {editandoMovId && (
                    <button onClick={cancelarEdicionMov} className="text-[9px] font-bold text-red-600 uppercase underline">Cancelar</button>
                  )}
                </div>
                <form onSubmit={registrarMovimiento} className="space-y-4">
                  <div>
                    <label className="text-[9px] font-bold text-neutral-500 uppercase block mb-1">Fecha del Movimiento</label>
                    <input type="date" required value={movForm.fecha_transaccion} onChange={e => setMovForm({...movForm, fecha_transaccion: e.target.value})} className="w-full text-xs font-bold p-2.5 rounded-lg border border-neutral-200 bg-white outline-none" />
                  </div>
                  <div>
                    <label className="text-[9px] font-bold text-neutral-500 uppercase block mb-1">Cuenta Bancaria</label>
                    <select value={movForm.cuenta_bancaria} onChange={e => setMovForm({...movForm, cuenta_bancaria: e.target.value})} className="w-full text-xs font-bold p-2.5 rounded-lg border border-neutral-200 bg-white outline-none">
                      <option>Cta. Arienzo S.A.S.</option>
                      <option>Cta. Konkeri S.A.S.</option>
                      <option>Caja Chica (Efectivo)</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[9px] font-bold text-neutral-500 uppercase block mb-1">Tipo</label>
                      <select 
                        value={movForm.tipo} 
                        onChange={e => {
                          const nuevoTipo = e.target.value;
                          setMovForm({
                            ...movForm, 
                            tipo: nuevoTipo,
                            categoria: nuevoTipo === 'Ingreso' ? 'Aporte de Socios / Capital' : 'Costos Comerciales (Marketing, Renders)'
                          });
                        }} 
                        className="w-full text-xs font-bold p-2.5 rounded-lg border outline-none"
                      >
                        <option value="Ingreso">INGRESO (+)</option>
                        <option value="Egreso">EGRESO (-)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-neutral-500 uppercase block mb-1">Estado Factura</label>
                      <select value={movForm.estado_comprobante} onChange={e => setMovForm({...movForm, estado_comprobante: e.target.value})} className="w-full text-[10px] font-bold p-2.5 rounded-lg border outline-none">
                        <option>Recibo Interno</option>
                        <option>Facturado SRI</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-[9px] font-bold text-neutral-500 uppercase block mb-1">Categoría</label>
                    <select value={movForm.categoria} onChange={e => setMovForm({...movForm, categoria: e.target.value})} className="w-full text-xs font-medium p-2.5 rounded-lg border border-neutral-200 bg-white outline-none">
                      {movForm.tipo === 'Ingreso' ? (
                        <>
                          <option>Aporte de Socios / Capital</option>
                          <option>Reserva Manual (Sin contrato)</option>
                          {movForm.cuenta_bancaria === 'Cta. Konkeri S.A.S.' && <option>Cobro de Comisiones (Ventas)</option>}
                          <option>Saldo Inicial de Cuenta</option>
                        </>
                      ) : (
                        <>
                          <option>Costos Comerciales (Marketing, Renders)</option>
                          <option>Anticipo de Comisiones (Konkeri)</option>
                          <option>Inversión Obra / Permisos Municipales</option>
                          <option>Gastos Legales y Notariales</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] font-bold text-neutral-500 uppercase block mb-1">Detalle</label>
                    <input type="text" required value={movForm.descripcion} onChange={e => setMovForm({...movForm, descripcion: e.target.value})} className="w-full text-xs p-2.5 rounded-lg border outline-none" placeholder="Ej. Pago Municipio" />
                  </div>
                  <div>
                    <label className="text-[9px] font-bold text-neutral-500 uppercase block mb-1">Monto ($)</label>
                    <input type="number" step="0.01" required value={movForm.monto} onChange={e => setMovForm({...movForm, monto: e.target.value})} className="w-full text-xl font-mono font-bold p-2.5 rounded-lg border outline-none bg-white" placeholder="0.00" />
                  </div>
                  <button type="submit" className={`w-full text-white font-bold uppercase tracking-widest text-[10px] py-3.5 rounded-xl ${editandoMovId ? 'bg-amber-600' : 'bg-[#21242E]'}`}>
                    {editandoMovId ? 'Actualizar Movimiento' : 'Guardar en Libro'}
                  </button>
                </form>
              </div>
            </div>
            
            <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-neutral-200 flex flex-col">
               <div className="border-b border-neutral-100 pb-4 mb-4 space-y-3">
                 <div className="flex justify-between items-center flex-wrap gap-2">
                   <h2 className="text-[11px] font-bold text-[#415364] uppercase tracking-widest">
                     Libro de Entradas y Salidas ({movimientosFiltrados.length})
                   </h2>
                   <div className="flex items-center gap-2">
                     {hayFiltrosTesoreria && (
                       <button
                         onClick={limpiarFiltrosTesoreria}
                         className="text-[10px] font-bold text-[#ea0029] hover:underline uppercase tracking-wider"
                       >
                         Limpiar filtros
                       </button>
                     )}
                     <button
                       onClick={exportarTesoreriaCSV}
                       className="text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 px-2.5 py-1.5 rounded-lg uppercase tracking-wider transition-colors"
                     >
                       Exportar CSV
                     </button>
                   </div>
                 </div>

                 {/* BARRA DE FILTROS: FECHAS + CATEGORÍA + CUENTA + SRI + BÚSQUEDA */}
                 <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-2 bg-neutral-50 p-3 rounded-xl border border-neutral-200/70">
                   <div className="md:col-span-1">
                     <label className="text-[8px] font-bold text-neutral-400 uppercase block mb-0.5">Desde</label>
                     <input
                       type="date"
                       value={fechaDesde}
                       onChange={(e) => setFechaDesde(e.target.value)}
                       className="w-full text-[10px] font-bold text-neutral-700 border border-neutral-300 rounded p-1.5 bg-white outline-none"
                     />
                   </div>
                   <div className="md:col-span-1">
                     <label className="text-[8px] font-bold text-neutral-400 uppercase block mb-0.5">Hasta</label>
                     <input
                       type="date"
                       value={fechaHasta}
                       onChange={(e) => setFechaHasta(e.target.value)}
                       className="w-full text-[10px] font-bold text-neutral-700 border border-neutral-300 rounded p-1.5 bg-white outline-none"
                     />
                   </div>
                   <div className="md:col-span-2">
                     <label className="text-[8px] font-bold text-neutral-400 uppercase block mb-0.5">Tipo / Categoría</label>
                     <select 
                       value={filtroCategoria} 
                       onChange={(e) => setFiltroCategoria(e.target.value)} 
                       className="w-full text-[10px] font-bold text-neutral-700 border border-neutral-300 rounded p-1.5 outline-none bg-white cursor-pointer"
                     >
                       <option value="Todas">Todas las categorías</option>
                       <option value="Solo Ingresos">Solo Ingresos (+)</option>
                       <option value="Solo Egresos">Solo Egresos (-)</option>
                       <option value="Aporte">Aporte de Socios / Capital</option>
                       <option value="Reserva">Reservas Manuales</option>
                       <option value="Marketing">Marketing y Renders</option>
                       <option value="Legales">Legales y Notariales</option>
                       <option value="Obra">Obra y Permisos</option>
                       <option value="Anticipo">Anticipos de Comisiones</option>
                     </select>
                   </div>
                   <div className="md:col-span-1">
                     <label className="text-[8px] font-bold text-neutral-400 uppercase block mb-0.5">Cuenta</label>
                     <select
                       value={filtroCuenta}
                       onChange={(e) => setFiltroCuenta(e.target.value)}
                       className="w-full text-[10px] font-bold text-neutral-700 border border-neutral-300 rounded p-1.5 outline-none bg-white cursor-pointer"
                     >
                       <option value="Todas">Todas</option>
                       <option value="Cta. Arienzo S.A.S.">Arienzo S.A.S.</option>
                       <option value="Cta. Konkeri S.A.S.">Konkeri S.A.S.</option>
                       <option value="Caja Chica (Efectivo)">Caja Chica</option>
                     </select>
                   </div>
                   <div className="md:col-span-1">
                     <label className="text-[8px] font-bold text-neutral-400 uppercase block mb-0.5">Comprobante</label>
                     <select
                       value={filtroFactura}
                       onChange={(e) => setFiltroFactura(e.target.value)}
                       className="w-full text-[10px] font-bold text-neutral-700 border border-neutral-300 rounded p-1.5 outline-none bg-white cursor-pointer"
                     >
                       <option value="Todos">Todos</option>
                       <option value="Facturado SRI">Facturado SRI</option>
                       <option value="Recibo Interno">Recibo Interno</option>
                     </select>
                   </div>
                   <div className="sm:col-span-2 md:col-span-6">
                     <input
                       type="text"
                       value={busquedaMov}
                       onChange={(e) => setBusquedaMov(e.target.value)}
                       placeholder="Buscar por detalle, proveedor o concepto..."
                       className="w-full text-[11px] text-neutral-700 border border-neutral-300 rounded-lg px-3 py-1.5 bg-white outline-none focus:border-[#21242E]"
                     />
                   </div>
                 </div>
               </div>
               
               <div className="overflow-auto custom-scrollbar flex-1 -mx-2 px-2 min-h-[300px]">
                 <table className="w-full text-left text-[11px] whitespace-nowrap">
                   <thead>
                     <tr className="border-b border-neutral-200 text-neutral-400 uppercase tracking-wider">
                       <th className="py-3 px-2 font-semibold">Fecha</th>
                       <th className="py-3 px-2 font-semibold">Cuenta</th>
                       <th className="py-3 px-2 font-semibold">Categoría / Detalle</th>
                       <th className="py-3 px-2 font-semibold text-right">Monto</th>
                       <th className="py-3 px-2 font-semibold text-center">Acciones</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-neutral-100">
                     {movimientosFiltrados.length > 0 ? (
                       movimientosFiltrados.map(mov => (
                         <tr key={`mov-${mov.id}`} className="hover:bg-neutral-50 group">
                           <td className="py-3 px-2 font-mono text-neutral-500">{formatearFechaLocal(mov.fecha_transaccion)}</td>
                           <td className="py-3 px-2">
                             <span className="font-bold text-[#415364] text-[10px] block">{mov.entidad}</span>
                             <span className={`text-[8px] font-bold uppercase px-1.5 py-0.5 rounded ${mov.estado_facturacion === 'Facturado SRI' ? 'bg-sky-50 text-sky-700' : 'bg-neutral-100 text-neutral-500'}`}>
                               {mov.estado_facturacion || 'Recibo Interno'}
                             </span>
                           </td>
                           <td className="py-3 px-2">
                             <p className="font-bold text-[#21242E]">{mov.categoria}</p>
                             <p className="text-[9px] text-neutral-500 truncate max-w-[220px]" title={mov.descripcion}>{mov.descripcion}</p>
                           </td>
                           <td className={`py-3 px-2 text-right font-mono font-bold ${mov.tipo === 'Ingreso' ? 'text-emerald-600' : 'text-[#ea0029]'}`}>
                             {mov.tipo === 'Ingreso' ? '+' : '-'}${Number(mov.monto).toLocaleString('en-US', {minimumFractionDigits: 2})}
                           </td>
                           <td className="py-3 px-2 text-center opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                             <div className="flex justify-center gap-3">
                               <button onClick={() => cargarParaEditarMov(mov)} className="text-neutral-400 hover:text-[#415364]" title="Editar">✏️</button>
                               <button onClick={() => eliminarMovimiento(mov.id)} className="text-neutral-400 hover:text-[#ea0029]" title="Eliminar">🗑️</button>
                             </div>
                           </td>
                         </tr>
                       ))
                     ) : (
                       <tr><td colSpan={5} className="py-6 text-center text-neutral-400 text-xs italic">No hay registros para este filtro.</td></tr>
                     )}
                   </tbody>
                 </table>
               </div>
               
               <div className="mt-4 pt-4 border-t border-neutral-200 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-emerald-50 rounded-lg p-3 text-right">
                    <span className="text-[9px] font-bold text-emerald-800 uppercase tracking-widest block mb-1">Ingresos (Filtrados)</span>
                    <span className="text-base font-mono font-bold text-emerald-700">+${ingresosFiltrados.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
                  </div>
                  <div className="bg-red-50 rounded-lg p-3 text-right">
                    <span className="text-[9px] font-bold text-[#ea0029] uppercase tracking-widest block mb-1">Egresos (Filtrados)</span>
                    <span className="text-base font-mono font-bold text-[#ea0029]">-${egresosFiltrados.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
                  </div>
                  <div className="bg-neutral-100 rounded-lg p-3 text-right border border-neutral-200">
                    <span className="text-[9px] font-bold text-neutral-600 uppercase tracking-widest block mb-1">Neto del Filtro</span>
                    <span className={`text-base font-mono font-bold ${balanceFiltrado >= 0 ? 'text-[#21242E]' : 'text-[#ea0029]'}`}>
                      {balanceFiltrado >= 0 ? '+' : '-'}${Math.abs(balanceFiltrado).toLocaleString('en-US', {minimumFractionDigits: 2})}
                    </span>
                  </div>
               </div>
            </div>
          </div>
        )}

        {/* PESTAÑA 3: PRESUPUESTO */}
        {activeTab === 'presupuesto' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in">
            <div className="lg:col-span-1 bg-white rounded-2xl p-6 shadow-sm border border-neutral-200 h-fit sticky top-6">
              <div className="flex justify-between items-center border-b border-neutral-100 pb-3 mb-5">
                <h2 className="text-[11px] font-bold text-[#21242E] uppercase tracking-widest">
                  {editandoPresupuestoId ? '✏️ Editando Presupuesto' : 'Planificar Obligación'}
                </h2>
                {editandoPresupuestoId && (
                  <button onClick={cancelarEdicionPresupuesto} className="text-[9px] font-bold text-red-600 uppercase underline">Cancelar</button>
                )}
              </div>
              <form onSubmit={registrarPresupuesto} className="space-y-4">
                <div>
                  <label className="text-[9px] font-bold text-neutral-500 uppercase block mb-1">Categoría</label>
                  <select value={proyeccionForm.categoria} onChange={e => setProyeccionForm({...proyeccionForm, categoria: e.target.value})} className="w-full text-xs font-bold p-2.5 rounded-lg border outline-none">
                    <option>Trámites y Permisos</option>
                    <option>Costos de Obra</option>
                    <option>Marketing y Ventas</option>
                    <option>Gastos Legales y Notariales</option>
                  </select>
                </div>
                <div>
                  <label className="text-[9px] font-bold text-neutral-500 uppercase block mb-1">Detalle</label>
                  <input type="text" required value={proyeccionForm.detalle} onChange={e => setProyeccionForm({...proyeccionForm, detalle: e.target.value})} className="w-full text-xs p-2.5 rounded-lg border outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] font-bold text-neutral-500 uppercase block mb-1">Monto ($)</label>
                    <input type="number" step="0.01" required value={proyeccionForm.monto_estimado} onChange={e => setProyeccionForm({...proyeccionForm, monto_estimado: e.target.value})} className="w-full text-sm font-mono font-bold p-2.5 rounded-lg border outline-none" />
                  </div>
                  <div>
                    <label className="text-[9px] font-bold text-neutral-500 uppercase block mb-1">Día Exacto</label>
                    <input type="date" required value={proyeccionForm.fecha_estimada} onChange={e => setProyeccionForm({...proyeccionForm, fecha_estimada: e.target.value})} className="w-full text-[11px] font-bold p-2.5 rounded-lg border outline-none" />
                  </div>
                </div>
                <button type="submit" className={`w-full text-white font-bold uppercase text-[10px] py-3.5 rounded-xl ${editandoPresupuestoId ? 'bg-amber-600' : 'bg-[#B94A36]'}`}>
                  {editandoPresupuestoId ? 'Actualizar Rubro' : 'Agregar al Presupuesto'}
                </button>
              </form>
            </div>
            
            <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-neutral-200 flex flex-col">
               <div className="border-b border-neutral-100 pb-4 mb-4 space-y-3">
                 <div className="flex justify-between items-center">
                   <h2 className="text-[11px] font-bold text-[#415364] uppercase tracking-widest">
                     Presupuesto Registrado ({presupuestosFiltrados.length})
                   </h2>
                   {(filtroPresCategoria !== 'Todas' || presFechaDesde || presFechaHasta) && (
                     <button
                       onClick={() => { setFiltroPresCategoria('Todas'); setPresFechaDesde(''); setPresFechaHasta(''); }}
                       className="text-[10px] font-bold text-[#ea0029] hover:underline uppercase tracking-wider"
                     >
                       Limpiar filtros
                     </button>
                   )}
                 </div>

                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-neutral-50 p-3 rounded-xl border border-neutral-200/70">
                   <div>
                     <label className="text-[8px] font-bold text-neutral-400 uppercase block mb-0.5">Desde</label>
                     <input type="date" value={presFechaDesde} onChange={e => setPresFechaDesde(e.target.value)} className="w-full text-[10px] font-bold text-neutral-700 border border-neutral-300 rounded p-1.5 bg-white outline-none" />
                   </div>
                   <div>
                     <label className="text-[8px] font-bold text-neutral-400 uppercase block mb-0.5">Hasta</label>
                     <input type="date" value={presFechaHasta} onChange={e => setPresFechaHasta(e.target.value)} className="w-full text-[10px] font-bold text-neutral-700 border border-neutral-300 rounded p-1.5 bg-white outline-none" />
                   </div>
                   <div>
                     <label className="text-[8px] font-bold text-neutral-400 uppercase block mb-0.5">Categoría</label>
                     <select value={filtroPresCategoria} onChange={e => setFiltroPresCategoria(e.target.value)} className="w-full text-[10px] font-bold text-neutral-700 border border-neutral-300 rounded p-1.5 bg-white outline-none cursor-pointer">
                       <option value="Todas">Todas</option>
                       <option>Trámites y Permisos</option>
                       <option>Costos de Obra</option>
                       <option>Marketing y Ventas</option>
                       <option>Gastos Legales y Notariales</option>
                     </select>
                   </div>
                 </div>
               </div>

               <div className="overflow-auto custom-scrollbar flex-1 -mx-2 px-2">
                 <table className="w-full text-left text-[11px] whitespace-nowrap">
                   <thead>
                     <tr className="border-b border-neutral-200 text-neutral-400 uppercase tracking-wider">
                       <th className="py-3 px-2 font-semibold">Detalle y Categoría</th>
                       <th className="py-3 px-2 font-semibold text-center">Fecha Exacta</th>
                       <th className="py-3 px-2 font-semibold text-right">Valor</th>
                       <th className="py-3 px-2 font-semibold text-center">Acciones</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-neutral-100">
                     {presupuestosFiltrados.length > 0 ? (
                       presupuestosFiltrados.map(inv => (
                         <tr key={`pres-${inv.id}`} className="hover:bg-neutral-50 group">
                           <td className="py-4 px-2"><p className="font-bold text-[#21242E]">{inv.detalle}</p><p className="text-[9px] text-neutral-500 uppercase">{inv.categoria}</p></td>
                           <td className="py-4 px-2 text-center text-neutral-500 font-medium font-mono">
                             {formatearFechaLocal(inv.fecha_estimada)}
                           </td>
                           <td className="py-4 px-2 text-right font-mono font-bold text-[#B94A36]">${Number(inv.monto_estimado).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                           <td className="py-4 px-2 text-center opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                             <div className="flex justify-center gap-3">
                               <button onClick={() => cargarParaEditarPresupuesto(inv)} className="text-neutral-400 hover:text-[#415364]" title="Editar">✏️</button>
                               <button onClick={() => eliminarPresupuesto(inv.id)} className="text-neutral-400 hover:text-[#ea0029]" title="Eliminar">🗑️</button>
                             </div>
                           </td>
                         </tr>
                       ))
                     ) : (
                       <tr><td colSpan={4} className="py-6 text-center text-neutral-400 text-xs italic">No hay obligaciones para este filtro.</td></tr>
                     )}
                   </tbody>
                 </table>
               </div>
               
               <div className="mt-4 pt-4 border-t border-neutral-200 flex flex-wrap justify-end gap-3">
                  {(filtroPresCategoria !== 'Todas' || presFechaDesde || presFechaHasta) && (
                    <div className="bg-neutral-100 rounded-lg p-3 text-right min-w-[180px]">
                      <span className="text-[9px] font-bold text-neutral-600 uppercase tracking-widest block mb-1">Total Filtrado</span>
                      <span className="text-lg font-mono font-bold text-[#21242E]">
                        ${totalPresupuestosFiltrado.toLocaleString('en-US', {minimumFractionDigits: 2})}
                      </span>
                    </div>
                  )}
                  <div className="bg-amber-50 rounded-lg p-3 text-right min-w-[200px]">
                    <span className="text-[9px] font-bold text-amber-800 uppercase tracking-widest block mb-1">Total Presupuestado Global</span>
                    <span className="text-lg font-mono font-bold text-amber-700">
                      ${totalPresupuestosGlobal.toLocaleString('en-US', {minimumFractionDigits: 2})}
                    </span>
                  </div>
               </div>
            </div>
          </div>
        )}

        {/* PESTAÑA 4: INTERCOMPAÑÍA */}
        {activeTab === 'intercompania' && (
          <div className="space-y-8 animate-in fade-in max-w-6xl mx-auto">
            
            <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm mb-6">
              <h2 className="text-xs font-bold text-[#21242E] uppercase tracking-widest mb-2">Comisiones Konkeri (Política 4% - 70% a la Firma)</h2>
              <p className="text-[10px] text-neutral-500">El sistema lee automáticamente todas las ventas cerradas en CRM, calcula la comisión de Konkeri, y resta el efectivo que ya has retirado de la caja como anticipo de comisiones.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm flex flex-col justify-center border-l-4 border-l-sky-500">
                <span className="text-[9px] font-bold text-sky-800 uppercase tracking-widest block mb-1">1. Comisiones Ganadas</span>
                <span className="text-2xl font-mono font-bold text-sky-700">${metricas.comisionesKonkeriGanadas.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
                <p className="text-[8px] text-neutral-400 mt-1 uppercase">Calculado Automático (CRM)</p>
              </div>
              <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm flex flex-col justify-center">
                <span className="text-[9px] font-bold text-neutral-400 uppercase tracking-widest block mb-1">2. (-) Anticipos Girados</span>
                <span className="text-2xl font-mono font-bold text-[#ea0029]">-${metricas.anticiposRealesKonkeri.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
                <p className="text-[8px] text-neutral-400 mt-1 uppercase">Egresos en Tesorería</p>
              </div>
              <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm flex flex-col justify-center">
                <span className="text-[9px] font-bold text-neutral-400 uppercase tracking-widest block mb-1">3. (+) Aportes de Bolsillo</span>
                <span className="text-2xl font-mono font-bold text-[#415364]">${metricas.aportesEspeciePendientes.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
                <p className="text-[8px] text-neutral-400 mt-1 uppercase">Gastos sin caja Arienzo</p>
              </div>
              <div className="bg-[#21242E] p-5 rounded-xl shadow-md flex flex-col justify-center">
                <span className="text-[9px] font-bold text-[#D1C292] uppercase tracking-widest block mb-1">Total Arienzo Debe (1 - 2 + 3)</span>
                <span className="text-2xl font-mono font-bold text-white">${netoIntercompania.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1 bg-white rounded-2xl p-6 shadow-sm border border-neutral-200 h-fit sticky top-6">
                <div className="flex justify-between items-center border-b border-neutral-100 pb-3 mb-5">
                  <h2 className="text-[11px] font-bold text-[#21242E] uppercase tracking-widest">
                    {editandoDeudaId ? '✏️ Editando Deuda' : 'Registrar Aporte/Trabajo'}
                  </h2>
                  {editandoDeudaId && (
                    <button onClick={cancelarEdicionDeuda} className="text-[9px] font-bold text-red-600 uppercase underline">Cancelar</button>
                  )}
                </div>
                <form onSubmit={registrarDeudaSocio} className="space-y-4">
                  <div>
                    <label className="text-[9px] font-bold text-neutral-500 uppercase block mb-1">Fecha</label>
                    <input type="date" required value={deudaForm.fecha_registro} onChange={e => setDeudaForm({...deudaForm, fecha_registro: e.target.value})} className="w-full text-xs font-bold p-2.5 rounded-lg border outline-none" />
                  </div>
                  <div>
                    <label className="text-[9px] font-bold text-neutral-500 uppercase block mb-1">¿Quién lo pagó / ejecutó?</label>
                    <select value={deudaForm.acreedor} onChange={e => setDeudaForm({...deudaForm, acreedor: e.target.value})} className="w-full text-xs font-bold p-2.5 rounded-lg border outline-none">
                      <option>Saúl Intriago (Socio)</option>
                      <option>Debbi (Socia)</option>
                      <option>Konkeri S.A.S.</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] font-bold text-neutral-500 uppercase block mb-1">Concepto del Trabajo o Gasto</label>
                    <input type="text" required value={deudaForm.concepto} onChange={e => setDeudaForm({...deudaForm, concepto: e.target.value})} placeholder="Ej: Pago Notaría, Renders..." className="w-full text-xs p-2.5 rounded-lg border outline-none" />
                  </div>
                  <div>
                    <label className="text-[9px] font-bold text-neutral-500 uppercase block mb-1">Valorización ($)</label>
                    <input type="number" step="0.01" required value={deudaForm.monto} onChange={e => setDeudaForm({...deudaForm, monto: e.target.value})} className="w-full text-sm font-mono font-bold p-2.5 rounded-lg border outline-none" placeholder="0.00" />
                  </div>
                  <button type="submit" className={`w-full text-white font-bold uppercase tracking-widest text-[10px] py-3.5 rounded-xl transition-colors ${editandoDeudaId ? 'bg-amber-600' : 'bg-sky-700 hover:bg-sky-800'}`}>
                    {editandoDeudaId ? 'Actualizar Registro' : 'Registrar Cta. Por Pagar'}
                  </button>
                </form>
              </div>
              
              <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-neutral-200 flex flex-col">
                 <div className="border-b border-neutral-100 pb-4 mb-4 space-y-3">
                   <div className="flex justify-between items-center">
                     <h2 className="text-[11px] font-bold text-[#415364] uppercase tracking-widest">
                       Cuentas por Pagar ({deudasFiltradas.length})
                     </h2>
                     {(filtroAcreedor !== 'Todos' || filtroEstadoDeuda !== 'Todos' || deudaFechaDesde || deudaFechaHasta) && (
                       <button
                         onClick={() => { setFiltroAcreedor('Todos'); setFiltroEstadoDeuda('Todos'); setDeudaFechaDesde(''); setDeudaFechaHasta(''); }}
                         className="text-[10px] font-bold text-[#ea0029] hover:underline uppercase tracking-wider"
                       >
                         Limpiar filtros
                       </button>
                     )}
                   </div>

                   <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 bg-neutral-50 p-3 rounded-xl border border-neutral-200/70">
                     <div>
                       <label className="text-[8px] font-bold text-neutral-400 uppercase block mb-0.5">Desde</label>
                       <input type="date" value={deudaFechaDesde} onChange={e => setDeudaFechaDesde(e.target.value)} className="w-full text-[10px] font-bold text-neutral-700 border border-neutral-300 rounded p-1.5 bg-white outline-none" />
                     </div>
                     <div>
                       <label className="text-[8px] font-bold text-neutral-400 uppercase block mb-0.5">Hasta</label>
                       <input type="date" value={deudaFechaHasta} onChange={e => setDeudaFechaHasta(e.target.value)} className="w-full text-[10px] font-bold text-neutral-700 border border-neutral-300 rounded p-1.5 bg-white outline-none" />
                     </div>
                     <div>
                       <label className="text-[8px] font-bold text-neutral-400 uppercase block mb-0.5">Acreedor</label>
                       <select value={filtroAcreedor} onChange={e => setFiltroAcreedor(e.target.value)} className="w-full text-[10px] font-bold text-neutral-700 border border-neutral-300 rounded p-1.5 bg-white outline-none cursor-pointer">
                         <option value="Todos">Todos</option>
                         <option>Saúl Intriago (Socio)</option>
                         <option>Debbi (Socia)</option>
                         <option>Konkeri S.A.S.</option>
                       </select>
                     </div>
                     <div>
                       <label className="text-[8px] font-bold text-neutral-400 uppercase block mb-0.5">Estado</label>
                       <select value={filtroEstadoDeuda} onChange={e => setFiltroEstadoDeuda(e.target.value)} className="w-full text-[10px] font-bold text-neutral-700 border border-neutral-300 rounded p-1.5 bg-white outline-none cursor-pointer">
                         <option value="Todos">Todos</option>
                         <option value="Pendiente">Deuda (Pendiente)</option>
                         <option value="Saldado">Saldado</option>
                       </select>
                     </div>
                   </div>
                 </div>

                 <div className="overflow-auto custom-scrollbar flex-1 -mx-2 px-2">
                   <table className="w-full text-left text-[11px] whitespace-nowrap">
                     <thead>
                       <tr className="border-b border-neutral-200 text-neutral-400 uppercase tracking-wider">
                         <th className="py-3 px-2 font-semibold">Fecha / Acreedor</th>
                         <th className="py-3 px-2 font-semibold">Concepto Registrado</th>
                         <th className="py-3 px-2 font-semibold text-center">Estado</th>
                         <th className="py-3 px-2 font-semibold text-right">Valor</th>
                         <th className="py-3 px-2 font-semibold text-center">Acciones</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-neutral-100">
                       {deudasFiltradas.length > 0 ? (
                         deudasFiltradas.map(d => (
                           <tr key={`deuda-${d.id}`} className="hover:bg-neutral-50 group">
                             <td className="py-4 px-2">
                               <p className="font-mono text-neutral-500 text-[10px]">{formatearFechaLocal(d.fecha_registro)}</p>
                               <p className="font-bold text-[#21242E]">{d.acreedor}</p>
                             </td>
                             <td className="py-4 px-2 text-neutral-600 truncate max-w-[200px]" title={d.concepto}>{d.concepto}</td>
                             <td className="py-4 px-2 text-center">
                               {d.estado === 'Pendiente' ? (
                                 <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[9px] font-bold uppercase">Deuda</span>
                               ) : (
                                 <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[9px] font-bold uppercase">Saldado</span>
                               )}
                             </td>
                             <td className="py-4 px-2 text-right font-mono font-bold text-sky-700">${Number(d.monto).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                             <td className="py-4 px-2 text-center">
                               <div className="flex justify-center gap-3 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                                 {d.estado === 'Pendiente' && (
                                   <button onClick={() => saldarDeudaSocio(d.id)} className="text-emerald-600 font-bold text-[9px] uppercase hover:underline" title="Marcar como pagado">Saldar</button>
                                 )}
                                 <button onClick={() => cargarParaEditarDeuda(d)} className="text-neutral-400 hover:text-[#415364]" title="Editar">✏️</button>
                                 <button onClick={() => eliminarDeudaSocio(d.id)} className="text-neutral-400 hover:text-[#ea0029]" title="Eliminar permanentemente">🗑️</button>
                               </div>
                             </td>
                           </tr>
                         ))
                       ) : (
                         <tr>
                           <td colSpan={5} className="py-8 text-center text-neutral-400 text-xs italic">No hay aportes ni gastos para este filtro.</td>
                         </tr>
                       )}
                     </tbody>
                   </table>
                 </div>

                 <div className="mt-4 pt-4 border-t border-neutral-200 flex justify-end">
                   <div className="bg-sky-50 rounded-lg p-3 text-right min-w-[200px]">
                     <span className="text-[9px] font-bold text-sky-800 uppercase tracking-widest block mb-1">Total Mostrado</span>
                     <span className="text-lg font-mono font-bold text-sky-700">
                       ${totalDeudasFiltrado.toLocaleString('en-US', {minimumFractionDigits: 2})}
                     </span>
                   </div>
                 </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}