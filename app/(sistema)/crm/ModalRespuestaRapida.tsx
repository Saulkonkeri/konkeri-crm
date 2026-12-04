'use client';

import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase';

export interface ModeloArienzoCRM {
  id: string;
  area: string;
  dorms: number;
  banos: string;
  extras: string;
  precioDesde: string;
  imagen: string;
  agotado?: boolean;
}

// === TUS 8 MODELOS REALES (puedes fijar aquí los precios "desde" de cada uno) ===
const MODELOS_ARIENZO: ModeloArienzoCRM[] = [
  {
    id: 'm1',
    area: '69.43 m²',
    dorms: 1,
    banos: '1.5 Baños',
    extras: 'Terraza y Lavandería',
    precioDesde: '129000',
    imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/1D_%2069,43m2.png',
  },
  {
    id: 'm2',
    area: '86.78 m²',
    dorms: 1,
    banos: '1.5 Baños',
    extras: 'Terraza y Lavandería',
    precioDesde: '',
    imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/1D_86,78m2.png',
  },
  {
    id: 'm3',
    area: '100.02 m²',
    dorms: 2,
    banos: '2 Baños',
    extras: 'Terraza y Lavandería',
    precioDesde: '',
    imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/2D_100.2m2.png',
  },
  {
    id: 'm4',
    area: '106.65 m²',
    dorms: 2,
    banos: '2.5 Baños',
    extras: 'Terraza y Lavandería',
    precioDesde: '',
    imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/2D_106,65m2.png',
  },
  {
    id: 'm5',
    area: '121.61 m²',
    dorms: 2,
    banos: '2.5 Baños',
    extras: 'Terraza y Lavandería',
    precioDesde: '',
    imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/2D_121,61m2.png',
    agotado: true,
  },
  {
    id: 'm6',
    area: '129.42 m²',
    dorms: 2,
    banos: '2.5 Baños',
    extras: 'Terraza y Lavandería',
    precioDesde: '',
    imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/2d_129,42m2.png',
  },
  {
    id: 'm7',
    area: '150.14 m²',
    dorms: 3,
    banos: '3.5 Baños',
    extras: 'Terraza y Lavandería',
    precioDesde: '',
    imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/3D_150,14m2.png',
  },
  {
    id: 'm8',
    area: '158.77 m²',
    dorms: 3,
    banos: '3.5 Baños',
    extras: 'Terraza y Lavandería',
    precioDesde: '',
    imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/3D_158,77m2.png',
  },
];

const CALENDLY_URL = 'https://calendly.com/saul-intriago/asesoria-inmobiliaria';
const WHATSAPP_ARIENZO = '593959520325';
const LOGO_BLANCO = 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/arienzo-logo-blanco.svg';

type TipoMensajeRapido = 'bienvenida' | 'precios' | 'agendar' | 'campana';

interface ClienteBasico {
  id: string;
  nombres: string;
  apellidos?: string;
  telefono: string;
  email?: string;
  campana?: string;
  tipologia_interes?: string;
  origen_captacion?: string;
  notas: string;
}

interface ModalRespuestaRapidaProps {
  cliente: ClienteBasico;
  modoInicial: 'mensajes' | 'cotizacion';
  plantillaBienvenida: string;
  plantillaCampana: string;
  nombreRemitente: string;
  cargoRemitente: string;
  onClose: () => void;
  onActividadRegistrada: (clienteId: string, nuevaNota: string, canal: 'WhatsApp' | 'Email') => void;
}

const formatearPrecioUSD = (valor: string) => {
  const limpio = valor.replace(/\D/g, '');
  if (!limpio) return '';
  return `$${Number(limpio).toLocaleString('es-EC')}`;
};

const detectarModeloInicial = (cliente: ClienteBasico): string => {
  const textoOrigen = `${cliente.campana || ''} ${cliente.tipologia_interes || ''}`.toLowerCase();

  // 1. Si vino desde un botón de plano en la landing (ej: "Distribución de 106.65m²")
  for (const mod of MODELOS_ARIENZO) {
    const numeroArea = mod.area.replace(' m²', '').trim();
    if (textoOrigen.includes(numeroArea)) return mod.id;
  }

  // 2. Respaldo por tipología de interés
  if (textoOrigen.includes('3 dorm')) return 'm7';
  if (textoOrigen.includes('2 dorm')) return 'm3';
  return 'm1';
};

export default function ModalRespuestaRapida({
  cliente,
  modoInicial,
  plantillaBienvenida,
  plantillaCampana,
  nombreRemitente,
  cargoRemitente,
  onClose,
  onActividadRegistrada,
}: ModalRespuestaRapidaProps) {
  const [modo, setModo] = useState<'mensajes' | 'cotizacion'>(modoInicial);
  const [tipoMensaje, setTipoMensaje] = useState<TipoMensajeRapido>('bienvenida');
  const [modeloId, setModeloId] = useState<string>(() => detectarModeloInicial(cliente));
  const [preciosPorModelo, setPreciosPorModelo] = useState<Record<string, string>>(() => {
    const base: Record<string, string> = {};
    MODELOS_ARIENZO.forEach((m) => {
      base[m.id] = m.precioDesde;
    });
    return base;
  });

  const [textoWhatsApp, setTextoWhatsApp] = useState('');
  const [asuntoCorreo, setAsuntoCorreo] = useState('');
  const [notaExtraCorreo, setNotaExtraCorreo] = useState('');
  const [enviandoCorreo, setEnviandoCorreo] = useState(false);
  const [correoEnviadoOk, setCorreoEnviadoOk] = useState(false);
  const [canalMovil, setCanalMovil] = useState<'whatsapp' | 'correo'>('whatsapp');

  const primerNombre = (cliente.nombres || '').trim().split(' ')[0] || 'Cliente';
  const modeloActivo = useMemo(
    () => MODELOS_ARIENZO.find((m) => m.id === modeloId) || MODELOS_ARIENZO[0],
    [modeloId]
  );

  // Cargar precios guardados en el navegador
  useEffect(() => {
    try {
      const guardados = localStorage.getItem('arienzo_precios_modelos_crm');
      if (guardados) {
        const parsed = JSON.parse(guardados);
        setPreciosPorModelo((prev) => ({ ...prev, ...parsed }));
      }
    } catch {}
  }, []);

  const actualizarPrecioModelo = (id: string, valor: string) => {
    const soloNumeros = valor.replace(/\D/g, '');
    setPreciosPorModelo((prev) => {
      const next = { ...prev, [id]: soloNumeros };
      try {
        localStorage.setItem('arienzo_precios_modelos_crm', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Construir textos automáticamente cuando cambia modo, plantilla o modelo
  useEffect(() => {
    setCorreoEnviadoOk(false);

    if (modo === 'mensajes') {
      if (tipoMensaje === 'bienvenida') {
        setTextoWhatsApp(plantillaBienvenida.replace(/{nombre}/g, primerNombre));
        setAsuntoCorreo('Información general · Arienzo Living, Barbasquillo');
        setNotaExtraCorreo('');
      } else if (tipoMensaje === 'precios') {
        setTextoWhatsApp(
          `Con gusto, ${primerNombre}. En Arienzo Living estamos en etapa en planos (entrega en 26 meses) con departamentos desde $129.000 (1 dormitorio) hasta $300.000 (3 dormitorios), y la entrada se difiere durante la construcción. ¿Qué presupuesto aproximado o número de dormitorios tiene en mente para mostrarle las 2 mejores opciones?`
        );
        setAsuntoCorreo('Rangos de inversión · Arienzo Living, Barbasquillo');
        setNotaExtraCorreo('');
      } else if (tipoMensaje === 'agendar') {
        setTextoWhatsApp(
          `Perfecto, ${primerNombre}. Para mostrarle la disponibilidad en vivo, revisar los planos a detalle y armar una corrida a su medida, podemos hacer una presentación rápida de 15 minutos por Zoom o en nuestra oficina en Manta Business Center. Puede elegir el horario que mejor le quede aquí: ${CALENDLY_URL}`
        );
        setAsuntoCorreo('Agendar presentación · Arienzo Living');
        setNotaExtraCorreo('');
      } else if (tipoMensaje === 'campana') {
        setTextoWhatsApp(plantillaCampana.replace(/{nombre}/g, primerNombre));
        setAsuntoCorreo('Oportunidad en planos · Arienzo Living, Barbasquillo');
        setNotaExtraCorreo('');
      }
    } else {
      const precioFormateado = formatearPrecioUSD(preciosPorModelo[modeloActivo.id] || '');
      const textoPrecio = precioFormateado || '[INGRESAR PRECIO]';
      const labelDorms = modeloActivo.dorms === 1 ? '1 dormitorio' : `${modeloActivo.dorms} dormitorios`;
      const puenteCorreo = cliente.email
        ? 'También le dejé el plano de este modelo en su correo por si prefiere verlo con más calma. '
        : '';

      setTextoWhatsApp(
        `Hola ${primerNombre}, ¿qué tal? Soy Saúl, de Arienzo Living en Barbasquillo, Manta. Le comparto el resumen del modelo de ${labelDorms} (${modeloActivo.area}): arranca desde ${textoPrecio} y, como entregamos en 26 meses, la entrada se difiere en cuotas durante la construcción (y el saldo contra entrega o con crédito).\n\n${puenteCorreo}¿Le gustaría revisar en qué pisos sigue disponible o prefiere que le arme una corrida con una cuota mensual aproximada?`
      );
      setAsuntoCorreo(`Plano y referencia de inversión · Modelo ${modeloActivo.dorms}D (${modeloActivo.area}) | Arienzo Living`);
    }
  }, [modo, tipoMensaje, modeloActivo, preciosPorModelo, primerNombre, plantillaBienvenida, plantillaCampana, cliente.email]);

  const generarHTMLCorreo = (): string => {
    const enlaceWA = `https://wa.me/${WHATSAPP_ARIENZO}?text=${encodeURIComponent(
      `Hola Saúl, recibí su correo sobre Arienzo Living y deseo revisar opciones.`
    )}`;

    const firmaHTML = `
      <tr>
        <td style="padding: 28px 36px; border-top: 1px solid #EAE3DC;">
          <p style="margin: 0; font-size: 15px; font-weight: bold; color: #21242E;">${nombreRemitente}</p>
          <p style="margin: 3px 0 0 0; font-size: 11px; color: #964B36; letter-spacing: 1px; text-transform: uppercase; font-weight: bold;">${cargoRemitente}</p>
          <p style="margin: 4px 0 0 0; font-size: 12px; color: #415364;">arienzoliving.com · Manta Business Center, Torre B, Of. 801</p>
        </td>
      </tr>
      <tr>
        <td align="center" style="background-color: #21242E; padding: 16px;">
          <p style="margin: 0; font-size: 10px; color: #E8D9AD; text-transform: uppercase; letter-spacing: 1.5px;">© ${new Date().getFullYear()} Arienzo Living · Barbasquillo, Manta</p>
        </td>
      </tr>
    `;

    // === CORREO DE COTIZACIÓN POR MODELO (ESTRUCTURADO + PLANO) ===
    if (modo === 'cotizacion') {
      const precioFormateado = formatearPrecioUSD(preciosPorModelo[modeloActivo.id] || '') || 'Consultar valor vigente';
      const labelDorms = modeloActivo.dorms === 1 ? '1 Dormitorio' : `${modeloActivo.dorms} Dormitorios`;
      const notaAdicionalHTML = notaExtraCorreo.trim()
        ? `<p style="margin: 0 0 18px 0; color: #415364; font-size: 14px; line-height: 1.6; background-color: #F9F7F5; padding: 12px 16px; border-left: 3px solid #964B36; border-radius: 4px;">${notaExtraCorreo.replace(/\n/g, '<br/>')}</p>`
        : '';

      return `<!DOCTYPE html>
<html>
<body style="margin:0; padding:0; background-color:#F9F7F5; font-family:'Helvetica Neue', Helvetica, Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F9F7F5; padding:24px 10px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px; background-color:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 8px 24px rgba(0,0,0,0.08);">
          <tr>
            <td align="center" style="background-color:#964B36; padding:28px 20px;">
              <img src="${LOGO_BLANCO}" alt="Arienzo Living" width="165" style="display:block; margin:0 auto;" />
            </td>
          </tr>
          <tr>
            <td style="padding:32px 36px 16px 36px; color:#21242E;">
              <p style="margin:0 0 6px 0; font-size:11px; font-weight:bold; letter-spacing:2px; color:#964B36; text-transform:uppercase;">Referencia de Inversión · Barbasquillo, Manta</p>
              <h1 style="margin:0 0 16px 0; font-size:22px; color:#21242E;">Modelo ${labelDorms} · ${modeloActivo.area}</h1>
              <p style="margin:0 0 18px 0; color:#415364; font-size:15px; line-height:1.6;">
                Estimado(a) ${primerNombre},<br/><br/>
                Un gusto saludarle. Tal como le comenté por WhatsApp, le comparto el detalle y el plano de este modelo en <strong>Arienzo Living</strong> para que pueda revisarlo con mayor comodidad.
              </p>
              ${notaAdicionalHTML}
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FDFCFB; border:1px solid #EAE3DC; border-radius:10px; margin-bottom:22px;">
                <tr>
                  <td style="padding:14px 18px; border-bottom:1px solid #EAE3DC;">
                    <span style="font-size:11px; color:#964B36; font-weight:bold; text-transform:uppercase; letter-spacing:1px;">Distribución y Área</span><br/>
                    <span style="font-size:15px; color:#21242E; font-weight:bold;">${modeloActivo.area} · ${labelDorms} · ${modeloActivo.banos} · ${modeloActivo.extras}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:14px 18px; border-bottom:1px solid #EAE3DC;">
                    <span style="font-size:11px; color:#964B36; font-weight:bold; text-transform:uppercase; letter-spacing:1px;">Valor Referencial en Planos</span><br/>
                    <span style="font-size:18px; color:#964B36; font-weight:bold;">Desde ${precioFormateado} USD</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:14px 18px;">
                    <span style="font-size:11px; color:#964B36; font-weight:bold; text-transform:uppercase; letter-spacing:1px;">Forma de Pago y Entrega</span><br/>
                    <span style="font-size:14px; color:#415364; line-height:1.5;">Entrega en <strong>26 meses</strong>. La entrada se difiere en cuotas cómodas durante la construcción y el saldo se cancela contra entrega o mediante crédito hipotecario.</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:0 36px 24px 36px;" align="center">
              <p style="margin:0 0 10px 0; font-size:11px; font-weight:bold; letter-spacing:1.8px; color:#415364; text-transform:uppercase;">Plano Arquitectónico del Modelo</p>
              <div style="border:1px solid #EAE3DC; border-radius:10px; padding:14px; background-color:#ffffff;">
                <img src="${modeloActivo.imagen}" alt="Plano Arienzo ${modeloActivo.area}" width="100%" style="display:block; max-width:500px; height:auto; margin:0 auto;" />
              </div>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:20px 36px 32px 36px; background-color:#FDFCFB; border-top:1px solid #EAE3DC;">
              <p style="margin:0 0 18px 0; font-size:14px; color:#415364; line-height:1.5;">
                Si desea conocer en qué pisos sigue disponible este modelo o revisar una corrida financiera a su medida, puede responderme por WhatsApp o elegir un espacio de 15 minutos:
              </p>
              <a href="${enlaceWA}" style="display:inline-block; background-color:#25D366; color:#ffffff; text-decoration:none; padding:12px 24px; border-radius:30px; font-size:12px; font-weight:bold; text-transform:uppercase; letter-spacing:1px; margin:4px;">Responder por WhatsApp</a>
              <a href="${CALENDLY_URL}" style="display:inline-block; background-color:#21242E; color:#ffffff; text-decoration:none; padding:12px 24px; border-radius:30px; font-size:12px; font-weight:bold; text-transform:uppercase; letter-spacing:1px; margin:4px;">Agendar 15 min</a>
            </td>
          </tr>
          ${firmaHTML}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
    }

    // === CORREO INSTITUCIONAL LIMPIO (BIENVENIDA / PRECIOS / AGENDAR — SIN PLANOS NI BROCHURE) ===
    const bloquesMensaje: Record<TipoMensajeRapido, { titulo: string; cuerpo: string; botonTexto: string; botonUrl: string }> = {
      bienvenida: {
        titulo: 'Gracias por su interés en Arienzo Living',
        cuerpo: `Estimado(a) ${primerNombre},<br/><br/>Es un gusto saludarle. <strong>Arienzo Living</strong> es un edificio boutique de solo <strong>22 departamentos</strong> en Barbasquillo, Manta, diseñado por <strong>Diez + Muller</strong> y construido por <strong>Carrasco Suárez</strong>, con entrega planificada en 26 meses.<br/><br/>Acabo de escribirle a su WhatsApp para orientarle según lo que busca y responder cualquier inquietud de forma directa.`,
        botonTexto: 'Ver proyecto en la web',
        botonUrl: 'https://arienzoliving.com',
      },
      precios: {
        titulo: 'Rangos de inversión en etapa en planos',
        cuerpo: `Estimado(a) ${primerNombre},<br/><br/>En Arienzo Living contamos con departamentos de <strong>1, 2 y 3 dormitorios</strong> en rangos desde <strong>$129.000 hasta $300.000</strong>. Al encontrarnos en etapa en planos (entrega en 26 meses), la entrada se difiere en cuotas cómodas durante la construcción.<br/><br/>Indíqueme por WhatsApp qué área o presupuesto aproximado tiene en mente para enviarle las 2 opciones que mejor encajen.`,
        botonTexto: 'Escribirme por WhatsApp',
        botonUrl: enlaceWA,
      },
      agendar: {
        titulo: 'Presentación personalizada · 15 minutos',
        cuerpo: `Estimado(a) ${primerNombre},<br/><br/>Será un gusto mostrarle en una presentación breve de 15 minutos (por Zoom o en nuestra oficina en Manta Business Center) los planos detallados, la disponibilidad en vivo y una proyección de pagos adaptada a su preferencia.`,
        botonTexto: 'Elegir fecha y hora',
        botonUrl: CALENDLY_URL,
      },
      campana: {
        titulo: 'Beneficios vigentes en Arienzo Living',
        cuerpo: `Estimado(a) ${primerNombre},<br/><br/>Le escribo para compartirle las condiciones vigentes de nuestra etapa en planos en Barbasquillo, Manta. Quedo atento por WhatsApp si desea revisar las unidades disponibles actualmente.`,
        botonTexto: 'Consultar disponibilidad',
        botonUrl: enlaceWA,
      },
    };

    const bloque = bloquesMensaje[tipoMensaje];

    return `<!DOCTYPE html>
<html>
<body style="margin:0; padding:0; background-color:#F9F7F5; font-family:'Helvetica Neue', Helvetica, Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F9F7F5; padding:24px 10px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px; background-color:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 8px 24px rgba(0,0,0,0.08);">
          <tr>
            <td align="center" style="background-color:#21242E; padding:28px 20px;">
              <img src="${LOGO_BLANCO}" alt="Arienzo Living" width="165" style="display:block; margin:0 auto;" />
            </td>
          </tr>
          <tr>
            <td style="padding:36px; color:#21242E;">
              <p style="margin:0 0 6px 0; font-size:11px; font-weight:bold; letter-spacing:2px; color:#964B36; text-transform:uppercase;">Barbasquillo · Manta</p>
              <h1 style="margin:0 0 18px 0; font-size:21px; color:#21242E;">${bloque.titulo}</h1>
              <p style="margin:0 0 26px 0; color:#415364; font-size:15px; line-height:1.65;">${bloque.cuerpo}</p>
              <a href="${bloque.botonUrl}" style="display:inline-block; background-color:#964B36; color:#ffffff; text-decoration:none; padding:13px 26px; border-radius:30px; font-size:12px; font-weight:bold; text-transform:uppercase; letter-spacing:1px;">${bloque.botonTexto}</a>
            </td>
          </tr>
          ${firmaHTML}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  };

  const registrarEnSupabase = async (canal: 'WhatsApp' | 'Email', detalle: string) => {
    const ahora = new Date();
    const fechaFormateada = `${String(ahora.getDate()).padStart(2, '0')}/${String(ahora.getMonth() + 1).padStart(2, '0')}/${ahora.getFullYear()} ${ahora.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })}`;
    const icono = canal === 'WhatsApp' ? '💬' : '📧';
    const notaFinal = `[${fechaFormateada}] ${icono} ${canal}: ${detalle}\n\n${cliente.notas || ''}`;

    await supabase.from('clientes').update({ notas: notaFinal }).eq('id', cliente.id);
    await supabase.from('registro_llamadas').insert([
      {
        cliente_id: cliente.id,
        agente: nombreRemitente,
        tipo_contacto: canal,
        resultado: 'Enviado',
        notas: detalle,
      },
    ]);

    onActividadRegistrada(cliente.id, notaFinal, canal);
  };

  const dispararWhatsApp = async () => {
    if (!cliente.telefono) {
      alert('Este prospecto no tiene número de teléfono registrado.');
      return;
    }
    if (modo === 'cotizacion' && textoWhatsApp.includes('[INGRESAR PRECIO]')) {
      alert('Por favor ingresa el precio "desde" del modelo antes de abrir WhatsApp.');
      return;
    }

    let num = cliente.telefono.replace(/\D/g, '');
    if (num.startsWith('09') && num.length === 10) num = '593' + num.substring(1);

    window.open(`https://wa.me/${num}?text=${encodeURIComponent(textoWhatsApp)}`, '_blank');

    const etiquetaDetalle =
      modo === 'cotizacion'
        ? `Cotización Modelo ${modeloActivo.dorms}D (${modeloActivo.area})`
        : `Plantilla "${tipoMensaje}"`;

    try {
      await registrarEnSupabase('WhatsApp', etiquetaDetalle);
    } catch (e) {
      console.error('Error registrando WhatsApp:', e);
    }
  };

  const dispararCorreo = async (saltarConfirmacion = false): Promise<boolean> => {
    if (!cliente.email) {
      alert('Este prospecto no tiene correo electrónico registrado.');
      return false;
    }
    if (modo === 'cotizacion' && !preciosPorModelo[modeloActivo.id]) {
      alert('Ingresa el precio "desde" de este modelo para incluirlo en el correo.');
      return false;
    }
    if (!saltarConfirmacion) {
      const ok = window.confirm(`¿Enviar correo "${asuntoCorreo}" a ${cliente.email}?`);
      if (!ok) return false;
    }

    setEnviandoCorreo(true);
    try {
      const htmlCuerpo = generarHTMLCorreo();
      const response = await fetch('/api/enviar-correo-crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cliente.email,
          asunto: asuntoCorreo,
          htmlCuerpo,
        }),
      });

      if (!response.ok) {
        alert('Error al enviar el correo desde el servidor.');
        return false;
      }

      const etiquetaDetalle =
        modo === 'cotizacion'
          ? `Correo con Plano · Modelo ${modeloActivo.dorms}D (${modeloActivo.area})`
          : `Correo Enviado · ${asuntoCorreo}`;

      await registrarEnSupabase('Email', etiquetaDetalle);
      setCorreoEnviadoOk(true);
      return true;
    } catch (e) {
      alert('Error de conexión al enviar correo.');
      return false;
    } finally {
      setEnviandoCorreo(false);
    }
  };

  const dispararAmbos = async () => {
    if (!cliente.email) {
      await dispararWhatsApp();
      return;
    }
    const ok = await dispararCorreo(true);
    if (ok) {
      await dispararWhatsApp();
    }
  };

  const htmlPreview = useMemo(() => generarHTMLCorreo(), [modo, tipoMensaje, modeloActivo, preciosPorModelo, notaExtraCorreo, primerNombre, nombreRemitente, cargoRemitente]);

  return (
    <div
      className="fixed inset-0 bg-[#21242E]/85 z-[95] flex items-center justify-center p-2 md:p-4 backdrop-blur-sm animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-[#F9F7F5] rounded-2xl shadow-2xl w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden border border-neutral-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* CABECERA */}
        <div className="bg-[#21242E] px-5 py-4 flex items-center justify-between flex-shrink-0">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E8D9AD]">
              Centro de Respuesta Rápida · Arienzo
            </span>
            <h2 className="text-base md:text-lg font-bold text-white mt-0.5 flex flex-wrap items-center gap-2">
              {cliente.nombres} {cliente.apellidos || ''}
              {cliente.campana && (
                <span className="text-[10px] font-bold bg-[#964B36] text-white px-2 py-0.5 rounded-full">
                  Origen: {cliente.campana}
                </span>
              )}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            ✕
          </button>
        </div>

        {/* SELECTOR PRINCIPAL DE MODO */}
        <div className="bg-white border-b border-neutral-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
          <div className="flex bg-[#dce3eb]/60 p-1 rounded-xl">
            <button
              onClick={() => setModo('mensajes')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                modo === 'mensajes'
                  ? 'bg-[#21242E] text-white shadow-sm'
                  : 'text-[#415364] hover:text-[#21242E]'
              }`}
            >
              💬 Mensajes y Bienvenida
            </button>
            <button
              onClick={() => setModo('cotizacion')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                modo === 'cotizacion'
                  ? 'bg-[#964B36] text-white shadow-sm'
                  : 'text-[#415364] hover:text-[#964B36]'
              }`}
            >
              📐 Cotización por Modelo (WA + Correo con Plano)
            </button>
          </div>

          <div className="text-[11px] text-[#415364]/70 font-medium flex items-center gap-3">
            <span>📱 {cliente.telefono || 'Sin teléfono'}</span>
            <span>✉️ {cliente.email || 'Sin correo'}</span>
          </div>
        </div>

        {/* BARRA DE OPCIONES SEGÚN MODO */}
        <div className="bg-white border-b border-neutral-200 px-5 py-3 flex-shrink-0">
          {modo === 'mensajes' ? (
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'bienvenida', label: '1. Bienvenida (Zona)' },
                { id: 'precios', label: '2. Precios ($129k–$300k)' },
                { id: 'agendar', label: '3. Agendar Presentación' },
                { id: 'campana', label: '4. Campaña' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setTipoMensaje(item.id as TipoMensajeRapido)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                    tipoMensaje === item.id
                      ? 'bg-[#25D366]/15 border-[#25D366] text-[#128C7E] shadow-sm'
                      : 'bg-neutral-50 border-neutral-200 text-[#415364] hover:bg-neutral-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-6">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#415364]/70 mb-1">
                  Seleccionar Modelo de Departamento
                </label>
                <select
                  value={modeloId}
                  onChange={(e) => setModeloId(e.target.value)}
                  className="w-full bg-[#F9F7F5] border border-[#964B36]/40 rounded-xl px-3 py-2.5 text-xs font-bold text-[#21242E] outline-none focus:border-[#964B36]"
                >
                  {MODELOS_ARIENZO.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.dorms} Dorm. · {m.area} ({m.banos}){m.agotado ? ' — AGOTADO' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-3">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#964B36] mb-1">
                  Precio desde (USD) *
                </label>
                <input
                  type="text"
                  placeholder="Ej: 185000"
                  value={preciosPorModelo[modeloActivo.id] || ''}
                  onChange={(e) => actualizarPrecioModelo(modeloActivo.id, e.target.value)}
                  className="w-full bg-amber-50/70 border border-[#964B36]/40 rounded-xl px-3 py-2.5 text-xs font-bold text-[#21242E] outline-none focus:border-[#964B36]"
                />
              </div>
              <div className="md:col-span-3 text-[10px] text-[#415364]/70 leading-snug">
                {modeloActivo.agotado ? (
                  <span className="inline-block bg-red-100 text-red-700 font-bold px-2.5 py-1.5 rounded-lg">
                    ⚠️ Modelo marcado como Agotado
                  </span>
                ) : (
                  <span>El precio se guarda automáticamente para este modelo.</span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* CONMUTADOR MÓVIL */}
        <div className="flex md:hidden bg-white border-b border-neutral-200 p-2 gap-2 flex-shrink-0">
          <button
            onClick={() => setCanalMovil('whatsapp')}
            className={`flex-1 py-2 rounded-lg text-xs font-bold ${
              canalMovil === 'whatsapp' ? 'bg-[#25D366] text-white' : 'bg-neutral-100 text-[#415364]'
            }`}
          >
            WhatsApp (Solo Texto)
          </button>
          <button
            onClick={() => setCanalMovil('correo')}
            className={`flex-1 py-2 rounded-lg text-xs font-bold ${
              canalMovil === 'correo' ? 'bg-[#964B36] text-white' : 'bg-neutral-100 text-[#415364]'
            }`}
          >
            Correo {modo === 'cotizacion' ? '+ Plano' : ''}
          </button>
        </div>

        {/* CUERPO DIVIDIDO: WHATSAPP (IZQUIERDA) + CORREO CON PLANO (DERECHA) */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12 min-h-0">
          {/* COLUMNA WHATSAPP */}
          <div
            className={`md:col-span-5 p-5 bg-white border-r border-neutral-200 flex flex-col gap-3 ${
              canalMovil === 'correo' ? 'hidden md:flex' : 'flex'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#128C7E]">
                WhatsApp · Solo Texto
              </span>
              <span className="text-[10px] font-bold bg-[#25D366]/10 text-[#128C7E] px-2 py-0.5 rounded-full">
                Sin imágenes ni PDF
              </span>
            </div>

            <textarea
              rows={9}
              value={textoWhatsApp}
              onChange={(e) => setTextoWhatsApp(e.target.value)}
              className="w-full flex-1 bg-[#E7F8EE]/50 border border-[#25D366]/40 rounded-xl p-3.5 text-xs text-[#21242E] leading-relaxed outline-none focus:border-[#128C7E] resize-none"
            />

            {modo === 'cotizacion' && (
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#415364]/70 mb-1">
                  Nota personal opcional para el correo (ej: pisos disponibles)
                </label>
                <input
                  type="text"
                  value={notaExtraCorreo}
                  onChange={(e) => setNotaExtraCorreo(e.target.value)}
                  placeholder="Ej: Actualmente nos queda disponible en piso 3 y piso 5..."
                  className="w-full bg-[#F9F7F5] border border-neutral-300 rounded-xl px-3 py-2 text-xs text-[#21242E] outline-none focus:border-[#964B36]"
                />
              </div>
            )}

            <button
              onClick={dispararWhatsApp}
              className="w-full py-3 bg-[#25D366] hover:bg-[#1DA851] text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-sm transition-colors"
            >
              Abrir WhatsApp con este Texto
            </button>
          </div>

          {/* COLUMNA CORREO ESTRUCTURADO + PLANO */}
          <div
            className={`md:col-span-7 p-4 bg-[#dce3eb]/60 flex flex-col gap-3 overflow-y-auto ${
              canalMovil === 'whatsapp' ? 'hidden md:flex' : 'flex'
            }`}
          >
            <div className="flex items-center justify-between gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-neutral-200">
              <div className="flex-1 min-w-0">
                <span className="block text-[9px] font-bold uppercase tracking-wider text-[#964B36]">
                  Asunto del correo {modo === 'cotizacion' ? '(Incluye Plano del Modelo)' : '(Sin PDF ni Planos)'}
                </span>
                <input
                  type="text"
                  value={asuntoCorreo}
                  onChange={(e) => setAsuntoCorreo(e.target.value)}
                  className="w-full text-xs font-bold text-[#21242E] outline-none bg-transparent mt-0.5"
                />
              </div>
              {correoEnviadoOk && (
                <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full shrink-0">
                  ✅ Enviado
                </span>
              )}
            </div>

            <div className="flex-1 bg-white rounded-xl border border-neutral-300 overflow-y-auto shadow-inner min-h-[300px]">
              <div dangerouslySetInnerHTML={{ __html: htmlPreview }} />
            </div>
          </div>
        </div>

        {/* PIE CON BOTONES DE DISPARO */}
        <div className="bg-white border-t border-neutral-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2.5 text-xs font-bold text-[#415364] border border-neutral-200 rounded-xl hover:bg-neutral-50"
          >
            Cerrar
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => dispararCorreo(false)}
              disabled={enviandoCorreo || !cliente.email}
              className="px-4 py-2.5 bg-[#415364] hover:bg-[#21242E] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors disabled:opacity-40"
            >
              {enviandoCorreo ? 'Enviando...' : modo === 'cotizacion' ? 'Solo Enviar Correo + Plano' : 'Solo Enviar Correo'}
            </button>

            <button
              onClick={dispararAmbos}
              disabled={enviandoCorreo}
              className="px-5 py-2.5 bg-[#964B36] hover:bg-[#7d3e2c] text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-md transition-colors disabled:opacity-50"
            >
              {enviandoCorreo
                ? 'Enviando...'
                : cliente.email
                  ? 'Enviar Correo y Abrir WhatsApp'
                  : 'Abrir WhatsApp'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}