'use client';

import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase';

interface CuotaMes {
  id: string;
  tipo: 'inicial' | 'construccion';
  numeroCuota: number | string;
  fechaPago: string;
  valor: number;
  esEditable: boolean;
}

interface NotaObservacion {
  id: string;
  titulo: string;
  descripcion: string;
}

// Suma meses sin desbordar en meses cortos; si forzarFinDeMes es true, siempre cae en el último día real del mes
const sumarMesesSeguro = (fechaIso: string, mesesASumar: number, forzarFinDeMes = false): string => {
  if (!fechaIso) return '';
  const partes = fechaIso.split('-').map(Number);
  if (partes.length !== 3 || partes.some(isNaN)) return '';

  const [anioBase, mesBase, diaBase] = partes;
  const totalMeses = (mesBase - 1) + mesesASumar;
  const anioDestino = anioBase + Math.floor(totalMeses / 12);
  const mesDestino = ((totalMeses % 12) + 12) % 12; // 0..11

  const ultimoDiaMes = new Date(anioDestino, mesDestino + 1, 0).getDate();
  const diaDestino = forzarFinDeMes ? ultimoDiaMes : Math.min(diaBase, ultimoDiaMes);

  const mm = String(mesDestino + 1).padStart(2, '0');
  const dd = String(diaDestino).padStart(2, '0');
  return `${anioDestino}-${mm}-${dd}`;
};

export default function GestorOperacionesPage() {
  const [activeTab, setActiveTab] = useState<'reserva' | 'informe_negocio' | 'expediente' | 'historial'>('reserva');
  const [propiedades, setPropiedades] = useState<any[]>([]);
  const [clientes, setClientes] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  // Memoria de edición para no duplicar registros en Supabase
  const [operacionEdicionId, setOperacionEdicionId] = useState<string | null>(null);

  // ================= ESTADOS: PESTAÑA 1 (RESERVA) =================
  const [reservaExitosa, setReservaExitosa] = useState(false);
  const [codigoReserva, setCodigoReserva] = useState('');
  const [reservaForm, setReservaForm] = useState({
    clienteId: '', propiedadId: '', montoReserva: 2500, formaPago: 'Transferencia Bancaria', bancoOrigen: '', numeroComprobante: '', fechaPago: new Date().toISOString().split('T')[0],
  });

  // ================= ESTADOS: PESTAÑA 2 (INFORME NEGOCIO) =================
  const [pestañaInforme, setPestañaInforme] = useState<'configurar' | 'previsualizar'>('configurar');
  const [informeForm, setInformeForm] = useState({ clienteId: '', propiedadId: '' });

  const [formaFinanciamientoSaldo, setFormaFinanciamientoSaldo] = useState('Crédito Hipotecario (Banco)');

  const [observacionesNegocio, setObservacionesNegocio] = useState('');
  const [guardandoVenta, setGuardandoVenta] = useState(false);

  const [notas, setNotas] = useState<NotaObservacion[]>([]);

  const [tipoDescuento, setTipoDescuento] = useState<'porcentaje' | 'valor'>('porcentaje');
  const [valorDescuento, setValorDescuento] = useState<number>(0);
  const hoyStr = new Date().toISOString().split('T')[0];
  const [codigoInforme, setCodigoInforme] = useState(`INF-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`);

  const [infReservaValor, setInfReservaValor] = useState<number>(2500);
  const [tipoInicial, setTipoInicial] = useState<'porcentaje' | 'valor'>('porcentaje');
  const [valorInicial, setValorInicial] = useState<number>(15);
  const [mesesInicial, setMesesInicial] = useState<number>(1);

  const [fechaReservaInf, setFechaReservaInf] = useState(hoyStr);
  const [fechaFirmaPromesa, setFechaFirmaPromesa] = useState(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  const [fechaInicioConstruccion, setFechaInicioConstruccion] = useState(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  const [pagarFinDeMes, setPagarFinDeMes] = useState<boolean>(false);

  const [tipoEntrada, setTipoEntrada] = useState<'porcentaje' | 'valor'>('porcentaje');
  const [valorEntrada, setValorEntrada] = useState<number>(25);
  const [mesesConstruccion, setMesesConstruccion] = useState(24);

  const [cronogramaCuotas, setCronogramaCuotas] = useState<CuotaMes[]>([]);
  const [mostrarCalculadoraRefuerzos, setMostrarCalculadoraRefuerzos] = useState(false);
  const [cuotaBaseRapida, setCuotaBaseRapida] = useState<number | ''>('');
  const [mesesRefuerzoRapido, setMesesRefuerzoRapido] = useState<string>('');

  const [detallesManuales, setDetallesManuales] = useState({
    unidad: '', area_interior: '', terraza_a: '', area_total: '', bodega: '', parqueo: '', terraza_b: '', dormitorios: ''
  });

  // ================= ESTADOS: PESTAÑA 3 (EXPEDIENTE KYC) =================
  const [cierreForm, setCierreForm] = useState({ clienteId: '', propiedadId: '' });
  const [nombreAsesor, setNombreAsesor] = useState<string>('Saúl Intriago / Debbi Mera');

  // ================= ESTADOS: PESTAÑA 4 (HISTORIAL DE OPERACIONES) =================
  const [historialVentas, setHistorialVentas] = useState<any[]>([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);

  useEffect(() => {
    async function inicializarEcosistema() {
      try {
        const { data: props } = await supabase.from('propiedades').select('*').order('unidad', { ascending: true });
        const { data: clis } = await supabase.from('clientes').select('*').eq('tipo', 'cliente').order('nombres', { ascending: true });
        if (props) setPropiedades(props);
        if (clis) setClientes(clis);
      } catch (error) {
        console.error("Error cargando datos:", error);
      } finally {
        setCargando(false);
      }
    }
    inicializarEcosistema();
  }, []);

  const cargarHistorial = async () => {
    setCargandoHistorial(true);
    try {
      const { data } = await supabase
        .from('cotizaciones')
        .select('*')
        .in('estado', ['Reserva Comercial', 'Informe de Negocio', 'Venta - Stand By', 'Venta - En Cierre'])
        .order('created_at', { ascending: false });

      if (data) setHistorialVentas(data);
    } catch (error) {
      console.error("Error al cargar historial:", error);
    } finally {
      setCargandoHistorial(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'historial') {
      cargarHistorial();
    }
  }, [activeTab]);

  const formatearFechaLegible = (fechaIso: string) => {
    if (!fechaIso) return '---';
    const partes = fechaIso.split('-');
    if (partes.length !== 3) return fechaIso;
    const mesesNombres = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    const mesIndex = parseInt(partes[1], 10) - 1;
    if (isNaN(mesIndex) || mesIndex < 0 || mesIndex > 11) return fechaIso;
    return `${partes[2]}-${mesesNombres[mesIndex].substring(0, 3).toUpperCase()}-${partes[0]}`;
  };

  useEffect(() => { setReservaExitosa(false); }, [reservaForm.propiedadId]);

  const clienteActivoReserva = clientes.find(c => c.id === reservaForm.clienteId);
  const propiedadActivaReserva = propiedades.find(p => p.id.toString() === reservaForm.propiedadId.toString());

  const clienteActivoInforme = clientes.find(c => c.id === informeForm.clienteId);
  const propiedadActivaInforme = propiedades.find(p => p.id.toString() === informeForm.propiedadId.toString());

  useEffect(() => {
    if (propiedadActivaInforme) {
      setDetallesManuales({
        unidad: propiedadActivaInforme.unidad || propiedadActivaInforme.numero || '',
        area_interior: propiedadActivaInforme.area_interior || propiedadActivaInforme.area_total || '',
        terraza_a: propiedadActivaInforme.terraza_a || '',
        area_total: propiedadActivaInforme.area_total || '',
        bodega: propiedadActivaInforme.bodega_asignada || '',
        parqueo: propiedadActivaInforme.parqueadero_asignado || '',
        terraza_b: propiedadActivaInforme.terraza_b || '',
        dormitorios: propiedadActivaInforme.no_dormitorios || propiedadActivaInforme.tipologia || ''
      });
    } else {
      setDetallesManuales({ unidad: '', area_interior: '', terraza_a: '', area_total: '', bodega: '', parqueo: '', terraza_b: '', dormitorios: '' });
    }
  }, [informeForm.propiedadId, propiedades]);

  const calcInforme = useMemo(() => {
    const listaOriginal = propiedadActivaInforme ? Number(propiedadActivaInforme.precio || propiedadActivaInforme.precio_lista) || 0 : 0;
    const descSeguro = Number(valorDescuento) || 0;
    const resSeguro = Number(infReservaValor) || 0;
    const iniSeguro = Number(valorInicial) || 0;
    const entSeguro = Number(valorEntrada) || 0;

    let descuentoMonto = tipoDescuento === 'porcentaje' ? listaOriginal * (descSeguro / 100) : descSeguro;
    const precioFin = Math.max(0, listaOriginal - descuentoMonto);

    let inicialDeseado = tipoInicial === 'porcentaje' ? precioFin * (iniSeguro / 100) : iniSeguro;
    let entradaDeseada = tipoEntrada === 'porcentaje' ? precioFin * (entSeguro / 100) : entSeguro;

    let saldoPromesa = inicialDeseado - resSeguro;
    let entradaDiferir = entradaDeseada;

    if (saldoPromesa < 0) {
      saldoPromesa = 0;
      entradaDiferir = Math.max(0, entradaDiferir - Math.abs(inicialDeseado - resSeguro));
    }
    let entrega = Math.max(0, precioFin - resSeguro - saldoPromesa - entradaDiferir);

    return {
      precioListaOriginal: listaOriginal,
      montoDescuentoCalculado: descuentoMonto,
      precioTotal: precioFin,
      cuotaInicialTotal: resSeguro + saldoPromesa,
      saldoFirmaPromesa: saldoPromesa,
      entradaDiferirTotal: entradaDiferir,
      contraEntrega: entrega
    };
  }, [propiedadActivaInforme, tipoInicial, valorInicial, tipoEntrada, valorEntrada, tipoDescuento, valorDescuento, infReservaValor]);

  const totalConstruccion = calcInforme.cuotaInicialTotal + calcInforme.entradaDiferirTotal;
  const pctConstruccion = calcInforme.precioTotal > 0 ? (totalConstruccion / calcInforme.precioTotal) * 100 : 0;
  const pctSaldo = calcInforme.precioTotal > 0 ? (calcInforme.contraEntrega / calcInforme.precioTotal) * 100 : 0;

  const procesarReserva = async () => {
    if (!reservaForm.clienteId || !reservaForm.propiedadId || !reservaForm.montoReserva) {
      alert("Completar Cliente, Unidad y Monto."); return;
    }
    setGuardando(true);
    try {
      const codigoGenerado = `RES-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`;

      const payload = {
        cliente_id: reservaForm.clienteId,
        unidad_id: reservaForm.propiedadId.toString(),
        unidad_numero: propiedadActivaReserva?.unidad || propiedadActivaReserva?.numero || '',
        precio_lista: propiedadActivaReserva?.precio_lista || 0,
        precio_total: propiedadActivaReserva?.precio_lista || 0,
        monto_inicial: reservaForm.montoReserva,
        motivo_descuento: `Bloqueo con ${reservaForm.formaPago} - Ref: ${reservaForm.numeroComprobante}`,
        estado: 'Reserva Comercial'
      };

      if (operacionEdicionId) {
        await supabase.from('cotizaciones').update(payload).eq('id', operacionEdicionId);
      } else {
        await supabase.from('cotizaciones').insert([payload]);
      }

      await supabase.from('propiedades').update({ estado: 'Reservado' }).eq('id', reservaForm.propiedadId);

      setCodigoReserva(codigoGenerado);
      setPropiedades(prev => prev.map(p => p.id.toString() === reservaForm.propiedadId.toString() ? { ...p, estado: 'Reservado' } : p));
      setReservaExitosa(true);
      alert("✅ Unidad bloqueada y Reserva guardada/actualizada en el historial.");
    } catch (err: any) { alert(`Error: ${err.message}`); } finally { setGuardando(false); }
  };

  const registrarOperacion = async (estadoOp: 'Informe de Negocio' | 'Venta - Stand By' | 'Venta - En Cierre') => {
    if (!informeForm.clienteId || !informeForm.propiedadId) {
      alert("Por favor configure el negocio seleccionando Cliente y Unidad."); return;
    }
    setGuardandoVenta(true);
    try {
      const metadataAdicional = {
        forma_pago_saldo: formaFinanciamientoSaldo,
        observaciones_json: notas,
        observaciones_texto: observacionesNegocio,
        pagar_fin_de_mes: pagarFinDeMes,
        cuotas_db: cronogramaCuotas
      };

      const payload = {
        cliente_id: informeForm.clienteId,
        unidad_id: informeForm.propiedadId.toString(),
        unidad_numero: detallesManuales.unidad || propiedadActivaInforme?.unidad || '',
        precio_lista: calcInforme.precioListaOriginal,
        monto_descuento: calcInforme.montoDescuentoCalculado,
        motivo_descuento: JSON.stringify(metadataAdicional),
        precio_total: calcInforme.precioTotal,
        monto_inicial: calcInforme.cuotaInicialTotal,
        monto_entrada: calcInforme.entradaDiferirTotal,
        meses_plazo: mesesConstruccion,
        monto_contra_entrega: calcInforme.contraEntrega,
        cronograma_pagos: listadoMaestroPagos,
        estado: estadoOp
      };

      if (operacionEdicionId) {
        await supabase.from('cotizaciones').update(payload).eq('id', operacionEdicionId);
      } else {
        await supabase.from('cotizaciones').insert([payload]);
      }

      if (estadoOp === 'Venta - En Cierre') {
        await supabase.from('propiedades').update({ estado: 'En Cierre' }).eq('id', informeForm.propiedadId);
        setPropiedades(prev => prev.map(p => p.id.toString() === informeForm.propiedadId.toString() ? { ...p, estado: 'En Cierre' } : p));
      } else if (estadoOp === 'Venta - Stand By') {
        await supabase.from('propiedades').update({ estado: 'Reservado' }).eq('id', informeForm.propiedadId);
        setPropiedades(prev => prev.map(p => p.id.toString() === informeForm.propiedadId.toString() ? { ...p, estado: 'Reservado' } : p));
      }

      const msgExtra =
        estadoOp === 'Venta - Stand By'
          ? '\n\nQuedó registrada con su plan de pagos, pero NO suma al flujo oficial de Finanzas hasta que actives la firma.'
          : '';
      alert(`✅ ¡${estadoOp} guardada exitosamente!${msgExtra}`);
      setOperacionEdicionId(null);
    } catch (err: any) {
      alert(`❌ Error al guardar: ${err.message}`);
    } finally {
      setGuardandoVenta(false);
    }
  };

  const activarVentaOficial = async (venta: any) => {
    const cliente = clientes.find(c => c.id === venta.cliente_id);
    const nombreCli = cliente ? `${cliente.nombres} ${cliente.apellidos || ''}`.trim() : 'este cliente';
    const confirmar = window.confirm(
      `¿Confirmas que ${nombreCli} (Dpto. ${venta.unidad_numero || '---'}) ya firmó promesa?\n\nPasará de Stand By a "Venta - En Cierre" y se incluirá en el flujo oficial de Finanzas.`
    );
    if (!confirmar) return;

    try {
      await supabase.from('cotizaciones').update({ estado: 'Venta - En Cierre' }).eq('id', venta.id);
      if (venta.unidad_id) {
        await supabase.from('propiedades').update({ estado: 'En Cierre' }).eq('id', venta.unidad_id);
        setPropiedades(prev => prev.map(p => p.id.toString() === venta.unidad_id.toString() ? { ...p, estado: 'En Cierre' } : p));
      }
      setHistorialVentas(prev => prev.map(v => v.id === venta.id ? { ...v, estado: 'Venta - En Cierre' } : v));
      alert('✅ Venta activada como oficial. Ya está reflejada en Finanzas.');
    } catch (err: any) {
      alert(`❌ Error al activar venta: ${err.message}`);
    }
  };

  const cargarOperacionEnGestor = (venta: any) => {
    setOperacionEdicionId(venta.id);

    if (venta.estado === 'Reserva Comercial') {
      setReservaForm({ ...reservaForm, clienteId: venta.cliente_id?.toString(), propiedadId: venta.unidad_id?.toString(), montoReserva: venta.monto_inicial || 2500 });
      setActiveTab('reserva');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setInformeForm({ clienteId: venta.cliente_id?.toString(), propiedadId: venta.unidad_id?.toString() });
    setValorDescuento(venta.monto_descuento || 0);
    setTipoDescuento('valor');
    setMesesConstruccion(venta.meses_plazo || 24);

    let parsedMeta = null;
    try {
      if (venta.motivo_descuento && venta.motivo_descuento.includes('{')) {
        parsedMeta = JSON.parse(venta.motivo_descuento);
      }
    } catch (e) {}

    if (parsedMeta) {
      setFormaFinanciamientoSaldo(parsedMeta.forma_pago_saldo || 'Crédito Hipotecario (Banco)');
      setObservacionesNegocio(parsedMeta.observaciones_texto || '');
      setNotas(parsedMeta.observaciones_json || []);
      setPagarFinDeMes(Boolean(parsedMeta.pagar_fin_de_mes));

      if (parsedMeta.cuotas_db && Array.isArray(parsedMeta.cuotas_db)) {
        setCronogramaCuotas(parsedMeta.cuotas_db);
      }
    } else {
      setPagarFinDeMes(false);
      if (venta.motivo_descuento && venta.motivo_descuento !== 'Cierre de Venta' && venta.motivo_descuento !== 'Informe de Negocio' && !venta.motivo_descuento.includes('Borrador')) {
        setObservacionesNegocio(venta.motivo_descuento);
      } else {
        setObservacionesNegocio('');
      }
    }

    if (venta.cronograma_pagos && Array.isArray(venta.cronograma_pagos)) {
      const resPdf = venta.cronograma_pagos.find((c: any) => c.id === 'res_pdf');
      const cuotasIniciales = venta.cronograma_pagos.filter((c: any) => c.label && c.label.includes('INICIAL'));
      const cuotasConst = venta.cronograma_pagos.filter((c: any) => c.label && c.label.includes('CUOTA') && !c.label.includes('SALDO'));

      if (resPdf) {
        setInfReservaValor(resPdf.amount);
        setFechaReservaInf(resPdf.date || hoyStr);
      }

      if (cuotasIniciales.length > 0) {
        setMesesInicial(cuotasIniciales.length);
        setFechaFirmaPromesa(cuotasIniciales[0].date || hoyStr);
        const sumaAbonos = cuotasIniciales.reduce((acc: number, curr: any) => acc + (Number(curr.amount) || 0), 0);
        setValorInicial(sumaAbonos + (resPdf ? Number(resPdf.amount) || 0 : 0));
        setTipoInicial('valor');
      } else {
        setMesesInicial(1);
        setValorInicial(resPdf ? Number(resPdf.amount) || 0 : 0);
        setTipoInicial('valor');
      }

      if (cuotasConst.length > 0) {
        setFechaInicioConstruccion(cuotasConst[0].date || hoyStr);
      }

      setValorEntrada(venta.monto_entrada || 0);
      setTipoEntrada('valor');
    }

    setActiveTab('informe_negocio');
    setPestañaInforme('configurar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const agregarNota = () => setNotas([...notas, { id: Date.now().toString(), titulo: '', descripcion: '' }]);
  const actualizarNota = (id: string, campo: 'titulo' | 'descripcion', valor: string) => {
    setNotas(notas.map(n => n.id === id ? { ...n, [campo]: valor } : n));
  };
  const eliminarNota = (id: string) => setNotas(notas.filter(n => n.id !== id));

  const handleToggleFinDeMes = (activar: boolean) => {
    setPagarFinDeMes(activar);
    if (cronogramaCuotas.length === 0) return;

    // Recalcula las fechas inmediatamente manteniendo los valores editados de cada cuota
    setCronogramaCuotas(prev => {
      let idxIni = 0;
      let idxCons = 0;
      return prev.map(c => {
        if (c.tipo === 'inicial') {
          const nuevaFecha = fechaFirmaPromesa ? sumarMesesSeguro(fechaFirmaPromesa, idxIni, activar) : c.fechaPago;
          idxIni++;
          return { ...c, fechaPago: nuevaFecha || c.fechaPago };
        } else {
          const nuevaFecha = fechaInicioConstruccion ? sumarMesesSeguro(fechaInicioConstruccion, idxCons, activar) : c.fechaPago;
          idxCons++;
          return { ...c, fechaPago: nuevaFecha || c.fechaPago };
        }
      });
    });
  };

  useEffect(() => {
    if (operacionEdicionId && cronogramaCuotas.length > 0) return;

    if (!propiedadActivaInforme || (calcInforme.entradaDiferirTotal <= 0 && calcInforme.saldoFirmaPromesa <= 0)) {
      setCronogramaCuotas([]); return;
    }
    let cuotasGeneradas: CuotaMes[] = [];

    // CUOTAS INICIALES (Sin desbordamiento; respeta "Fin de mes" si está activo)
    const mesesIniSeguros = Math.min(24, Math.max(0, Number(mesesInicial) || 0));
    if (calcInforme.saldoFirmaPromesa > 0 && mesesIniSeguros > 0 && fechaFirmaPromesa) {
      const valorAbono = Number((calcInforme.saldoFirmaPromesa / mesesIniSeguros).toFixed(2));
      for (let i = 0; i < mesesIniSeguros; i++) {
        const fechaSegura = sumarMesesSeguro(fechaFirmaPromesa, i, pagarFinDeMes);
        if (fechaSegura) {
          cuotasGeneradas.push({
            id: `ini-${i}`,
            tipo: 'inicial',
            numeroCuota: i + 1,
            fechaPago: fechaSegura,
            valor: valorAbono,
            esEditable: false
          });
        }
      }
    }

    // CUOTAS DE CONSTRUCCIÓN (Sin desbordamiento; respeta "Fin de mes" si está activo)
    const mesesConstSeguros = Math.min(120, Math.max(0, Number(mesesConstruccion) || 0));
    if (mesesConstSeguros > 0 && calcInforme.entradaDiferirTotal > 0 && fechaInicioConstruccion) {
      const valorBaseCuota = Number((calcInforme.entradaDiferirTotal / mesesConstSeguros).toFixed(2));
      for (let i = 0; i < mesesConstSeguros; i++) {
        const fechaSegura = sumarMesesSeguro(fechaInicioConstruccion, i, pagarFinDeMes);
        if (fechaSegura) {
          cuotasGeneradas.push({
            id: `cons-${i}`,
            tipo: 'construccion',
            numeroCuota: i + 1,
            fechaPago: fechaSegura,
            valor: valorBaseCuota,
            esEditable: false
          });
        }
      }
    }

    setCronogramaCuotas(cuotasGeneradas);
  }, [propiedadActivaInforme, mesesConstruccion, calcInforme.entradaDiferirTotal, calcInforme.saldoFirmaPromesa, fechaInicioConstruccion, mesesInicial, fechaFirmaPromesa, pagarFinDeMes]);

  const actualizarAtributoCuota = (id: string, campo: 'valor' | 'fechaPago', nuevoValor: any) => {
    let nuevoCrono = cronogramaCuotas.map(c => ({ ...c }));
    const index = nuevoCrono.findIndex(c => c.id === id);
    if (index === -1) return;

    if (campo === 'fechaPago') {
      nuevoCrono[index].fechaPago = nuevoValor || '';
    } else if (campo === 'valor') {
      const valorLimpio = Number.isFinite(Number(nuevoValor)) ? Number(nuevoValor) : 0;
      nuevoCrono[index].valor = valorLimpio;
      nuevoCrono[index].esEditable = true;

      if (nuevoCrono[index].tipo === 'construccion') {
        const construccionCrono = nuevoCrono.filter(c => c.tipo === 'construccion');
        const saldoRestante = calcInforme.entradaDiferirTotal - construccionCrono.filter(c => c.esEditable).reduce((acc, curr) => acc + (Number(curr.valor) || 0), 0);
        const automaticos = construccionCrono.filter(c => !c.esEditable);
        if (automaticos.length > 0) {
          const valorRepartido = Number((Math.max(0, saldoRestante / automaticos.length)).toFixed(2));
          nuevoCrono = nuevoCrono.map(c => (c.tipo === 'construccion' && !c.esEditable) ? { ...c, valor: valorRepartido } : c);
        }
      } else if (nuevoCrono[index].tipo === 'inicial') {
        const inicialCrono = nuevoCrono.filter(c => c.tipo === 'inicial');
        const saldoRestante = calcInforme.saldoFirmaPromesa - inicialCrono.filter(c => c.esEditable).reduce((acc, curr) => acc + (Number(curr.valor) || 0), 0);
        const automaticos = inicialCrono.filter(c => !c.esEditable);
        if (automaticos.length > 0) {
          const valorRepartido = Number((Math.max(0, saldoRestante / automaticos.length)).toFixed(2));
          nuevoCrono = nuevoCrono.map(c => (c.tipo === 'inicial' && !c.esEditable) ? { ...c, valor: valorRepartido } : c);
        }
      }
    }
    setCronogramaCuotas(nuevoCrono);
  };

  const reiniciarCuotas = () => {
    const prevMeses = mesesConstruccion;
    setMesesConstruccion(0);
    setOperacionEdicionId(null);
    setTimeout(() => setMesesConstruccion(prevMeses), 10);
  };

  const aplicarPlanRefuerzos = () => {
    const base = Number(cuotaBaseRapida);
    if (base <= 0) { alert("Ingresa Cuota Base mayor a $0."); return; }
    const mesesExtra = mesesRefuerzoRapido.split(',').map(m => parseInt(m.trim())).filter(m => !isNaN(m) && m > 0 && m <= mesesConstruccion);
    if (mesesExtra.length === 0) return;
    const saldoRef = calcInforme.entradaDiferirTotal - (base * (mesesConstruccion - mesesExtra.length));
    const valRef = Number((saldoRef / mesesExtra.length).toFixed(2));

    setCronogramaCuotas(cronogramaCuotas.map(c => {
      if (c.tipo === 'construccion') {
        return { ...c, valor: mesesExtra.includes(Number(c.numeroCuota)) ? valRef : base, esEditable: true };
      }
      return c;
    }));
    setMostrarCalculadoraRefuerzos(false);
  };

  const listadoMaestroPagos = useMemo(() => {
    const ultConstruccion = cronogramaCuotas.filter(c => c.tipo === 'construccion').pop();
    const fechaContraEntrega = ultConstruccion ? ultConstruccion.fechaPago : fechaFirmaPromesa;
    const numeroContraEntrega = ultConstruccion ? Number(ultConstruccion.numeroCuota) + 1 : 1;

    return [
      { id: 'res_pdf', label: 'RESERVA COMERCIAL', date: fechaReservaInf, amount: Number(infReservaValor) || 0, isBold: true, isRed: false },
      ...cronogramaCuotas.map(c => ({
        id: c.id,
        label: c.tipo === 'inicial' ? `ABONO INICIAL ${c.numeroCuota}` : `CUOTA ${c.numeroCuota}`,
        date: c.fechaPago,
        amount: Number(c.valor) || 0,
        isBold: false,
        isRed: false
      })),
      { id: 'sal_pdf', label: `CUOTA ${numeroContraEntrega} (SALDO FINAL)`, date: fechaContraEntrega, amount: Number(calcInforme.contraEntrega) || 0, isBold: true, isRed: true }
    ];
  }, [cronogramaCuotas, fechaReservaInf, infReservaValor, fechaFirmaPromesa, calcInforme.contraEntrega]);

  const mitadPagos = Math.ceil(listadoMaestroPagos.length / 2);
  const columnaPagosIzq = listadoMaestroPagos.slice(0, mitadPagos);
  const columnaPagosDer = listadoMaestroPagos.slice(mitadPagos);

  const imprimirDocumento = (idElemento: string, tituloVentana: string) => {
    if (typeof window === 'undefined') return;
    const contenido = document.getElementById(idElemento)?.innerHTML;
    if (!contenido) return;
    const ventana = window.open('', '_blank');
    if (!ventana) return;

    const tOpen = "<scr" + "ipt src='https://cdn.tailwindcss.com'>";
    const tClose = "</scr" + "ipt>";
    const pOpen = "<scr" + "ipt>";

    const tailwindCode = tOpen + tClose;
    const printCode = pOpen + "setTimeout(() => { window.print(); window.close(); }, 800);" + tClose;

    ventana.document.write(`
      <html>
        <head>
          <title>${tituloVentana}</title>
          ${tailwindCode}
          <style>
            @page { size: A4 portrait; margin: 0; }
            body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; margin: 0; background: #ffffff; font-family: ui-sans-serif, system-ui, sans-serif; }
            .pagina-a4 { width: 210mm !important; height: 297mm !important; padding: 12mm 15mm; box-sizing: border-box; overflow: hidden; position: relative; margin: 0 auto; }
            .cuadro-input { border-bottom: 1px solid #8C8A87; min-height: 14px; display: inline-block; width: 100%; }
            .checkbox-box { width: 10px; height: 10px; border: 1px solid #8C8A87; display: inline-block; margin-right: 4px; vertical-align: middle; }
            .seccion-titulo { background-color: #F2EFEB; color: #B94A36; font-weight: bold; text-transform: uppercase; font-size: 8px; padding: 4px 8px; border-left: 3px solid #B94A36; margin-bottom: 6px; margin-top: 8px; letter-spacing: 0.05em; }
            .text-xxs { font-size: 7px; line-height: 1.2; }
            #plantilla-pdf-arienzo { transform: none !important; box-shadow: none !important; border: none !important; margin: 0 !important; }
          </style>
        </head>
        <body>${contenido}${printCode}</body>
      </html>
    `);
    ventana.document.close();
  };

  if (cargando) return <div className="flex min-h-screen items-center justify-center bg-[#dce3eb]"><p className="text-sm font-bold tracking-widest text-[#ea0029] uppercase animate-pulse">Sincronizando Sistema...</p></div>;

  return (
    <div className="min-h-screen bg-[#dce3eb] p-4 md:p-8 font-sans text-[#415364]">
      <div className="max-w-7xl mx-auto space-y-8">

        {/* CABECERA GESTOR */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center border-b border-[#415364]/10 pb-6 gap-4">
          <div>
            <span className="text-[10px] font-bold tracking-widest text-[#ea0029] uppercase block">Gestor Comercial Inmobiliario</span>
            <h1 className="text-3xl font-bold tracking-tight text-[#415364] mt-1">Gestión de Operaciones</h1>
          </div>

          <div className="flex bg-[#dce3eb]/50 p-1.5 rounded-xl w-full lg:w-auto overflow-x-auto border border-[#415364]/10 shadow-inner gap-1">
            <button onClick={() => setActiveTab('reserva')} className={`px-4 md:px-5 py-2.5 text-[11px] md:text-xs font-bold tracking-wider uppercase rounded-lg transition-all whitespace-nowrap ${activeTab === 'reserva' ? 'bg-white text-[#ea0029] shadow-sm' : 'text-[#415364]/70 hover:text-[#415364]'}`}>
1. Bloqueo
            </button>
            <button onClick={() => setActiveTab('informe_negocio')} className={`px-4 md:px-5 py-2.5 text-[11px] md:text-xs font-bold tracking-wider uppercase rounded-lg transition-all whitespace-nowrap ${activeTab === 'informe_negocio' ? 'bg-white text-[#ea0029] shadow-sm' : 'text-[#415364]/70 hover:text-[#415364]'}`}>
2. Negocio
            </button>
            <button onClick={() => setActiveTab('expediente')} className={`px-4 md:px-5 py-2.5 text-[11px] md:text-xs font-bold tracking-wider uppercase rounded-lg transition-all whitespace-nowrap ${activeTab === 'expediente' ? 'bg-white text-[#ea0029] shadow-sm' : 'text-[#415364]/70 hover:text-[#415364]'}`}>
3. Expediente
            </button>
            <button onClick={() => setActiveTab('historial')} className={`px-4 md:px-5 py-2.5 text-[11px] md:text-xs font-bold tracking-wider uppercase rounded-lg transition-all whitespace-nowrap ${activeTab === 'historial' ? 'bg-[#21242E] text-[#D1C292] shadow-md' : 'text-[#415364]/70 hover:text-[#21242E] hover:bg-white/50'}`}>
4. Historial Operaciones
            </button>
          </div>
        </div>

        {activeTab === 'reserva' && (
          <div className="bg-white border border-neutral-200/60 rounded-2xl p-6 md:p-8 shadow-sm max-w-4xl mx-auto animate-in fade-in">
            <div className="mb-6 border-b border-neutral-100 pb-4">
              <h3 className="text-sm font-bold text-[#415364] uppercase tracking-wider">Ingreso de Fondos y Bloqueo</h3>
              <p className="text-xs text-[#415364]/60 mt-1">Registre el abono para apartar la unidad comercialmente.</p>
            </div>
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#dce3eb]/30 p-5 rounded-xl border border-[#415364]/10">
                <div>
                  <label className="text-[10px] font-bold text-[#415364]/60 uppercase block mb-1.5">Cliente Titular</label>
                  <select value={reservaForm.clienteId} onChange={(e) => { setReservaForm({ ...reservaForm, clienteId: e.target.value }); setOperacionEdicionId(null); }} className="w-full text-xs bg-white border border-[#415364]/20 p-3 rounded-xl outline-none font-bold text-[#415364] focus:border-[#ea0029]">
                    <option value="">-- Seleccionar de Cartera --</option>
                    {clientes.map(c => <option key={c.id} value={c.id}>{c.nombres} {c.apellidos}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#415364]/60 uppercase block mb-1.5">Unidad Disponible</label>
                  <select value={reservaForm.propiedadId} onChange={(e) => { setReservaForm({ ...reservaForm, propiedadId: e.target.value }); setOperacionEdicionId(null); }} className="w-full text-xs bg-white border border-[#415364]/20 p-3 rounded-xl outline-none font-bold text-[#415364] focus:border-[#ea0029]">
                    <option value="">-- Seleccionar Inventario --</option>
                    {propiedades.filter(p => p.estado !== 'Vendido').map(p => <option key={p.id} value={p.id}>Unidad {p.unidad || p.numero} (${p.precio_lista}) - {p.estado}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5">
                <div>
                  <label className="text-[10px] font-bold text-[#415364]/60 uppercase block mb-1.5">Valor Recibido ($)</label>
                  <input type="number" value={reservaForm.montoReserva} onChange={(e) => setReservaForm({ ...reservaForm, montoReserva: Number(e.target.value) || 0 })} className="w-full text-sm bg-white border border-[#415364]/20 p-3 rounded-xl font-mono font-bold text-[#ea0029] outline-none focus:border-[#ea0029]" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#415364]/60 uppercase block mb-1.5">Método de Pago</label>
                  <select value={reservaForm.formaPago} onChange={(e) => setReservaForm({ ...reservaForm, formaPago: e.target.value })} className="w-full text-xs bg-white border border-[#415364]/20 p-3 rounded-xl outline-none font-bold text-[#415364] focus:border-[#ea0029]">
                    <option>Transferencia Bancaria</option><option>Depósito en Efectivo</option><option>Cheque</option><option>Tarjeta de Crédito</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#415364]/60 uppercase block mb-1.5">Banco Origen</label>
                  <input type="text" placeholder="Ej. Pichincha" value={reservaForm.bancoOrigen} onChange={(e) => setReservaForm({ ...reservaForm, bancoOrigen: e.target.value })} className="w-full text-xs bg-white border border-[#415364]/20 p-3 rounded-xl outline-none font-medium text-[#415364] focus:border-[#ea0029]" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#415364]/60 uppercase block mb-1.5">Referencia</label>
                  <input type="text" placeholder="N° Doc" value={reservaForm.numeroComprobante} onChange={(e) => setReservaForm({ ...reservaForm, numeroComprobante: e.target.value })} className="w-full text-xs bg-white border border-[#415364]/20 p-3 rounded-xl outline-none font-mono text-[#415364] focus:border-[#ea0029]" />
                </div>
              </div>
              {!reservaExitosa ? (
                <button onClick={procesarReserva} disabled={guardando} className="w-full bg-[#ea0029] text-white text-xs uppercase tracking-widest font-bold py-4 rounded-xl mt-4 shadow-md hover:bg-[#c90022] transition-colors disabled:opacity-50">
                  {guardando ? 'Verificando...' : 'Aplicar Ingreso, Bloquear y Registrar en Historial'}
                </button>
              ) : (
                <div className="mt-6 bg-[#21242E] p-6 rounded-2xl border border-neutral-800 flex flex-col md:flex-row items-center justify-between gap-4 text-white shadow-xl">
                  <div className="flex items-center gap-3">
                    <svg className="w-6 h-6 text-[#D1C292]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    <div>
                      <span className="text-[#D1C292] font-bold text-xs uppercase tracking-wider">Unidad Bloqueada Exitosamente</span>
                      <p className="text-[11px] text-white/70 mt-0.5">Imprima el recibo de caja para el cliente.</p>
                    </div>
                  </div>
                  <button onClick={() => imprimirDocumento('impresion-recibo', 'Recibo_Caja')} className="w-full md:w-auto bg-white hover:bg-neutral-100 text-[#21242E] px-6 py-3 rounded-xl font-bold text-xs tracking-wider uppercase transition-colors shadow-sm flex items-center justify-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
                    Generar Recibo de Caja
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* =======================================================
            TAB 2: INFORME DE NEGOCIO
           ======================================================= */}
        {activeTab === 'informe_negocio' && (
          <div className="animate-in fade-in">
            <div className="mb-6 flex justify-end">
              {propiedadActivaInforme && (
                <div className="flex bg-[#dce3eb]/50 p-1.5 rounded-xl border border-[#415364]/10 shadow-inner">
                  <button onClick={() => setPestañaInforme('configurar')} className={`px-4 py-2 rounded-lg text-xs transition-all flex items-center gap-2 ${pestañaInforme === 'configurar' ? 'bg-white text-[#ea0029] shadow-sm font-bold' : 'text-[#415364]/70 hover:text-[#415364] font-semibold'}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065zM15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                    Configurar Negocio
                  </button>
                  <button onClick={() => setPestañaInforme('previsualizar')} className={`px-4 py-2 rounded-lg text-xs transition-all flex items-center gap-2 ${pestañaInforme === 'previsualizar' ? 'bg-white text-[#ea0029] shadow-sm font-bold' : 'text-[#415364]/70 hover:text-[#415364] font-semibold'}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                    Ver Documento Oficial
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              {/* CONFIGURADOR */}
              <div className="xl:col-span-2 space-y-5">
                {pestañaInforme === 'configurar' ? (
                  <>
                    <div className="bg-white rounded-2xl border border-[#D1C292] p-6 shadow-sm relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-1.5 h-full bg-[#D1C292]"></div>
                      <h2 className="text-[11px] font-bold text-[#21242E] uppercase tracking-widest mb-4">1. Vinculación de Negocio</h2>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-[10px] font-bold text-[#415364]/60 uppercase block mb-1.5">Cliente Titular</label>
                          <select value={informeForm.clienteId} onChange={(e) => { setInformeForm({ ...informeForm, clienteId: e.target.value }); setOperacionEdicionId(null); }} className="w-full bg-[#F9F7F5] border border-[#D1C292]/50 rounded-xl p-3 text-xs font-bold focus:border-[#ea0029] outline-none">
                            <option value="">— Seleccionar —</option>
                            {clientes.map(c => <option key={c.id} value={c.id}>{c.nombres} {c.apellidos}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-[#415364]/60 uppercase block mb-1.5">Unidad a Operar</label>
                          <select value={informeForm.propiedadId} onChange={(e) => { setInformeForm({ ...informeForm, propiedadId: e.target.value }); setOperacionEdicionId(null); }} className="w-full bg-[#F9F7F5] border border-[#D1C292]/50 rounded-xl p-3 text-xs font-bold focus:border-[#ea0029] outline-none">
                            <option value="">— Seleccionar Inventario —</option>
                            {propiedades.map(p => <option key={p.id} value={p.id}>Unidad {p.unidad || p.numero} ({p.estado})</option>)}
                          </select>
                        </div>
                      </div>
                    </div>

                    {propiedadActivaInforme && (
                      <>
                        <div className="bg-white rounded-2xl border border-neutral-200/60 p-6 shadow-sm space-y-4">
                          <h2 className="text-[11px] font-bold text-[#ea0029] uppercase tracking-widest border-b border-neutral-100 pb-2">1B. Descripción Técnica (Editable)</h2>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            <div>
                              <label className="block text-[9px] font-bold text-[#415364]/60 uppercase mb-1">Dpto No.</label>
                              <input type="text" value={detallesManuales.unidad} onChange={e => setDetallesManuales({ ...detallesManuales, unidad: e.target.value })} className="w-full text-xs p-2 border border-[#415364]/20 rounded-md outline-none focus:border-[#ea0029]" />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-[#415364]/60 uppercase mb-1">Área Útil</label>
                              <input type="text" value={detallesManuales.area_interior} onChange={e => setDetallesManuales({ ...detallesManuales, area_interior: e.target.value })} className="w-full text-xs p-2 border border-[#415364]/20 rounded-md outline-none focus:border-[#ea0029]" />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-[#415364]/60 uppercase mb-1">Terraza A</label>
                              <input type="text" value={detallesManuales.terraza_a} onChange={e => setDetallesManuales({ ...detallesManuales, terraza_a: e.target.value })} className="w-full text-xs p-2 border border-[#415364]/20 rounded-md outline-none focus:border-[#ea0029]" />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-[#415364]/60 uppercase mb-1">Área Total</label>
                              <input type="text" value={detallesManuales.area_total} onChange={e => setDetallesManuales({ ...detallesManuales, area_total: e.target.value })} className="w-full text-xs p-2 border border-[#415364]/20 rounded-md outline-none focus:border-[#ea0029]" />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-[#415364]/60 uppercase mb-1">Bodega No.</label>
                              <input type="text" value={detallesManuales.bodega} onChange={e => setDetallesManuales({ ...detallesManuales, bodega: e.target.value })} className="w-full text-xs p-2 border border-[#415364]/20 rounded-md outline-none focus:border-[#ea0029]" />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-[#415364]/60 uppercase mb-1">Parqueo No.</label>
                              <input type="text" value={detallesManuales.parqueo} onChange={e => setDetallesManuales({ ...detallesManuales, parqueo: e.target.value })} className="w-full text-xs p-2 border border-[#415364]/20 rounded-md outline-none focus:border-[#ea0029]" />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-[#415364]/60 uppercase mb-1">Terraza B</label>
                              <input type="text" value={detallesManuales.terraza_b} onChange={e => setDetallesManuales({ ...detallesManuales, terraza_b: e.target.value })} className="w-full text-xs p-2 border border-[#415364]/20 rounded-md outline-none focus:border-[#ea0029]" />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-[#415364]/60 uppercase mb-1">Dormitorios</label>
                              <input type="text" value={detallesManuales.dormitorios} onChange={e => setDetallesManuales({ ...detallesManuales, dormitorios: e.target.value })} className="w-full text-xs p-2 border border-[#415364]/20 rounded-md outline-none focus:border-[#ea0029]" />
                            </div>
                          </div>
                        </div>

                        <div className="bg-white rounded-2xl border border-neutral-200/60 p-6 shadow-sm space-y-5">
                          <h2 className="text-[11px] font-bold text-[#ea0029] uppercase tracking-widest border-b border-neutral-100 pb-2">2. Condiciones de Negocio</h2>
                          <div className="grid grid-cols-1 gap-5">

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="bg-[#415364]/5 border border-[#415364]/10 rounded-xl p-3 flex flex-col justify-center">
                                <span className="text-[10px] font-bold text-[#415364]/60 uppercase mb-1 block">Abono durante construcción ({pctConstruccion.toFixed(1)}%)</span>
                                <span className="font-mono text-lg font-bold text-[#415364]">
                                  ${totalConstruccion.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-[#415364]/60 uppercase mb-1.5 text-justify">
                                  Financiamiento del Saldo <br />({pctSaldo.toFixed(1)}% Contra Entrega)
                                </label>
                                <select value={formaFinanciamientoSaldo} onChange={(e) => setFormaFinanciamientoSaldo(e.target.value)} className="w-full bg-[#dce3eb]/30 border border-[#415364]/20 rounded-xl p-3 text-xs font-bold outline-none text-[#415364]">
                                  <option>Crédito Hipotecario (Banco)</option>
                                  <option>Crédito BIESS</option>
                                  <option>Transferencia (Fondos Propios)</option>
                                  <option>Estructura Mixta</option>
                                </select>
                              </div>
                            </div>

                            <div className="bg-[#415364]/5 border border-[#415364]/10 rounded-xl p-4 mt-2">
                              <div className="flex justify-between items-center mb-3">
                                <label className="text-[10px] font-bold text-[#415364] uppercase">Notas y Observaciones del Negocio</label>
                                <button onClick={agregarNota} className="text-[10px] font-bold bg-white text-[#ea0029] border border-[#ea0029]/30 px-3 py-1.5 rounded-lg shadow-sm flex items-center gap-1">
                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4"></path></svg>
                                  Agregar Nota
                                </button>
                              </div>
                              {notas.length === 0 && <p className="text-xs text-[#415364]/50 italic">No hay notas adicionales. El informe saldrá limpio.</p>}
                              <div className="space-y-3">
                                {notas.map((nota) => (
                                  <div key={nota.id} className="flex flex-col sm:flex-row gap-2 bg-white p-2 rounded-lg border border-neutral-200 items-center">
                                    <div className="flex-1 w-full">
                                      <input type="text" placeholder="Título (Ej. Condición de firma, Promoción...)" value={nota.titulo} onChange={e => actualizarNota(nota.id, 'titulo', e.target.value)} className="w-full text-[10px] font-bold uppercase text-[#ea0029] border-b border-neutral-200 pb-1 mb-1 outline-none" />
                                      <input type="text" placeholder="Descripción de la observación..." value={nota.descripcion} onChange={e => actualizarNota(nota.id, 'descripcion', e.target.value)} className="w-full text-xs text-[#415364] outline-none" />
                                    </div>
                                    <button onClick={() => eliminarNota(nota.id)} className="text-[#415364]/40 hover:text-[#ea0029] p-2">
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="pt-4 border-t border-neutral-100">
                            <div className="flex bg-[#dce3eb]/50 p-1.5 rounded-xl border border-[#415364]/10 w-fit mb-4">
                              <button onClick={() => setTipoDescuento('porcentaje')} className={`px-4 py-2 rounded-lg text-xs font-bold ${tipoDescuento === 'porcentaje' ? 'bg-white shadow-sm' : 'text-[#415364]/50'}`}>Descuento (%)</button>
                              <button onClick={() => setTipoDescuento('valor')} className={`px-4 py-2 rounded-lg text-xs font-bold ${tipoDescuento === 'valor' ? 'bg-white shadow-sm' : 'text-[#415364]/50'}`}>Descuento Fijo ($)</button>
                            </div>
                            <input type="number" value={valorDescuento} onChange={(e) => setValorDescuento(Number(e.target.value) || 0)} className="w-full bg-[#dce3eb]/30 border border-[#415364]/20 rounded-xl p-3 font-mono font-bold outline-none" placeholder="0" />
                          </div>
                        </div>

                        <div className="bg-[#21242E] rounded-2xl border border-neutral-800 p-6 shadow-xl space-y-6">
                          <h2 className="text-[11px] font-bold text-[#D1C292] uppercase tracking-widest border-b border-white/10 pb-2">3. Flujo de Caja (Estructura)</h2>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            <div className="space-y-2">
                              <label className="block text-[10px] font-bold text-white/60 uppercase tracking-widest mb-1">Reserva Existente ($)</label>
                              <input type="number" value={infReservaValor} onChange={(e) => setInfReservaValor(Number(e.target.value) || 0)} className="w-full bg-white/10 border border-white/20 rounded-xl p-3 text-sm font-mono font-bold text-white outline-none" />
                            </div>

                            <div className="space-y-2 border border-white/10 p-3.5 rounded-xl bg-[#1a1c23]">
                              <div className="flex justify-between items-center mb-3">
                                <label className="text-[10px] font-bold text-white uppercase tracking-widest">Abono Inicial Total</label>
                                <div className="flex bg-white/10 p-1 rounded-lg text-[10px] font-bold">
                                  <button onClick={() => setTipoInicial('porcentaje')} className={`px-2 py-1 rounded-md ${tipoInicial === 'porcentaje' ? 'bg-[#ea0029] text-white' : 'text-white/50'}`}>%</button>
                                  <button onClick={() => setTipoInicial('valor')} className={`px-2 py-1 rounded-md ${tipoInicial === 'valor' ? 'bg-[#ea0029] text-white' : 'text-white/50'}`}>$</button>
                                </div>
                              </div>
                              <input type="number" value={valorInicial} onChange={(e) => setValorInicial(Number(e.target.value) || 0)} className="w-full bg-white rounded-lg p-2.5 text-sm font-mono font-bold text-[#21242E] outline-none" />

                              <div className="flex justify-between items-center pt-3 mt-3 border-t border-white/10">
                                <label className="text-[10px] font-bold text-white/50 uppercase">Diferir en (Meses):</label>
                                <input type="number" min="1" max="24" value={mesesInicial} onChange={(e) => setMesesInicial(Math.min(24, Math.max(1, Number(e.target.value) || 1)))} className="w-16 bg-white/10 border border-white/20 text-white rounded-lg p-2 text-xs font-bold outline-none text-center focus:border-[#D1C292]" />
                              </div>
                            </div>

                            <div className="space-y-3">
                              <div className="flex justify-between items-center">
                                <label className="text-[10px] font-bold text-white/60 uppercase tracking-widest">Entrada Diferida</label>
                                <div className="flex bg-white/10 p-1 rounded-lg text-[10px] font-bold">
                                  <button onClick={() => setTipoEntrada('porcentaje')} className={`px-2 py-1 rounded-md ${tipoEntrada === 'porcentaje' ? 'bg-[#ea0029] text-white' : 'text-white/50'}`}>%</button>
                                  <button onClick={() => setTipoEntrada('valor')} className={`px-2 py-1 rounded-md ${tipoEntrada === 'valor' ? 'bg-[#ea0029] text-white' : 'text-white/50'}`}>$</button>
                                </div>
                              </div>
                              <input type="number" value={valorEntrada} onChange={(e) => setValorEntrada(Number(e.target.value) || 0)} className="w-full bg-white/10 border border-white/20 rounded-xl p-3 text-sm font-mono font-bold text-white outline-none" />
                            </div>
                            <div className="space-y-2">
                              <label className="block text-[10px] font-bold text-white/60 uppercase tracking-widest mb-1">Plazo de Obra (Meses)</label>
                              <input type="number" min="0" max="120" value={mesesConstruccion} onChange={(e) => setMesesConstruccion(Math.min(120, Math.max(0, Number(e.target.value) || 0)))} className="w-full bg-white/10 border border-white/20 rounded-xl p-3 text-sm font-mono font-bold text-white outline-none" />
                            </div>
                          </div>
                        </div>

                        <div className="bg-white rounded-2xl border border-neutral-200/60 p-6 shadow-sm">
                          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-5 border-b border-neutral-100 pb-4">
                            <h2 className="text-[11px] font-bold text-[#ea0029] uppercase tracking-widest">4. Ajuste de Cuotas y Fechas (Completo)</h2>
                            <div className="flex gap-2">
                              <button onClick={reiniciarCuotas} className="text-[10px] text-[#415364]/60 hover:text-[#415364] font-bold uppercase tracking-wider bg-[#dce3eb]/50 px-3 py-2 rounded-lg transition-colors flex items-center gap-1">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
                                Reiniciar
                              </button>
                              <button onClick={() => setMostrarCalculadoraRefuerzos(!mostrarCalculadoraRefuerzos)} className="text-[10px] bg-[#ea0029] text-white px-4 py-2 rounded-lg font-bold uppercase tracking-wider flex items-center gap-1">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                                Cuota Balón
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6 bg-[#F9F7F5] p-4 rounded-xl border border-neutral-100 items-end">
                            <div>
                              <label className="block text-[10px] font-bold uppercase mb-1">Firma Reserva</label>
                              <input type="date" value={fechaReservaInf} onChange={(e) => setFechaReservaInf(e.target.value)} className="w-full text-xs p-2 border rounded-md outline-none focus:border-[#ea0029] bg-white" />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold uppercase mb-1">Inicio Cuota Inicial</label>
                              <input type="date" value={fechaFirmaPromesa} onChange={(e) => setFechaFirmaPromesa(e.target.value)} className="w-full text-xs p-2 border rounded-md outline-none focus:border-[#ea0029] bg-white" />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold uppercase mb-1 text-[#ea0029]">Inicio Cuotas Construcción</label>
                              <input type="date" value={fechaInicioConstruccion} onChange={(e) => setFechaInicioConstruccion(e.target.value)} className="w-full text-xs p-2 border border-[#ea0029]/40 rounded-md outline-none focus:border-[#ea0029] bg-white" />
                            </div>
                            <div>
                              <label
                                className={`flex items-center justify-center gap-2 p-2 rounded-md border cursor-pointer select-none transition-all h-[34px] ${
                                  pagarFinDeMes
                                    ? 'bg-[#21242E] text-[#D1C292] border-[#21242E] shadow-sm'
                                    : 'bg-white text-[#415364] border-[#415364]/25 hover:border-[#ea0029]'
                                }`}
                                title="Ajusta automáticamente todas las cuotas al último día exacto de cada mes (28/29 feb, 30 abr, 31 mar...)"
                              >
                                <input
                                  type="checkbox"
                                  checked={pagarFinDeMes}
                                  onChange={(e) => handleToggleFinDeMes(e.target.checked)}
                                  className="w-3.5 h-3.5 accent-[#ea0029] cursor-pointer"
                                />
                                <span className="text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">Fin de Mes</span>
                              </label>
                            </div>
                          </div>

                          {mostrarCalculadoraRefuerzos && (
                            <div className="mb-5 p-5 bg-[#415364] border border-[#21242E] rounded-xl flex gap-4">
                              <div className="flex-1"><label className="text-[9px] font-bold text-[#dce3eb]/70 uppercase mb-1.5 block">Cuota Fija Base ($)</label><input type="number" value={cuotaBaseRapida} onChange={e => setCuotaBaseRapida(e.target.value === '' ? '' : Number(e.target.value))} className="w-full bg-white/10 p-2.5 text-xs text-white rounded-lg outline-none" /></div>
                              <div className="flex-1"><label className="text-[9px] font-bold text-[#dce3eb]/70 uppercase mb-1.5 block">Meses Refuerzo (Ej: 12,24)</label><input type="text" value={mesesRefuerzoRapido} onChange={e => setMesesRefuerzoRapido(e.target.value)} className="w-full bg-white/10 p-2.5 text-xs text-white rounded-lg outline-none" /></div>
                              <button onClick={aplicarPlanRefuerzos} className="bg-[#ea0029] text-white px-6 rounded-lg text-[11px] font-bold mt-5 h-10 hover:bg-[#c90022]">Aplicar</button>
                            </div>
                          )}

                          <div className="max-h-80 overflow-y-auto border border-[#415364]/10 rounded-xl divide-y divide-[#415364]/5 custom-scrollbar bg-white">

                            <div className="flex justify-between items-center p-3 bg-neutral-50">
                              <span className="text-[11px] font-bold text-neutral-600 w-32">Reserva Inmediata</span>
                              <div className="flex items-center gap-4">
                                <span className="text-xs p-1.5 font-medium text-neutral-500 w-32 text-center">{fechaReservaInf || '---'}</span>
                                <div className="flex items-center border-b border-dashed border-transparent pb-0.5 w-28 justify-end">
                                  <span className="text-xs mr-1 font-bold text-neutral-400">$</span>
                                  <span className="text-right text-sm font-bold font-mono text-neutral-700">{(Number(infReservaValor) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                </div>
                              </div>
                            </div>

                            {cronogramaCuotas.map(cuota => (
                              <div key={cuota.id} className={`flex justify-between items-center p-3 ${cuota.tipo === 'inicial' ? 'bg-[#D1C292]/10' : ''}`}>
                                <span className={`text-[11px] font-bold ${cuota.tipo === 'inicial' ? 'text-[#D1C292] w-32' : 'text-[#415364] w-32'}`}>
                                  {cuota.tipo === 'inicial' ? `Abono Inicial ${cuota.numeroCuota}` : `Cuota ${cuota.numeroCuota}`}
                                </span>

                                <div className="flex items-center gap-4">
                                  <input type="date" value={cuota.fechaPago || ''} onChange={(e) => actualizarAtributoCuota(cuota.id, 'fechaPago', e.target.value)} className="text-xs p-1.5 border border-transparent hover:border-[#415364]/20 rounded-md bg-transparent outline-none text-[#415364]/70 font-medium w-32 text-center" />
                                  <div className="flex items-center border-b border-dashed border-[#415364]/30 pb-0.5 w-28 justify-end">
                                    <span className="text-xs mr-1 font-bold text-[#415364]/50">$</span>
                                    <input
                                      type="number"
                                      value={Number.isFinite(Number(cuota.valor)) ? Number(Number(cuota.valor).toFixed(2)) : 0}
                                      onChange={(e) => actualizarAtributoCuota(cuota.id, 'valor', e.target.value === '' ? 0 : Number(e.target.value))}
                                      className="w-full text-right text-sm font-bold font-mono outline-none bg-transparent"
                                    />
                                  </div>
                                </div>
                              </div>
                            ))}

                            {cronogramaCuotas.length > 0 && (
                              <div className="flex justify-between items-center p-3 bg-[#B94A36]/10">
                                <span className="text-[11px] font-bold text-[#B94A36] w-32">
                                  Cuota {(cronogramaCuotas.filter(c => c.tipo === 'construccion').pop()?.numeroCuota as number || 0) + 1} (Saldo)
                                </span>
                                <div className="flex items-center gap-4">
                                  <span className="text-xs p-1.5 font-medium text-[#B94A36] w-32 text-center">
                                    {cronogramaCuotas.filter(c => c.tipo === 'construccion').pop()?.fechaPago || fechaFirmaPromesa || '---'}
                                  </span>
                                  <div className="flex items-center border-b border-dashed border-transparent pb-0.5 w-28 justify-end">
                                    <span className="text-xs mr-1 font-bold text-[#B94A36]/70">$</span>
                                    <span className="text-right text-sm font-bold font-mono text-[#B94A36]">{calcInforme.contraEntrega.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                  </div>
                                </div>
                              </div>
                            )}

                          </div>
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  /* PREVISUALIZADOR DEL INFORME DE NEGOCIO (PDF) */
                  <div className="bg-[#1a1c23] py-10 rounded-2xl shadow-inner flex justify-center border border-[#415364]/30 overflow-x-auto min-h-[700px]">
                    <div id="plantilla-pdf-arienzo" className="bg-white mx-auto text-[#222222] shadow-2xl relative box-border scale-95 sm:scale-100 origin-top overflow-hidden p-[12mm]" style={{ width: '210mm', height: '297mm' }}>
                      <div className="border-[1.5px] border-[#333333] p-1 h-full flex flex-col">
                        <div className="border-[1.5px] border-[#333333] p-5 h-full flex flex-col justify-between">

                          <div className="flex-none">
                            <div className="flex justify-between items-center mb-5 border-b border-[#333333]/20 pb-4">
                              <img src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/arienzo-logo-terracota.svg" alt="Arienzo" className="h-6 max-w-[120px] object-contain" />
                              <h1 className="text-[14pt] font-bold tracking-widest uppercase text-[#333333] ml-4">Informe de Negocio</h1>
                              <div className="text-right text-[7pt] uppercase tracking-wider text-[#555555]">
                                <p><strong>FECHA:</strong> {new Date().toLocaleDateString('es-ES')}</p>
                                <p><strong>CÓDIGO:</strong> {codigoInforme}</p>
                              </div>
                            </div>

                            <div className="bg-[#F2EFEB] text-[#B94A36] font-bold text-[7pt] px-3 py-1.5 uppercase border-t border-l border-r border-[#333333] tracking-widest">Información del Cliente</div>
                            <div className="grid grid-cols-4 gap-y-2.5 gap-x-4 text-[7pt] border border-[#333333] p-4 uppercase">
                              <div className="col-span-2"><strong>Cliente / Titular:</strong> <span className="text-neutral-700">{clienteActivoInforme?.nombres || '---'} {clienteActivoInforme?.apellidos || ''}</span></div>
                              <div className="col-span-2"><strong>RUC / Cédula / Pass:</strong> <span className="text-neutral-700">{clienteActivoInforme?.cedula || clienteActivoInforme?.identificacion || '---'}</span></div>
                              <div className="col-span-2"><strong>Estado Civil:</strong> <span className="text-neutral-700">{clienteActivoInforme?.estado_civil || '---'}</span></div>
                              <div className="col-span-2"><strong>Ciudad Residencia:</strong> <span className="text-neutral-700">{clienteActivoInforme?.ciudad || clienteActivoInforme?.ciudad_residencia || '---'}</span></div>
                              <div className="col-span-4"><strong>Dirección:</strong> <span className="text-neutral-700">{clienteActivoInforme?.direccion_domicilio || '---'}</span></div>
                              <div className="col-span-2"><strong>E-mail:</strong> <span className="lowercase text-neutral-700">{clienteActivoInforme?.email || '---'}</span></div>
                              <div className="col-span-2"><strong>Teléfono:</strong> <span className="text-neutral-700">{clienteActivoInforme?.telefono || clienteActivoInforme?.celular || '---'}</span></div>
                            </div>

                            <div className="bg-[#F2EFEB] text-[#B94A36] font-bold text-[7pt] px-3 py-1.5 uppercase border-t border-l border-r border-[#333333] tracking-widest mt-4">Descripción del Producto</div>
                            <div className="grid grid-cols-4 gap-y-2.5 gap-x-4 text-[7pt] border border-[#333333] p-4 uppercase mb-2">
                              <div><strong>Departamento No.:</strong> <span className="text-neutral-700">{detallesManuales.unidad || '---'}</span></div>
                              <div><strong>Área Útil:</strong> <span className="text-neutral-700">{detallesManuales.area_interior || '0.00'} m²</span></div>
                              <div><strong>Terraza A:</strong> <span className="text-neutral-700">{detallesManuales.terraza_a || '0.00'} m²</span></div>
                              <div><strong>Área Total:</strong> <span className="text-neutral-700">{detallesManuales.area_total || '0.00'} m²</span></div>
                              <div><strong>Bodega No.:</strong> <span className="text-neutral-700">{detallesManuales.bodega || '---'}</span></div>
                              <div><strong>Parqueo No.:</strong> <span className="text-neutral-700">{detallesManuales.parqueo || '---'}</span></div>
                              <div><strong>Terraza B:</strong> <span className="text-neutral-700">{detallesManuales.terraza_b || '0.00'} m²</span></div>
                              <div><strong>Dormitorios:</strong> <span className="text-neutral-700">{detallesManuales.dormitorios || '---'}</span></div>
                            </div>
                          </div>

                          <div className="flex flex-col gap-3 mt-2 flex-1 min-h-0">
                            <div className="border border-[#333333] flex-none">
                              <div className="bg-[#F2EFEB] text-[#B94A36] font-bold text-[7pt] px-3 py-1.5 uppercase border-b border-[#333333] tracking-widest">
                                Condiciones de Negocio
                              </div>

                              <div className="grid grid-cols-2 p-2 border-b border-[#333333]/10 text-[6.5pt] uppercase bg-neutral-50/50">
                                <div className="border-r border-[#333333]/10 px-2 flex flex-col justify-center">
                                  <span className="text-neutral-500 block mb-0.5">TOTAL A ABONAR DURANTE CONSTRUCCIÓN ({pctConstruccion.toFixed(1)}%):</span>
                                  <strong className="text-neutral-800 text-[8pt] font-mono">${totalConstruccion.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                                </div>
                                <div className="px-3 flex flex-col justify-center">
                                  <span className="text-neutral-500 block mb-0.5">SALDO CONTRA ENTREGA ({pctSaldo.toFixed(1)}% - {formaFinanciamientoSaldo}):</span>
                                  <strong className="text-neutral-800 text-[8pt] font-mono">${calcInforme.contraEntrega.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                                </div>
                              </div>

                              <div className="flex justify-between items-center p-3 text-[7.5pt] uppercase">
                                <div className="flex gap-6 items-center">
                                  {calcInforme.montoDescuentoCalculado > 0 ? (
                                    <>
                                      <div><span className="text-neutral-500 mr-1">PRECIO BASE:</span> <strong className="font-mono">${calcInforme.precioListaOriginal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></div>
                                      <div><span className="text-neutral-500 mr-1">DESCUENTO:</span> <strong className="font-mono text-[#ea0029]">-${calcInforme.montoDescuentoCalculado.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></div>
                                    </>
                                  ) : (
                                    <div><span className="text-neutral-500 mr-1">PRECIO BASE SIN DESCUENTOS APLICADOS</span></div>
                                  )}
                                </div>
                                <div>
                                  <span className="font-bold text-[#B94A36] mr-2">VALOR TOTAL ACORDADO:</span>
                                  <strong className="font-mono text-[11pt] text-[#B94A36]">${calcInforme.precioTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                                </div>
                              </div>
                            </div>

                            <div className="border border-[#333333] flex flex-col flex-1 overflow-hidden">
                              <div className="bg-[#F2EFEB] text-[#B94A36] font-bold text-[7pt] px-3 py-1.5 uppercase border-b border-[#333333] tracking-widest">
                                Cronograma de Pagos
                              </div>
                              <div className="flex gap-6 w-full flex-1 p-3">
                                <div className="flex-1 flex flex-col gap-1">
                                  {columnaPagosIzq.map(c => (
                                    <div key={c.id} className="flex justify-between text-[6.5pt] border-b border-[#333333]/20 pb-0.5 uppercase">
                                      <span className={`w-[45%] truncate ${c.isBold ? 'font-bold' : ''} ${c.isRed ? 'text-[#B94A36]' : 'text-neutral-800'}`}>{c.label}</span>
                                      <span className={`w-[25%] text-center font-mono ${c.isRed ? 'text-[#B94A36]' : 'text-neutral-600'}`}>{formatearFechaLegible(c.date)}</span>
                                      <span className={`w-[30%] text-right font-mono ${c.isBold ? 'font-bold' : ''} ${c.isRed ? 'text-[#B94A36]' : 'text-neutral-900'}`}>${(Number(c.amount) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                    </div>
                                  ))}
                                </div>

                                <div className="w-[1px] bg-[#333333]/20 my-1"></div>

                                <div className="flex-1 flex flex-col gap-1">
                                  {columnaPagosDer.map(c => (
                                    <div key={c.id} className="flex justify-between text-[6.5pt] border-b border-[#333333]/20 pb-0.5 uppercase">
                                      <span className={`w-[45%] truncate ${c.isBold ? 'font-bold' : ''} ${c.isRed ? 'text-[#B94A36]' : 'text-neutral-800'}`}>{c.label}</span>
                                      <span className={`w-[25%] text-center font-mono ${c.isRed ? 'text-[#B94A36]' : 'text-neutral-600'}`}>{formatearFechaLegible(c.date)}</span>
                                      <span className={`w-[30%] text-right font-mono ${c.isBold ? 'font-bold' : ''} ${c.isRed ? 'text-[#B94A36]' : 'text-neutral-900'}`}>${(Number(c.amount) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>

                            <div className="border border-[#333333] flex-none">
                              <div className="bg-[#F2EFEB] text-[#B94A36] font-bold text-[7pt] px-3 py-1.5 uppercase border-b border-[#333333] tracking-widest">
                                Notas y Observaciones Adicionales
                              </div>
                              <div className="p-3 text-[7pt] text-neutral-700 leading-snug space-y-1.5 uppercase min-h-[50px]">
                                {observacionesNegocio && <p><span className="font-bold text-neutral-900">- DISTRIBUCIÓN:</span> {observacionesNegocio}</p>}
                                {notas.map(n => (
                                  <p key={n.id}><span className="font-bold text-[#ea0029]">- {n.titulo}: </span> {n.descripcion}</p>
                                ))}
                                {!observacionesNegocio && notas.length === 0 && <p className="italic text-neutral-400 normal-case">Sin observaciones especiales registradas en este acuerdo.</p>}
                              </div>
                            </div>
                          </div>

                          <div className="flex-none mt-8 pt-4 grid grid-cols-2 gap-16 px-10">
                            <div className="text-center border-t border-[#333333] pt-2">
                              <p className="text-[7pt] font-bold uppercase tracking-widest text-neutral-800">{clienteActivoInforme?.nombres || 'FIRMA DEL CLIENTE'} {clienteActivoInforme?.apellidos || ''}</p>
                              <p className="text-[6pt] text-neutral-500 mt-1">C.C. {clienteActivoInforme?.cedula || clienteActivoInforme?.identificacion || '_______________'}</p>
                            </div>
                            <div className="text-center border-t border-[#333333] pt-2">
                              <p className="text-[7pt] font-bold uppercase tracking-widest text-neutral-800">Arienzo S.A.S.</p>
                              <p className="text-[6pt] text-neutral-500 mt-1">RUC: 1391940037001</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* RESUMEN DERECHA Y BOTONES DE OPERACIÓN */}
              <div className="xl:col-span-1 space-y-6">
                <div className="bg-white rounded-2xl border border-neutral-200/60 p-6 shadow-xl sticky top-6">
                  <h2 className="text-[11px] font-bold text-[#ea0029] uppercase tracking-widest mb-3 border-b border-neutral-100 pb-2">Acuerdo Financiero</h2>
                  <div className="text-4xl font-bold tracking-tight text-[#415364] font-mono">${calcInforme.precioTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                  <p className="text-[10px] font-bold uppercase text-[#415364]/50 mt-1">Precio Final de Venta</p>

                  <div className="space-y-4 pt-5 border-t border-[#415364]/10 text-sm mt-5">

                    <div className="bg-[#415364]/5 p-3 rounded-xl border border-[#415364]/10">
                      <span className="text-[10px] font-bold uppercase text-[#415364]/70 block mb-1">Abonado Durante Obra ({pctConstruccion.toFixed(1)}%)</span>
                      <span className="font-bold text-lg font-mono text-[#415364]">${totalConstruccion.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>

                    <div className="flex justify-between pl-4 text-[10px] text-neutral-500"><span>Reserva:</span><span className="font-mono">${(Number(infReservaValor) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                    <div className="flex justify-between pl-4 text-[10px] text-neutral-500"><span>Saldo Inicial:</span><span className="font-mono">${calcInforme.saldoFirmaPromesa.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                    <div className="flex justify-between pl-4 text-[10px] text-neutral-500"><span>Diferido Const.:</span><span className="font-mono">${calcInforme.entradaDiferirTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>

                    <div className="flex justify-between border-t-2 border-[#21242E] pt-3 mt-2">
                      <div className="flex flex-col">
                        <span className="text-[12px] font-bold uppercase">Contra Entrega</span>
                        <span className="text-[9px] text-[#B94A36] uppercase font-bold mt-0.5">Vía {formaFinanciamientoSaldo}</span>
                      </div>
                      <span className="font-bold text-[#B94A36] font-mono text-lg">${calcInforme.contraEntrega.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5 mt-8">
                    <button onClick={() => imprimirDocumento('plantilla-pdf-arienzo', 'Informe_Negocio')} disabled={!propiedadActivaInforme} className="w-full bg-[#21242E] text-white rounded-xl p-3.5 text-[10px] font-bold uppercase tracking-widest hover:bg-neutral-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
                      Imprimir Documento
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => registrarOperacion('Informe de Negocio')} disabled={!propiedadActivaInforme || guardandoVenta} className="w-full bg-[#D1C292] text-[#21242E] rounded-xl p-3 text-[9px] font-bold uppercase tracking-widest hover:bg-[#c4b37f] transition-colors shadow-sm disabled:opacity-50 flex items-center justify-center gap-1.5">
                        Guardar Informe
                      </button>
                      <button
                        onClick={() => registrarOperacion('Venta - Stand By')}
                        disabled={!propiedadActivaInforme || guardandoVenta}
                        title="Guarda el plan de pagos sin sumarlo al flujo oficial de Finanzas hasta que firme"
                        className="w-full bg-amber-500 text-white rounded-xl p-3 text-[9px] font-bold uppercase tracking-widest hover:bg-amber-600 transition-colors shadow-sm disabled:opacity-50 flex items-center justify-center gap-1.5"
                      >
                        ⏳ Venta Stand By
                      </button>
                    </div>

                    <button onClick={() => registrarOperacion('Venta - En Cierre')} disabled={!propiedadActivaInforme || guardandoVenta} className="w-full bg-[#ea0029] text-white rounded-xl p-3.5 text-[10px] font-bold uppercase tracking-widest hover:bg-[#c90022] transition-colors shadow-md disabled:opacity-50 flex items-center justify-center gap-1.5">
                      {guardandoVenta ? 'Guardando...' : 'Registrar Venta Oficial (Firmada)'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =======================================================
            TAB 3: PREPARAR EXPEDIENTE KYC
           ======================================================= */}
        {activeTab === 'expediente' && (
          <div className="bg-white border border-neutral-200/60 rounded-2xl p-6 md:p-8 shadow-sm max-w-4xl mx-auto animate-in fade-in">
            <div className="mb-6 border-b border-neutral-100 pb-4">
              <h3 className="text-sm font-bold text-[#415364] uppercase tracking-wider">Formularios de Expediente (UAFE / KYC)</h3>
              <p className="text-xs text-[#415364]/60 mt-1">Impresión de documentación en blanco lista para firmas.</p>
            </div>
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#dce3eb]/30 p-5 rounded-xl border border-[#415364]/10">
                <div>
                  <label className="text-[10px] font-bold text-[#415364]/60 uppercase block mb-1.5">1. Seleccionar Titular</label>
                  <select value={cierreForm.clienteId} onChange={(e) => setCierreForm({ ...cierreForm, clienteId: e.target.value })} className="w-full text-xs bg-white border border-[#415364]/20 p-3 rounded-xl outline-none font-bold text-[#415364]">
                    <option value="">-- Seleccione Cliente --</option>
                    {clientes.map(c => <option key={c.id} value={c.id}>{c.nombres} {c.apellidos}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#415364]/60 uppercase block mb-1.5">2. Unidad Vinculada</label>
                  <select value={cierreForm.propiedadId} onChange={(e) => setCierreForm({ ...cierreForm, propiedadId: e.target.value })} className="w-full text-xs bg-white border border-[#415364]/20 p-3 rounded-xl outline-none font-bold text-[#ea0029]">
                    <option value="">-- Seleccione Unidad --</option>
                    {propiedades.filter(p => p.estado === 'Reservado' || p.estado === 'En Cierre').map(p => <option key={p.id} value={p.id}>Unidad {p.unidad || p.numero}</option>)}
                  </select>
                </div>
              </div>

              {cierreForm.clienteId && cierreForm.propiedadId ? (
                <div className="mt-6 bg-[#FCFBFA] p-6 rounded-2xl border border-[#EAE3DC] flex flex-col md:flex-row items-center justify-between gap-6">
                  <div>
                    <span className="text-[#B94A36] font-bold text-xs uppercase tracking-wider block mb-1">Expediente Listo para Imprimir</span>
                    <p className="text-[11px] text-[#415364]/70">Formulario Conozca a su Cliente + Licitud de Fondos.</p>
                  </div>
                  <button onClick={() => imprimirDocumento('impresion-formularios-kyc', 'Formularios_Expediente')} className="w-full md:w-auto bg-[#ea0029] text-white px-8 py-4 rounded-xl font-bold text-xs tracking-wider uppercase transition-colors shadow-md flex items-center justify-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
                    Imprimir Documentos
                  </button>
                </div>
              ) : (
                <div className="mt-6 p-6 border-2 border-dashed border-[#415364]/20 rounded-2xl text-center"><p className="text-xs text-[#415364]/50 font-bold uppercase tracking-widest">Seleccione cliente y unidad para habilitar impresión</p></div>
              )}
            </div>
          </div>
        )}

        {/* =======================================================
            TAB 4: HISTORIAL DE VENTAS
           ======================================================= */}
        {activeTab === 'historial' && (
          <div className="bg-white border border-neutral-200/60 rounded-2xl p-6 md:p-8 shadow-sm max-w-6xl mx-auto animate-in fade-in">
            <div className="mb-6 border-b border-neutral-100 pb-4">
              <h3 className="text-sm font-bold text-[#415364] uppercase tracking-wider">Historial de Operaciones (Reservas, Stand By y Cierres)</h3>
              <p className="text-xs text-[#415364]/60 mt-1">Consulte todas las operaciones comerciales registradas para edición, impresión o activación de firma.</p>
            </div>

            {cargandoHistorial ? (
              <div className="py-10 text-center text-xs font-bold text-[#415364]/50 uppercase tracking-widest animate-pulse">Sincronizando base de datos...</div>
            ) : historialVentas.length === 0 ? (
              <div className="py-10 text-center text-xs font-bold text-[#415364]/50 uppercase tracking-widest border border-dashed border-[#415364]/20 rounded-xl">No hay operaciones registradas en el sistema.</div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-neutral-200">
                <table className="w-full text-left text-[11px] whitespace-nowrap">
                  <thead className="bg-[#F9F7F5] border-b border-neutral-200">
                    <tr className="text-[#415364] font-bold uppercase tracking-wider">
                      <th className="px-4 py-3">Unidad</th>
                      <th className="px-4 py-3">Inversionista Titular</th>
                      <th className="px-4 py-3">Tipo / Estado</th>
                      <th className="px-4 py-3 text-right">Precio Final</th>
                      <th className="px-4 py-3 text-center">Registro</th>
                      <th className="px-4 py-3 text-center">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {historialVentas.map(venta => {
                      const clienteNombres = clientes.find(c => c.id === venta.cliente_id)?.nombres || 'Cliente';
                      const clienteApellidos = clientes.find(c => c.id === venta.cliente_id)?.apellidos || 'Desconocido';

                      return (
                        <tr key={venta.id} className="hover:bg-neutral-50 transition-colors">
                          <td className="px-4 py-3 font-bold text-[#ea0029]">Dpto. {venta.unidad_numero || '---'}</td>
                          <td className="px-4 py-3 font-bold text-[#415364]">{clienteNombres} {clienteApellidos}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded-md text-[9px] font-bold uppercase tracking-wider ${
                              venta.estado === 'Venta - En Cierre' ? 'bg-[#ea0029]/10 text-[#ea0029]' :
                              venta.estado === 'Venta - Stand By' ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                              venta.estado === 'Reserva Comercial' ? 'bg-[#415364]/10 text-[#415364]' :
                              'bg-[#D1C292]/20 text-[#B94A36]'
                            }`}>
                              {venta.estado === 'Venta - Stand By' ? '⏳ Venta - Stand By' : (venta.estado || 'Informe de Negocio')}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono font-bold text-[#415364] text-right">${(venta.precio_total || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                          <td className="px-4 py-3 text-neutral-500 text-center font-mono">{new Date(venta.created_at).toLocaleDateString('es-ES')}</td>
                          <td className="px-4 py-3 text-center">
                            <div className="flex items-center justify-center gap-2">
                              {venta.estado === 'Venta - Stand By' && (
                                <button
                                  onClick={() => activarVentaOficial(venta)}
                                  className="text-[10px] font-bold bg-emerald-600 text-white px-3 py-1.5 rounded-md hover:bg-emerald-700 transition-colors shadow-sm"
                                  title="Convertir a Venta Oficial (ya firmada) e incluir en Finanzas"
                                >
                                  ✓ Activar Firma
                                </button>
                              )}
                              <button onClick={() => cargarOperacionEnGestor(venta)} className="text-[10px] font-bold bg-[#21242E] text-white px-3 py-1.5 rounded-md hover:bg-[#415364] transition-colors flex items-center justify-center gap-1 shadow-sm">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                                Cargar
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            PLANTILLAS OCULTAS PARA GENERACIÓN DE PDF
           ========================================================================= */}

        {/* PLANTILLA A: RECIBO DE CAJA */}
        <div id="impresion-recibo" className="hidden">
          <div className="pagina-a4">
            <div className="flex justify-between items-end border-b-2 border-[#B94A36] pb-4 mb-8">
              <div>
                <img src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/arienzo-logo-terracota.svg" alt="Arienzo" className="h-10 mb-2 object-contain" />
                <p className="text-[8px] tracking-widest text-[#8C8A87] uppercase font-bold">RUC: 1391940037001</p>
              </div>
              <div className="text-right"><h1 className="text-lg font-light text-[#B94A36] tracking-widest uppercase">Recibo de Caja</h1><p className="text-xs font-mono font-bold mt-1">N° {codigoReserva || 'RES-BORRADOR'}</p></div>
            </div>
            <div className="bg-white border border-[#EAE3DC] p-6 rounded-md shadow-sm">
              <div className="flex justify-between items-center border-b border-[#EAE3DC] pb-4 mb-4"><span className="text-[10px] uppercase font-bold text-[#8C8A87] tracking-wider">Fecha de Emisión:</span><span className="text-sm font-medium">{new Date().toLocaleDateString('es-ES')}</span></div>
              <div className="flex justify-between items-center border-b border-[#EAE3DC] pb-4 mb-4"><span className="text-[10px] uppercase font-bold text-[#8C8A87] tracking-wider">Monto Recibido:</span><span className="text-xl font-mono font-bold text-[#B94A36]">${(Number(reservaForm.montoReserva) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
              <div className="flex justify-between items-center border-b border-[#EAE3DC] pb-4 mb-4"><span className="text-[10px] uppercase font-bold text-[#8C8A87] tracking-wider">Recibimos de:</span><span className="text-sm font-bold uppercase">{clienteActivoReserva?.nombres || ''} {clienteActivoReserva?.apellidos || ''}</span></div>
              <div className="flex flex-col border-b border-[#EAE3DC] pb-4 mb-4">
                <span className="text-[10px] uppercase font-bold text-[#8C8A87] tracking-wider mb-2">Por Concepto de:</span>
                <span className="text-sm text-justify leading-relaxed mb-3">Reserva y bloqueo comercial de la siguiente unidad perteneciente al Proyecto Inmobiliario "Arienzo Living", ubicado en el sector Barbasquillo, Manta.</span>
                <div className="grid grid-cols-4 gap-3 bg-[#FCFBFA] border border-[#EAE3DC] p-3 rounded-md">
                  <div><span className="text-[8px] uppercase font-bold text-[#8C8A87] block">Unidad Inm.</span><span className="text-xs font-bold text-[#333333]">{propiedadActivaReserva?.unidad || propiedadActivaReserva?.numero || '---'}</span></div>
                  <div><span className="text-[8px] uppercase font-bold text-[#8C8A87] block">Nivel / Piso</span><span className="text-xs font-medium text-[#333333]">{propiedadActivaReserva?.piso || 'N/A'}</span></div>
                  <div><span className="text-[8px] uppercase font-bold text-[#8C8A87] block">Tipología</span><span className="text-xs font-medium text-[#333333]">{propiedadActivaReserva?.tipologia || 'N/A'}</span></div>
                  <div><span className="text-[8px] uppercase font-bold text-[#8C8A87] block">Área Útil</span><span className="text-xs font-medium text-[#333333]">{propiedadActivaReserva?.area_total || 'N/A'} m²</span></div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 bg-[#F2EFEB] p-4 rounded-md">
                <div><span className="text-[9px] uppercase font-bold text-[#8C8A87] block mb-1">Método:</span><span className="text-[11px] font-medium">{reservaForm.formaPago}</span></div>
                <div><span className="text-[9px] uppercase font-bold text-[#8C8A87] block mb-1">Entidad Bancaria:</span><span className="text-[11px] font-medium">{reservaForm.bancoOrigen || 'N/A'}</span></div>
                <div><span className="text-[9px] uppercase font-bold text-[#8C8A87] block mb-1">Ref / Documento:</span><span className="text-[11px] font-mono font-medium">{reservaForm.numeroComprobante || 'N/A'}</span></div>
              </div>
            </div>
            <div className="mt-6 p-4 bg-neutral-50 border border-neutral-200 rounded-md text-[6.5pt] leading-tight text-justify text-neutral-500">
              <p><strong>Nota importante / Cláusula de Reserva:</strong> El valor entregado en concepto de reserva implica la aceptación formal de la unidad y su respectivo bloqueo comercial. Se entiende y acepta que, en caso de desistimiento o retiros voluntarios por motivos ajenos a la promotora (Arienzo S.A.S.), dicho valor no será reembolsado, destinándose íntegramente a cubrir los gastos administrativos y de lucro cesante generados por la desincorporación temporal del inventario.</p>
            </div>
            <div className="mt-12 grid grid-cols-2 gap-16 px-12">
              <div className="text-center border-t border-[#8C8A87] pt-2">
                <p className="text-[9px] font-bold uppercase tracking-wider">{clienteActivoReserva?.nombres || 'FIRMA DEL CLIENTE'} {clienteActivoReserva?.apellidos || ''}</p>
                <p className="text-[8px] text-[#8C8A87]">C.C. {clienteActivoReserva?.cedula || clienteActivoReserva?.identificacion || '_______________'}</p>
              </div>
              <div className="text-center border-t border-[#8C8A87] pt-2">
                <p className="text-[9px] font-bold uppercase tracking-wider">Arienzo S.A.S.</p>
                <p className="text-[8px] text-[#8C8A87]">RUC: 1391940037001</p>
              </div>
            </div>
            <div className="absolute bottom-6 left-0 right-0 text-center text-[7px] text-[#8C8A87] uppercase tracking-widest">Arienzo S.A.S. • Promotora Inmobiliaria • Página 1 de 1</div>
          </div>
        </div>

        {/* PLANTILLA C: FORMULARIOS KYC VACÍOS (DOC. EXPEDIENTE) */}
        <div id="impresion-formularios-kyc" className="hidden">

          {/* HOJA 1: FORMULARIO KYC */}
          <div className="pagina-a4 text-xxs">
            <div className="flex justify-between items-end border-b-2 border-[#B94A36] pb-2 mb-2">
              <div><img src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/arienzo-logo-terracota.svg" alt="Arienzo" className="h-8 object-contain" /></div>
              <div className="text-right"><h2 className="text-[10px] font-bold uppercase tracking-wide">FORMULARIO INFORMACIÓN BÁSICA DEL CLIENTE</h2><p className="text-[8px] text-[#8C8A87] uppercase mt-0.5">Persona Natural</p></div>
            </div>

            <div className="flex justify-end gap-6 text-[8px] mb-2"><div>FECHA: <span className="cuadro-input w-24"></span></div><div>CIUDAD: <span className="cuadro-input w-32"></span></div></div>

            <div className="seccion-titulo">1. DATOS PERSONALES</div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 mb-2">
              <div className="col-span-2 flex items-end"><span className="w-32 pb-0.5">PRIMER APELLIDO:</span> <span className="cuadro-input"></span></div>
              <div className="col-span-2 flex items-end"><span className="w-32 pb-0.5">SEGUNDO APELLIDO:</span> <span className="cuadro-input"></span></div>
              <div className="col-span-2 flex items-end"><span className="w-32 pb-0.5">NOMBRES:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center gap-2"><span className="checkbox-box"></span> CEDULA <span className="checkbox-box ml-2"></span> PASAPORTE <span className="ml-2">NUMERO:</span> <span className="cuadro-input w-24"></span></div>
              <div className="flex items-center gap-1"><span>FECHA NACIMIENTO:</span> DIA<span className="cuadro-input w-6"></span> MES<span className="cuadro-input w-6"></span> AÑO<span className="cuadro-input w-8"></span></div>
              <div className="flex items-center"><span className="w-24">NACIONALIDAD:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-20">ESTADO CIVIL:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-32">CIUDAD DE RESIDENCIA:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-10">PAÍS:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-32">TELEFONO DOMICILIO:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-32">TELEFONO CELULAR:</span> <span className="cuadro-input"></span></div>
              <div className="col-span-2 flex items-center"><span className="w-48">CORREO ELECTRONICO PERSONAL:</span> <span className="cuadro-input"></span></div>
              <div className="col-span-2 flex items-center"><span className="w-48">CORREO ELECTRONICO LABORAL:</span> <span className="cuadro-input"></span></div>
              <div className="col-span-2 flex items-center"><span className="w-48">DIRECCION DOMICILIO (Lo mas detallada):</span> <span className="cuadro-input"></span></div>
              <div className="col-span-2 flex items-center gap-4 mt-1"><span>NIVEL ACADEMICO:</span><span className="checkbox-box"></span> BACHILLERATO <span className="checkbox-box"></span> TECNOLOGICO <span className="checkbox-box"></span> UNIVERSITARIO <span className="checkbox-box"></span> POSTGRADO</div>
              <div className="col-span-2 flex items-center gap-4"><span>ACTIVIDAD ECONOMICA:</span><span className="checkbox-box"></span> RELACION DEPENDENCIA <span className="checkbox-box"></span> INDEPENDIENTE <span className="checkbox-box"></span> JUBILADO <span className="checkbox-box"></span> AMA DE CASA</div>
              <div className="flex items-center"><span className="w-40">EMPRESA DONDE TRABAJA:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-16">CARGO:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-40">INGRESOS MENSUALES US$:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-32">TELEFONO OFICINA:</span> <span className="cuadro-input"></span></div>
            </div>

            <div className="seccion-titulo">2. INFORMACIÓN CÓNYUGE</div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 mb-2">
              <div className="col-span-2 flex items-center"><span className="w-48">APELLIDOS Y NOMBRES COMPLETOS:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center gap-2"><span className="checkbox-box"></span> CEDULA <span className="checkbox-box ml-2"></span> PASAPORTE <span className="ml-2">NUMERO:</span> <span className="cuadro-input w-24"></span></div>
              <div className="flex items-center gap-1"><span>FECHA NACIMIENTO:</span> DIA<span className="cuadro-input w-6"></span> MES<span className="cuadro-input w-6"></span> AÑO<span className="cuadro-input w-8"></span></div>
              <div className="flex items-center"><span className="w-24">NACIONALIDAD:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-32">TELEFONO CELULAR:</span> <span className="cuadro-input"></span></div>
              <div className="col-span-2 flex items-center gap-4 mt-1"><span>ACTIVIDAD ECONOMICA:</span><span className="checkbox-box"></span> RELACION DEPENDENCIA <span className="checkbox-box"></span> INDEPENDIENTE <span className="checkbox-box"></span> JUBILADO <span className="checkbox-box"></span> AMA DE CASA</div>
              <div className="flex items-center"><span className="w-40">EMPRESA DONDE TRABAJA:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-16">CARGO:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-40">INGRESOS MENSUALES US$:</span> <span className="cuadro-input"></span></div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div><div className="seccion-titulo">3. INFORMACIÓN PATRIMONIAL</div><div className="grid grid-cols-1 gap-2"><div className="flex items-center gap-2"><span>VIVIENDA:</span><span className="checkbox-box"></span> PROPIA <span className="checkbox-box"></span> ARRENDADA <span className="checkbox-box"></span> HIPOTECADA</div><div className="flex items-center gap-2"><span>OTROS BIENES:</span><span className="checkbox-box"></span> TERRENO <span className="checkbox-box"></span> CASA/DPTO <span className="checkbox-box"></span> VEHICULO</div></div></div>
              <div><div className="seccion-titulo">4. INFORMACIÓN FINANCIERA</div><div className="grid grid-cols-1 gap-2"><div className="flex items-center"><span className="w-32">TOTAL INGRESOS US$:</span> <span className="cuadro-input"></span></div><div className="flex items-center"><span className="w-32">TOTAL EGRESOS US$:</span> <span className="cuadro-input"></span></div></div></div>
            </div>

            <div className="seccion-titulo">5. REFERENCIA PERSONAL (Familiar que no viva con usted)</div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 mb-2">
              <div className="col-span-2 flex items-center"><span className="w-48">NOMBRES Y APELLIDOS:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-32">TELEFONO DOMICILIO:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-32">TELEFONO CELULAR:</span> <span className="cuadro-input"></span></div>
              <div className="col-span-2 flex items-center"><span className="w-48">DIRECCION (Lo mas detallada):</span> <span className="cuadro-input"></span></div>
            </div>

            <div className="seccion-titulo">6. CONDICIÓN DE PERSONA EXPUESTA POLÍTICAMENTE (PEP's)</div>
            <div className="mb-2 text-justify">
              <p>Declaro bajo juramento que <span className="checkbox-box ml-1"></span> SI <span className="checkbox-box ml-1"></span> NO me encuentro ejerciendo un cargo público destacado o tengo una relación de las incluidas en la normativa PEP.</p>
              <div className="flex items-center mt-1"><span className="w-16">CARGO:</span> <span className="cuadro-input"></span></div>
            </div>

            <div className="seccion-titulo">7. DECLARACIÓN DE VERACIDAD Y LICITUD DE FONDOS</div>
            <div className="mb-4 text-justify">
              <p>1. El origen de los fondos y bienes entregados son lícitos y legítimos, y que no provienen de actividades relacionadas con el cultivo, fabricación, almacenamiento o tráfico ilícito de sustancias, lavado de dinero u otra actividad ilegal.</p>
              <p>2. La información registrada es veraz y asumo cualquier responsabilidad por eventual falsedad. Autorizo expresamente a realizar el análisis y las verificaciones de los datos.</p>
            </div>

            <div className="mt-24 grid grid-cols-4 gap-6 px-2">
              <div className="text-center border-t border-[#8C8A87] pt-2"><p className="text-[8px] font-bold">FIRMA DEL CLIENTE</p></div>
              <div className="text-center border-t border-[#8C8A87] pt-2"><p className="text-[8px] font-bold">FIRMA CÓNYUGE</p></div>
              <div className="text-center border-t border-[#8C8A87] pt-2"><p className="text-[8px] font-bold">OFICIAL DE CUMPLIMIENTO</p></div>
              <div className="text-center border-t border-[#8C8A87] pt-2"><p className="text-[8px] font-bold">GERENTE GENERAL</p></div>
            </div>
            <div className="absolute bottom-6 left-0 right-0 text-center text-[7px] text-[#8C8A87] uppercase tracking-widest">Arienzo S.A.S. • Formulario Conozca a su Cliente • Página 1 de 2</div>
          </div>

          {/* HOJA 2: FORMULARIO LICITUD DE FONDOS */}
          <div className="pagina-a4 text-xxs">
            <div className="flex justify-between items-end border-b-2 border-[#B94A36] pb-2 mb-4">
              <div><img src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/arienzo-logo-terracota.svg" alt="Arienzo" className="h-8 object-contain" /></div>
              <div className="text-right"><h2 className="text-[11px] font-bold uppercase tracking-wide">FORMULARIO LICITUD DE FONDOS</h2></div>
            </div>

            <div className="flex justify-end gap-6 text-[8px] mb-4"><div>CIUDAD: <span className="cuadro-input w-32"></span></div><div>FECHA: <span className="cuadro-input w-24"></span></div></div>

            <div className="seccion-titulo">INFORMACIÓN DEL CLIENTE</div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 mb-4">
              <div className="col-span-2 flex items-center"><span className="w-40">NOMBRE O RAZON SOCIAL:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center gap-2"><span className="w-24">IDENTIFICACION:</span><span className="checkbox-box"></span> CEDULA <span className="checkbox-box ml-1"></span> RUC <span className="checkbox-box ml-1"></span> PASAPORTE</div>
              <div className="flex items-center"><span className="w-10">No.:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-12">PAIS:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-16">CIUDAD:</span> <span className="cuadro-input"></span></div>
              <div className="col-span-2 flex items-center"><span className="w-20">DIRECCION:</span> <span className="cuadro-input"></span></div>
              <div className="col-span-2 flex items-center"><span className="w-24">TELEFONO(S):</span> <span className="cuadro-input"></span></div>
            </div>

            <div className="seccion-titulo">INFORMACION DEL TERCERO QUE REALIZA LA TRANSACCION O DE QUIEN PROVIENEN LOS FONDOS (SI APLICA)</div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 mb-4">
              <div className="col-span-2 flex items-center"><span className="w-40">NOMBRE O RAZON SOCIAL:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center gap-2"><span className="w-24">IDENTIFICACION:</span><span className="checkbox-box"></span> CEDULA <span className="checkbox-box ml-1"></span> RUC <span className="checkbox-box ml-1"></span> PASAPORTE</div>
              <div className="flex items-center"><span className="w-10">No.:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-12">PAIS:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-16">CIUDAD:</span> <span className="cuadro-input"></span></div>
              <div className="col-span-2 flex items-center"><span className="w-20">DIRECCION:</span> <span className="cuadro-input"></span></div>
              <div className="col-span-2 flex items-center"><span className="w-48">VINCULO CON LA RELACION (O CLIENTE):</span> <span className="cuadro-input"></span></div>
            </div>

            <div className="seccion-titulo">INFORMACION DE LA TRANSACCION</div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 mb-4">
              <div className="flex items-center"><span className="w-20">MONEDA:</span> <span className="cuadro-input"></span></div>
              <div className="flex items-center"><span className="w-20">VALOR:</span> <span className="cuadro-input"></span></div>
              <div className="col-span-2 flex items-center gap-4"><span className="w-36">TIPO DE TRANSACCION:</span><span className="checkbox-box"></span> COMPRA DE INMUEBLES <span className="checkbox-box ml-4"></span> OTROS (Especifique) <span className="cuadro-input w-40"></span></div>
              <div className="col-span-2 flex items-center gap-4"><span className="w-36">MEDIO DE PAGO:</span><span className="checkbox-box"></span> TRANSFERENCIA <span className="checkbox-box ml-2"></span> EFECTIVO <span className="checkbox-box ml-2"></span> CHEQUE <span className="checkbox-box ml-2"></span> DEPOSITO</div>
            </div>

            <div className="seccion-titulo">DECLARACION DE ORIGEN DE LOS FONDOS</div>
            <div className="mb-6 text-justify text-[8px] leading-relaxed space-y-2">
              <div className="flex items-center mb-2"><span className="w-64 font-bold">Los fondos de esta transacción Provienen de:</span> <span className="cuadro-input"></span></div>
              <p>Declaro expresamente que el origen de los fondos entregados son lícitos y legítimos, y que no provienen, entre otras, de actividades relacionadas con el cultivo, fabricación, almacenamiento, transporte o tráfico ilícito de sustancias estupefacientes o psicotrópicas, lavado de dinero o cualquier otra actividad ilegal.</p>
              <p>Además autorizo a la compañía Arienzo S.A.S., para que efectúe todas las indagaciones que razonablemente considere oportuno realizar para comprobar el origen de tales bienes.</p>
              <p>En caso que se inicien investigaciones sobre el firmante, relacionadas con las actividades antes señaladas, o de producirse transacciones inusual o injustificadas, la compañía Arienzo S.A.S. podrá proporcionar a las autoridades competentes toda la información que tenga sobre las mismas o que le sea requerida.</p>
              <p>En tal sentido, renuncio a presentar en contra de la compañía Arienzo S.A.S., de sus funcionarios o empleados, cualquier reclamo o acción legal, judicial, extrajudicial, administrativa, civil, penal o arbitral en la eventualidad de producirse tales hechos. Autorizo a la compañía a obtener de cualquier fuente de información, mi comportamiento crediticio y demás activos o pasivos.</p>
            </div>

            <div className="mt-8 border-2 border-[#333333] flex text-[#333333]">
              <div className="w-1/2 flex items-end justify-center pb-4 border-r-2 border-[#333333] h-32">
                <div className="w-3/4 border-t border-[#333333] text-center pt-1"><span className="font-bold text-[9px]">Firma de quien provee los fondos</span></div>
              </div>
              <div className="w-1/2 flex flex-col items-center h-32 pt-2 pb-4">
                <span className="font-bold text-[9px] mb-2">PARA USO EXCLUSIVO DE ARIENZO S.A.S.</span>
                <div className="flex-grow"></div>
                <div className="w-3/4 border-t border-[#333333] text-center pt-1 mb-6"><span className="text-[8px]">FIRMA</span></div>
                <div className="w-3/4 border-t border-[#333333] text-center pt-1"><span className="text-[8px]">Nombre completo de quien recibe la información</span></div>
              </div>
            </div>

            <div className="absolute bottom-6 left-0 right-0 text-center text-[7px] text-[#8C8A87] uppercase tracking-widest">Arienzo S.A.S. • Formulario Licitud de Fondos • Página 2 de 2</div>
          </div>
        </div>

      </div>
    </div>
  );
}