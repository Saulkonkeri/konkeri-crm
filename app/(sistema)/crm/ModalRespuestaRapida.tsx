'use client';

import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase';

export interface ModeloArienzoCRM {
  id: string;
  area: string;
  areaNum: number;
  dorms: number;
  banos: string;
  extras: string;
  imagen: string;
}

interface PropiedadInventario {
  id: string;
  unidad?: string;
  numero?: string;
  piso?: string | number;
  categoria?: string;
  tipo?: string;
  tipologia?: string;
  area_total?: number | string;
  precio?: number | string;
  vista?: string;
  estado?: string;
}

interface PlantillaMensaje {
  id: string;
  label: string;
  whatsapp: string;
  asunto: string;
  tituloCorreo?: string;
  cuerpoCorreo?: string;
  botonTexto?: string;
  botonTipo?: 'wa' | 'calendly' | 'web';
  esPersonalizada?: boolean;
}

interface AlmacenPlantillas {
  overrides: Record<string, { label: string; whatsapp: string; asunto: string }>;
  custom: PlantillaMensaje[];
}

const STORAGE_KEY_PLANTILLAS = 'arienzo_crm_plantillas_rapidas_v1';

const MODELOS_ARIENZO: ModeloArienzoCRM[] = [
  {
    id: 'm1',
    area: '69.43 m²',
    areaNum: 69.43,
    dorms: 1,
    banos: '1.5 Baños',
    extras: 'Terraza y Lavandería',
    imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/1D_%2069,43m2.png',
  },
  {
    id: 'm2',
    area: '86.78 m²',
    areaNum: 86.78,
    dorms: 1,
    banos: '1.5 Baños',
    extras: 'Terraza y Lavandería',
    imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/1D_86,78m2.png',
  },
  {
    id: 'm3',
    area: '100.02 m²',
    areaNum: 100.02,
    dorms: 2,
    banos: '2 Baños',
    extras: 'Terraza y Lavandería',
    imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/2D_100.2m2.png',
  },
  {
    id: 'm4',
    area: '106.65 m²',
    areaNum: 106.65,
    dorms: 2,
    banos: '2.5 Baños',
    extras: 'Terraza y Lavandería',
    imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/2D_106,65m2.png',
  },
  {
    id: 'm5',
    area: '121.61 m²',
    areaNum: 121.61,
    dorms: 2,
    banos: '2.5 Baños',
    extras: 'Terraza y Lavandería',
    imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/2D_121,61m2.png',
  },
  {
    id: 'm6',
    area: '129.42 m²',
    areaNum: 129.42,
    dorms: 2,
    banos: '2.5 Baños',
    extras: 'Terraza y Lavandería',
    imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/2d_129,42m2.png',
  },
  {
    id: 'm7',
    area: '150.14 m²',
    areaNum: 150.14,
    dorms: 3,
    banos: '3.5 Baños',
    extras: 'Terraza y Lavandería',
    imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/3D_150,14m2.png',
  },
  {
    id: 'm8',
    area: '158.77 m²',
    areaNum: 158.77,
    dorms: 3,
    banos: '3.5 Baños',
    extras: 'Terraza y Lavandería',
    imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/3D_158,77m2.png',
  },
];

const CALENDLY_URL = 'https://calendly.com/saul-intriago/asesoria-inmobiliaria';
const WHATSAPP_ARIENZO = '593959520325';
const LOGO_BLANCO = 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/arienzo-logo-blanco.svg';
const ARTE_NAVIDAD_EMAIL =
  'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/documentos-publicos/arte%20navidad%20promo%20para%20email.jpg';

type TipoListaPrecio = 'lista1' | 'lista0';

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

const formatearPrecioUSD = (valor: string | number) => {
  const num = typeof valor === 'number' ? Math.round(valor) : Number(String(valor).replace(/\D/g, ''));
  if (!num || Number.isNaN(num)) return '';
  return `$${num.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
};

const limpiarEstado = (estado?: string) =>
  String(estado || '').replace(/['"]/g, '').toLowerCase().trim();

const esLocalComercial = (prop: PropiedadInventario) => {
  const unidadStr = String(prop.unidad || prop.numero || '').toUpperCase().trim();
  const categoriaStr = String(prop.categoria || '').toUpperCase().trim();
  const tipologiaStr = String(prop.tipologia || '').toUpperCase().trim();
  const tipoStr = String(prop.tipo || '').toUpperCase().trim();

  return (
    categoriaStr === 'COMERCIO' ||
    categoriaStr === 'COMERCIAL' ||
    tipoStr === 'LOCAL' ||
    tipologiaStr === 'LOCAL' ||
    unidadStr.startsWith('PB') ||
    unidadStr.startsWith('LOCAL')
  );
};

const obtenerNombreUnidad = (prop: PropiedadInventario) =>
  String(prop.unidad || prop.numero || '').replace(/unidad/gi, '').replace(/u\./gi, '').trim();

const obtenerPisoUnidad = (prop: PropiedadInventario) => {
  if (prop.piso) return `Piso ${prop.piso}`;
  const nombre = obtenerNombreUnidad(prop);
  const primerDigito = nombre.charAt(0);
  return /^\d$/.test(primerDigito) ? `Piso ${primerDigito}` : '';
};

const asociarModeloPorArea = (areaTotal?: number | string): string | null => {
  const area = Number(String(areaTotal || '').replace(',', '.'));
  if (!area || Number.isNaN(area)) return null;

  let mejorId: string | null = null;
  let menorDiferencia = Infinity;

  for (const mod of MODELOS_ARIENZO) {
    const diff = Math.abs(area - mod.areaNum);
    if (diff < menorDiferencia) {
      menorDiferencia = diff;
      mejorId = mod.id;
    }
  }

  return menorDiferencia <= 2.5 ? mejorId : null;
};

const detectarModeloInicial = (cliente: ClienteBasico): string => {
  const textoOrigen = `${cliente.campana || ''} ${cliente.tipologia_interes || ''}`.toLowerCase();

  for (const mod of MODELOS_ARIENZO) {
    const numeroArea = mod.area.replace(' m²', '').trim();
    if (textoOrigen.includes(numeroArea)) return mod.id;
  }

  if (textoOrigen.includes('3 dorm')) return 'm7';
  if (textoOrigen.includes('2 dorm')) return 'm3';
  return 'm1';
};

const detectarInteresTextoInicial = (cliente: ClienteBasico): string => {
  const textoOrigen = `${cliente.tipologia_interes || ''} ${cliente.campana || ''}`.toLowerCase();
  if (textoOrigen.includes('3 dorm') || textoOrigen.includes('3d')) return 'un departamento de 3 dormitorios';
  if (textoOrigen.includes('2 dorm') || textoOrigen.includes('2d')) return 'un departamento de 2 dormitorios';
  if (textoOrigen.includes('1 dorm') || textoOrigen.includes('1d') || textoOrigen.includes('suite'))
    return 'un departamento de 1 dormitorio';
  if (textoOrigen.includes('local')) return 'un local comercial';
  return 'un departamento en Arienzo Living';
};

const aplicarVariables = (
  texto: string,
  vars: { nombre: string; asesor: string; interes: string }
): string => {
  return texto
    .replace(/{nombre}/gi, vars.nombre)
    .replace(/{asesor}/gi, vars.asesor)
    .replace(/{interes}/gi, vars.interes);
};

const leerAlmacenPlantillas = (): AlmacenPlantillas => {
  if (typeof window === 'undefined') return { overrides: {}, custom: [] };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PLANTILLAS);
    if (!raw) return { overrides: {}, custom: [] };
    const parsed = JSON.parse(raw);
    return {
      overrides: parsed?.overrides && typeof parsed.overrides === 'object' ? parsed.overrides : {},
      custom: Array.isArray(parsed?.custom) ? parsed.custom : [],
    };
  } catch {
    return { overrides: {}, custom: [] };
  }
};

const guardarAlmacenPlantillas = (data: AlmacenPlantillas) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_PLANTILLAS, JSON.stringify(data));
  } catch (err) {
    console.error('No se pudo guardar plantillas en localStorage:', err);
  }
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
  const [tipoMensaje, setTipoMensaje] = useState<string>('bienvenida');
  const [interesEditable, setInteresEditable] = useState<string>(() => detectarInteresTextoInicial(cliente));
  const [modeloId, setModeloId] = useState<string>(() => detectarModeloInicial(cliente));
  const [listaPrecio, setListaPrecio] = useState<TipoListaPrecio>('lista1');
  const [unidadSeleccionadaId, setUnidadSeleccionadaId] = useState<string | null>(null);
  const [precioEditado, setPrecioEditado] = useState<string>('');

  const [almacenPlantillas, setAlmacenPlantillas] = useState<AlmacenPlantillas>({ overrides: {}, custom: [] });
  const [modoEditor, setModoEditor] = useState<'cerrado' | 'editar' | 'crear'>('cerrado');
  const [formLabel, setFormLabel] = useState('');
  const [formWhatsapp, setFormWhatsapp] = useState('');
  const [formAsunto, setFormAsunto] = useState('');
  const [guardadoPlantillaOk, setGuardadoPlantillaOk] = useState(false);

  const [propiedades, setPropiedades] = useState<PropiedadInventario[]>([]);
  const [cargandoInventario, setCargandoInventario] = useState<boolean>(true);

  const [textoWhatsApp, setTextoWhatsApp] = useState('');
  const [asuntoCorreo, setAsuntoCorreo] = useState('');
  const [notaExtraCorreo, setNotaExtraCorreo] = useState('');
  const [enviandoCorreo, setEnviandoCorreo] = useState(false);
  const [correoEnviadoOk, setCorreoEnviadoOk] = useState(false);
  const [copiadoOk, setCopiadoOk] = useState(false);
  const [canalMovil, setCanalMovil] = useState<'whatsapp' | 'correo'>('whatsapp');

  const primerNombre = (cliente.nombres || '').trim().split(' ')[0] || 'Cliente';
  const primerNombreRemitente = (nombreRemitente || 'Saúl').trim().split(' ')[0] || 'Saúl';
  const interesTxt = interesEditable.trim() || 'un departamento en Arienzo Living';

  const modeloActivo = useMemo(
    () => MODELOS_ARIENZO.find((m) => m.id === modeloId) || MODELOS_ARIENZO[0],
    [modeloId]
  );

  // Cargar plantillas guardadas en localStorage al abrir el modal
  useEffect(() => {
    setAlmacenPlantillas(leerAlmacenPlantillas());
  }, []);

  // Plantillas base por defecto (14)
  const plantillasBase: PlantillaMensaje[] = useMemo(
    () => [
      {
        id: 'bienvenida',
        label: '1. Bienvenida',
        whatsapp: plantillaBienvenida,
        asunto: 'Información general · Arienzo Living, Barbasquillo',
        tituloCorreo: 'Gracias por su interés en Arienzo Living',
        cuerpoCorreo:
          'Estimado(a) {nombre},<br/><br/>Es un gusto saludarle. <strong>Arienzo Living</strong> es un edificio boutique de solo <strong>22 departamentos</strong> en Barbasquillo, Manta, diseñado por <strong>Diez + Muller</strong>, con entrega planificada en 26 meses.<br/><br/>Acabo de escribirle a su WhatsApp para orientarle según lo que busca y responder cualquier inquietud de forma directa.',
        botonTexto: 'Ver proyecto en la web',
        botonTipo: 'web',
      },
      {
        id: 'bienvenida_directa',
        label: '2. Bienvenida Directa',
        whatsapp:
          'Hola {nombre}, un gusto saludarle. Soy {asesor} de Arienzo Living, un proyecto boutique de solo 22 departamentos en Barbasquillo, Manta. Vi que nos llegó su interés por {interes}.\n\nPara ir directo a lo que necesita, cuénteme qué busca o qué presupuesto tiene en mente. ¿Le parece si coordinamos una llamada breve o una reunión corta para revisarlo?',
        asunto: 'Opciones disponibles ({interes}) · Arienzo Living',
        tituloCorreo: 'Opciones disponibles en Arienzo Living',
        cuerpoCorreo:
          'Estimado(a) {nombre},<br/><br/>Un gusto saludarle. Vi que nos llegó su interés por <strong>{interes}</strong> en <strong>Arienzo Living</strong>, un proyecto boutique de solo 22 departamentos en Barbasquillo, Manta.<br/><br/>Para ir directo a lo que necesita, cuénteme qué busca o qué presupuesto tiene en mente. ¿Le parece si coordinamos una llamada breve o una reunión corta para revisarlo?',
        botonTexto: 'Agendar 15 min',
        botonTipo: 'calendly',
      },
      {
        id: 'precios',
        label: '3. Precios ($129k–$270k)',
        whatsapp:
          'Con gusto, {nombre}. En Arienzo Living estamos en etapa en planos (entrega en 26 meses) con departamentos desde $129.000 (1 dormitorio) hasta $270.000 (3 dormitorios), y la entrada se difiere durante la construcción. ¿Qué presupuesto aproximado o número de dormitorios tiene en mente para mostrarle las 2 mejores opciones?',
        asunto: 'Rangos de inversión · Arienzo Living, Barbasquillo',
        tituloCorreo: 'Rangos de inversión en etapa en planos',
        cuerpoCorreo:
          'Estimado(a) {nombre},<br/><br/>En Arienzo Living contamos con departamentos de <strong>1, 2 y 3 dormitorios</strong> en rangos desde <strong>$129.000 hasta $270.000</strong>. Al encontrarnos en etapa en planos (entrega en 26 meses), la entrada se difiere en cuotas cómodas durante la construcción.<br/><br/>Indíqueme por WhatsApp qué área o presupuesto aproximado tiene en mente para enviarle las 2 opciones que mejor encajen.',
        botonTexto: 'Escribirme por WhatsApp',
        botonTipo: 'wa',
      },
      {
        id: 'forma_pago',
        label: '4. Forma de Pago',
        whatsapp:
          'Claro, {nombre}. Al estar en etapa en planos (entrega en 26 meses), la estructura es muy cómoda: se bloquea la unidad con $2.500 de reserva, se completa una cuota inicial a la firma de promesa, el saldo de entrada se difiere en cuotas mensuales durante la construcción y el resto se paga contra entrega o con crédito hipotecario.\n\n¿Con qué cuota mensual aproximada se sentiría cómodo para armarle una proyección personalizada?',
        asunto: 'Forma de pago y financiamiento · Arienzo Living',
        tituloCorreo: 'Estructura de pago en etapa en planos',
        cuerpoCorreo:
          'Estimado(a) {nombre},<br/><br/>Comprar en planos en <strong>Arienzo Living</strong> (entrega en 26 meses) le permite estructurar su inversión de forma flexible:<br/><br/>• <strong>Reserva:</strong> $2.500 para bloquear la unidad.<br/>• <strong>Cuota inicial:</strong> a la firma de promesa de compraventa.<br/>• <strong>Diferido en obra:</strong> cuotas mensuales cómodas durante la construcción.<br/>• <strong>Saldo final:</strong> contra entrega o mediante crédito hipotecario.<br/><br/>Si me indica qué cuota mensual aproximada prefiere, le preparo una corrida personalizada sin compromiso.',
        botonTexto: 'Pedir corrida por WhatsApp',
        botonTipo: 'wa',
      },
      {
        id: 'agendar',
        label: '5. Agendar Cita',
        whatsapp: `Perfecto, {nombre}. Para mostrarle la disponibilidad en vivo, revisar los planos a detalle y armar una corrida a su medida, podemos hacer una presentación rápida de 15 minutos por Zoom o en nuestra oficina en Manta Business Center. Puede elegir el horario que mejor le quede aquí: ${CALENDLY_URL}`,
        asunto: 'Agendar presentación · Arienzo Living',
        tituloCorreo: 'Presentación personalizada · 15 minutos',
        cuerpoCorreo:
          'Estimado(a) {nombre},<br/><br/>Será un gusto mostrarle en una presentación breve de 15 minutos (por Zoom o en nuestra oficina en Manta Business Center) los planos detallados, la disponibilidad en vivo y una proyección de pagos adaptada a su preferencia.',
        botonTexto: 'Elegir fecha y hora',
        botonTipo: 'calendly',
      },
      {
        id: 'seguimiento',
        label: '6. Seguimiento',
        whatsapp:
          'Hola {nombre}, ¿cómo le va? Le saluda {asesor} de Arienzo Living. Solo pasaba a confirmar si pudo revisar la información que le compartí o si prefiere que evaluemos otra tipología/plan de pagos.\n\n¿Sigue buscando opción en Manta o por ahora dejó el tema en pausa?',
        asunto: 'Seguimiento · Arienzo Living, Barbasquillo',
        tituloCorreo: 'Seguimiento · Arienzo Living, Barbasquillo',
        cuerpoCorreo:
          'Estimado(a) {nombre},<br/><br/>Espero que se encuentre muy bien. Quería confirmar si pudo revisar la información de <strong>Arienzo Living</strong> o si le gustaría evaluar otra distribución o plan de pagos.<br/><br/>Quedo atento por WhatsApp para ayudarle cuando mejor le convenga.',
        botonTexto: 'Responder por WhatsApp',
        botonTipo: 'wa',
      },
      {
        id: 'campana',
        label: '7. Campaña',
        whatsapp: plantillaCampana,
        asunto: 'Oportunidad en planos · Arienzo Living, Barbasquillo',
        tituloCorreo: 'Beneficios vigentes en Arienzo Living',
        cuerpoCorreo:
          'Estimado(a) {nombre},<br/><br/>Le escribo para compartirle las condiciones vigentes de nuestra etapa en planos en Barbasquillo, Manta. Quedo atento por WhatsApp si desea revisar las unidades disponibles actualmente.',
        botonTexto: 'Consultar disponibilidad',
        botonTipo: 'wa',
      },
      {
        id: 'lead_repetido',
        label: '8. Lead Repetido',
        whatsapp:
          'Hola {nombre}, ¿cómo le va? Le saluda nuevamente {asesor} de Arienzo Living en Barbasquillo. Vimos que nos volvió a llegar su registro y qué gusto que siga considerando el proyecto.\n\nCuénteme qué presupuesto tiene en mente en este momento para mostrarle un par de buenas opciones y estructurar una propuesta a su medida. ¿Le queda bien coordinar una pequeña llamada o una reunión?',
        asunto: 'Unidades disponibles · Arienzo Living, Barbasquillo',
        tituloCorreo: 'Unidades disponibles en Arienzo Living',
        cuerpoCorreo:
          'Estimado(a) {nombre},<br/><br/>Vimos que nos volvió a llegar su registro y qué gusto que siga considerando <strong>Arienzo Living</strong> (Barbasquillo, Manta).<br/><br/>Cuénteme qué presupuesto tiene en mente en este momento para mostrarle un par de buenas opciones y estructurar una propuesta a su medida. ¿Le queda bien coordinar una pequeña llamada o una reunión?',
        botonTexto: 'Agendar reunión',
        botonTipo: 'calendly',
      },
      {
        id: 'sin_respuesta',
        label: '9. Sin Respuesta',
        whatsapp:
          'Hola {nombre}, ¿cómo le va? Le saluda {asesor} de Arienzo Living en Barbasquillo, Manta. Estuve tratando de comunicarme con usted para compartirle la información del proyecto.\n\n¿Podría confirmarme por aquí si sigue interesado o a qué hora prefiere que conversemos?',
        asunto: 'Información sobre Arienzo Living · Barbasquillo, Manta',
        tituloCorreo: 'Información sobre Arienzo Living · Barbasquillo, Manta',
        cuerpoCorreo:
          'Estimado(a) {nombre},<br/><br/>Estuve tratando de comunicarme con usted estos días para compartirle la información y disponibilidad actual de <strong>Arienzo Living</strong> en Barbasquillo, Manta.<br/><br/>Por favor confírmeme si sigue evaluando opciones en la zona o a qué hora prefiere que conversemos.',
        botonTexto: 'Responder por WhatsApp',
        botonTipo: 'wa',
      },
      {
        id: 'post_info',
        label: '10. Post-Info',
        whatsapp:
          'Hola {nombre}, ¿cómo le va? Le saluda {asesor} de Arienzo Living. Le escribo sobre la información que le compartí del proyecto para saber qué le pareció.\n\nCuénteme si mantiene el interés en avanzar o si prefiere que conversemos unos minutos para revisar números y disponibilidad.',
        asunto: '¿Qué le pareció la información? · Arienzo Living, Barbasquillo',
        tituloCorreo: '¿Qué le pareció la propuesta de Arienzo Living?',
        cuerpoCorreo:
          'Estimado(a) {nombre},<br/><br/>Le escribo sobre la información que le compartí de <strong>Arienzo Living</strong> en Barbasquillo, Manta, para saber qué le pareció.<br/><br/>Cuénteme si mantiene el interés en avanzar o si prefiere que conversemos unos minutos para revisar los números y la disponibilidad actual.',
        botonTexto: 'Conversar por WhatsApp',
        botonTipo: 'wa',
      },
      {
        id: 'reserva',
        label: '11. Reserva ($2.500)',
        whatsapp:
          'Hola {nombre}, ¿cómo le va? Le saluda {asesor} de Arienzo Living en Barbasquillo, Manta. Quería comentarle que aún puede ser parte de Arienzo Living.\n\nEs muy sencillo: escoge el modelo de 1, 2 o 3 dormitorios y el piso disponible que más le guste, reserva con $2.500 y listo, ya asegura su departamento.\n\n¿Le gustaría que revisemos qué unidades siguen disponibles en este momento?',
        asunto: 'Asegure su departamento con $2.500 · Arienzo Living, Barbasquillo',
        tituloCorreo: 'Asegure su departamento con $2.500 · Arienzo Living',
        cuerpoCorreo:
          'Estimado(a) {nombre},<br/><br/>Es un gusto saludarle. Quería comentarle que aún puede ser parte de <strong>Arienzo Living</strong> en Barbasquillo, Manta.<br/><br/>Es muy sencillo: escoge el modelo de <strong>1, 2 o 3 dormitorios</strong> y el piso disponible que más le guste, reserva con <strong>$2.500</strong> y listo, ya asegura su departamento.<br/><br/>Escríbame por WhatsApp si desea que revisemos qué unidades siguen disponibles en este momento.',
        botonTexto: 'Consultar disponibilidad',
        botonTipo: 'wa',
      },
      {
        id: 'otra_ciudad',
        label: '12. Otra Ciudad',
        whatsapp:
          'Hola {nombre}, ¿cómo le va? Soy {asesor} de Arienzo Living, un proyecto boutique de solo 22 departamentos en Barbasquillo, Manta. Vi que nos llegó su interés por el proyecto y será un gusto orientarle.\n\nPor cierto, ¿desde qué ciudad nos escribe? Así le comparto la información enfocada en lo que busca, ya sea para inversión o para disfrutar en Manta.',
        asunto: 'Arienzo Living · Barbasquillo, Manta',
        tituloCorreo: 'Bienvenido a Arienzo Living · Barbasquillo, Manta',
        cuerpoCorreo:
          'Estimado(a) {nombre},<br/><br/>Es un gusto saludarle. Vi que nos llegó su interés por <strong>Arienzo Living</strong>, nuestro proyecto boutique de solo <strong>22 departamentos</strong> en Barbasquillo, Manta.<br/><br/>Cuénteme desde qué ciudad nos escribe y si lo está evaluando como inversión o para disfrutar en Manta, para compartirle las opciones que mejor encajen con usted.',
        botonTexto: 'Responder por WhatsApp',
        botonTipo: 'wa',
      },
      {
        id: 'activar_chat',
        label: '13. Activar Chat',
        whatsapp:
          '¡Qué excelente, {nombre}! Para mostrarle justo las opciones que mejor encajan con usted y no llenarle de información innecesaria, cuénteme: ¿lo está evaluando para vivir, vacacionar o como inversión en Manta?\n\nSegún eso le indico qué unidades siguen disponibles y cómo funciona el plan de pagos.',
        asunto: 'Opciones a su medida · Arienzo Living, Barbasquillo',
        tituloCorreo: 'Opciones a su medida en Arienzo Living',
        cuerpoCorreo:
          'Estimado(a) {nombre},<br/><br/>Para mostrarle justo las opciones de <strong>Arienzo Living</strong> que mejor encajan con usted, cuénteme si lo está evaluando para vivir, vacacionar o como inversión en Manta.<br/><br/>Según eso le indico qué unidades siguen disponibles y cómo funciona el plan de pagos.',
        botonTexto: 'Conversar por WhatsApp',
        botonTipo: 'wa',
      },
      {
        id: 'promo_navidad',
        label: '14. 🎄 Promo Navidad',
        whatsapp:
          'Hola {nombre}, ¿cómo le va? Le saluda {asesor} de *Arienzo Living* en Barbasquillo, Manta.\n\n🎄 Esta Navidad, *ARIENZO LIVING* tiene un regalo especial para usted:\nEscoja su departamento ideal de *1, 2 o 3 dormitorios*, reserve con *$2.500* y reciba un *sistema de climatización integrado en todo su departamento*.\n\n🎁 Promoción válida únicamente hasta el *25 de diciembre*.\n\n📲 Escríbame por aquí para revisar qué unidades siguen disponibles y aprovechar este beneficio.',
        asunto: '🎄 Regalo de Navidad · Climatización integrada en tu departamento | Arienzo Living',
        tituloCorreo: 'Esta Navidad, Arienzo Living tiene un regalo especial para ti',
        botonTexto: 'Conocer unidades disponibles',
        botonTipo: 'wa',
      },
    ],
    [plantillaBienvenida, plantillaCampana]
  );

  // Combinar plantillas base + ediciones guardadas + plantillas nuevas creadas por el usuario
  const todasLasPlantillas: PlantillaMensaje[] = useMemo(() => {
    const baseConEdiciones = plantillasBase.map((p) => {
      const ov = almacenPlantillas.overrides[p.id];
      if (!ov) return p;
      return {
        ...p,
        label: ov.label,
        whatsapp: ov.whatsapp,
        asunto: ov.asunto,
        cuerpoCorreo: undefined,
      };
    });
    return [...baseConEdiciones, ...almacenPlantillas.custom];
  }, [plantillasBase, almacenPlantillas]);

  const plantillaActiva = useMemo(
    () => todasLasPlantillas.find((p) => p.id === tipoMensaje) || todasLasPlantillas[0],
    [todasLasPlantillas, tipoMensaje]
  );

  const tieneOverrideActivo = Boolean(almacenPlantillas.overrides[plantillaActiva.id]);

  // Leer inventario en tiempo real desde Supabase
  useEffect(() => {
    let activo = true;
    const cargarInventario = async () => {
      setCargandoInventario(true);
      try {
        const { data, error } = await supabase.from('propiedades').select('*');
        if (!error && data && activo) {
          setPropiedades(data as PropiedadInventario[]);
        }
      } catch (err) {
        console.error('Error cargando inventario en modal CRM:', err);
      } finally {
        if (activo) setCargandoInventario(false);
      }
    };
    cargarInventario();
    return () => {
      activo = false;
    };
  }, []);

  const calcularPrecioLista = (precioBase?: number | string) => {
    const base = Number(precioBase || 0);
    if (!base) return 0;
    return listaPrecio === 'lista0' ? Math.round(base * 0.95) : Math.round(base);
  };

  // Agrupar departamentos disponibles y precio mínimo por modelo
  const resumenPorModelo = useMemo(() => {
    const mapa: Record<
      string,
      { disponibles: PropiedadInventario[]; totalUnidades: number; precioMinBase: number | null }
    > = {};

    MODELOS_ARIENZO.forEach((m) => {
      mapa[m.id] = { disponibles: [], totalUnidades: 0, precioMinBase: null };
    });

    propiedades.forEach((prop) => {
      if (esLocalComercial(prop)) return;
      const idModelo = asociarModeloPorArea(prop.area_total);
      if (!idModelo || !mapa[idModelo]) return;

      mapa[idModelo].totalUnidades += 1;

      if (limpiarEstado(prop.estado) === 'disponible') {
        mapa[idModelo].disponibles.push(prop);
        const precioNum = Number(prop.precio || 0);
        if (precioNum > 0) {
          if (mapa[idModelo].precioMinBase === null || precioNum < mapa[idModelo].precioMinBase) {
            mapa[idModelo].precioMinBase = precioNum;
          }
        }
      }
    });

    Object.keys(mapa).forEach((key) => {
      mapa[key].disponibles.sort((a, b) => Number(a.precio || 0) - Number(b.precio || 0));
    });

    return mapa;
  }, [propiedades]);

  const infoModeloActivo = resumenPorModelo[modeloActivo.id] || {
    disponibles: [],
    totalUnidades: 0,
    precioMinBase: null,
  };

  const modeloAgotado =
    !cargandoInventario && infoModeloActivo.totalUnidades > 0 && infoModeloActivo.disponibles.length === 0;

  // Referencia rápida para el asesor (25% diferido en 26 meses)
  const cuotaReferencialMensual = useMemo(() => {
    const num = Number(precioEditado);
    if (!num || Number.isNaN(num)) return null;
    return Math.round((num * 0.25) / 26);
  }, [precioEditado]);

  // Sincronizar precio automático cuando cambia modelo, lista o inventario
  useEffect(() => {
    setUnidadSeleccionadaId(null);
    if (infoModeloActivo.precioMinBase) {
      setPrecioEditado(String(calcularPrecioLista(infoModeloActivo.precioMinBase)));
    } else {
      setPrecioEditado('');
    }
  }, [modeloActivo.id, listaPrecio, infoModeloActivo.precioMinBase]);

  const seleccionarUnidadEspecifica = (prop: PropiedadInventario) => {
    if (unidadSeleccionadaId === prop.id) {
      setUnidadSeleccionadaId(null);
      if (infoModeloActivo.precioMinBase) {
        setPrecioEditado(String(calcularPrecioLista(infoModeloActivo.precioMinBase)));
      }
      setNotaExtraCorreo('');
      return;
    }

    setUnidadSeleccionadaId(prop.id);
    const precioUnidad = calcularPrecioLista(prop.precio);
    if (precioUnidad > 0) setPrecioEditado(String(precioUnidad));

    const nom = obtenerNombreUnidad(prop);
    const piso = obtenerPisoUnidad(prop);
    const vistaTxt = prop.vista ? ` con vista a ${prop.vista}` : '';
    setNotaExtraCorreo(
      `Esta referencia corresponde específicamente a la Unidad ${nom} (${piso}${vistaTxt}), disponible al día de hoy.`
    );
  };

  // Funciones del Editor / Creador de Plantillas
  const abrirEditorActual = () => {
    setFormLabel(plantillaActiva.label);
    setFormWhatsapp(plantillaActiva.whatsapp);
    setFormAsunto(plantillaActiva.asunto);
    setModoEditor('editar');
  };

  const abrirCreadorNueva = () => {
    const siguienteNumero = todasLasPlantillas.length + 1;
    setFormLabel(`${siguienteNumero}. `);
    setFormWhatsapp(
      'Hola {nombre}, ¿cómo le va? Le saluda {asesor} de Arienzo Living en Barbasquillo, Manta.\n\n'
    );
    setFormAsunto('Arienzo Living · Barbasquillo, Manta');
    setModoEditor('crear');
  };

  const guardarCambiosPlantilla = () => {
    const labelLimpio = formLabel.trim();
    const waLimpio = formWhatsapp.trim();
    const asuntoLimpio = formAsunto.trim() || 'Arienzo Living · Barbasquillo, Manta';

    if (!labelLimpio || !waLimpio) {
      alert('Por favor ingresa un nombre y el texto del mensaje.');
      return;
    }

    let nuevoAlmacen: AlmacenPlantillas;

    if (modoEditor === 'crear') {
      const nuevoId = `custom_${Date.now()}`;
      const nuevaPlantilla: PlantillaMensaje = {
        id: nuevoId,
        label: labelLimpio,
        whatsapp: waLimpio,
        asunto: asuntoLimpio,
        botonTexto: 'Responder por WhatsApp',
        botonTipo: 'wa',
        esPersonalizada: true,
      };
      nuevoAlmacen = {
        ...almacenPlantillas,
        custom: [...almacenPlantillas.custom, nuevaPlantilla],
      };
      setAlmacenPlantillas(nuevoAlmacen);
      guardarAlmacenPlantillas(nuevoAlmacen);
      setTipoMensaje(nuevoId);
    } else if (plantillaActiva.esPersonalizada) {
      nuevoAlmacen = {
        ...almacenPlantillas,
        custom: almacenPlantillas.custom.map((c) =>
          c.id === plantillaActiva.id
            ? { ...c, label: labelLimpio, whatsapp: waLimpio, asunto: asuntoLimpio }
            : c
        ),
      };
      setAlmacenPlantillas(nuevoAlmacen);
      guardarAlmacenPlantillas(nuevoAlmacen);
    } else {
      nuevoAlmacen = {
        ...almacenPlantillas,
        overrides: {
          ...almacenPlantillas.overrides,
          [plantillaActiva.id]: {
            label: labelLimpio,
            whatsapp: waLimpio,
            asunto: asuntoLimpio,
          },
        },
      };
      setAlmacenPlantillas(nuevoAlmacen);
      guardarAlmacenPlantillas(nuevoAlmacen);
    }

    setModoEditor('cerrado');
    setGuardadoPlantillaOk(true);
    setTimeout(() => setGuardadoPlantillaOk(false), 2200);
  };

  const restaurarPlantillaOriginal = () => {
    const nuevosOverrides = { ...almacenPlantillas.overrides };
    delete nuevosOverrides[plantillaActiva.id];
    const nuevoAlmacen: AlmacenPlantillas = {
      ...almacenPlantillas,
      overrides: nuevosOverrides,
    };
    setAlmacenPlantillas(nuevoAlmacen);
    guardarAlmacenPlantillas(nuevoAlmacen);
    setModoEditor('cerrado');
  };

  const eliminarPlantillaPersonalizada = () => {
    if (!plantillaActiva.esPersonalizada) return;
    const confirmar = window.confirm(`¿Eliminar la plantilla "${plantillaActiva.label}"?`);
    if (!confirmar) return;

    const nuevoAlmacen: AlmacenPlantillas = {
      ...almacenPlantillas,
      custom: almacenPlantillas.custom.filter((c) => c.id !== plantillaActiva.id),
    };
    setAlmacenPlantillas(nuevoAlmacen);
    guardarAlmacenPlantillas(nuevoAlmacen);
    setTipoMensaje('bienvenida');
    setModoEditor('cerrado');
  };

  const insertarVariable = (variable: string) => {
    setFormWhatsapp((prev) => `${prev}${prev.endsWith(' ') || prev === '' ? '' : ' '}${variable}`);
  };

  // Construir textos automáticamente cuando cambia modo, plantilla, modelo o precio
  useEffect(() => {
    setCorreoEnviadoOk(false);

    if (modo === 'mensajes') {
      const vars = {
        nombre: primerNombre,
        asesor: primerNombreRemitente,
        interes: interesTxt,
      };
      setTextoWhatsApp(aplicarVariables(plantillaActiva.whatsapp, vars));
      setAsuntoCorreo(aplicarVariables(plantillaActiva.asunto, vars));
      setNotaExtraCorreo('');
    } else {
      const precioFormateado = formatearPrecioUSD(precioEditado);
      const textoPrecio = precioFormateado || '[INGRESAR PRECIO]';
      const labelDorms = modeloActivo.dorms === 1 ? '1 dormitorio' : `${modeloActivo.dorms} dormitorios`;
      const puenteCorreo = cliente.email
        ? 'También le dejé el plano de este modelo en su correo por si prefiere verlo con más calma. '
        : '';

      const unidadPuntual = infoModeloActivo.disponibles.find((u) => u.id === unidadSeleccionadaId);
      const frasePrecio = unidadPuntual
        ? `en la Unidad ${obtenerNombreUnidad(unidadPuntual)} (${obtenerPisoUnidad(unidadPuntual)}) tiene un valor de ${textoPrecio}`
        : `tiene un valor de ${textoPrecio}`;

      setTextoWhatsApp(
        `Hola ${primerNombre}, ¿qué tal? Soy ${primerNombreRemitente}, de Arienzo Living en Barbasquillo, Manta. Le comparto el resumen del modelo de ${labelDorms} (${modeloActivo.area}): ${frasePrecio} y, como entregamos en 26 meses, la entrada se difiere en cuotas durante la construcción (y el saldo contra entrega o con crédito).\n\n${puenteCorreo}¿Le gustaría revisar en qué pisos sigue disponible o prefiere que le arme una corrida con una cuota mensual aproximada?`
      );
      setAsuntoCorreo(
        `Plano y referencia de inversión · Modelo ${modeloActivo.dorms}D (${modeloActivo.area}) | Arienzo Living`
      );
    }
  }, [
    modo,
    plantillaActiva,
    interesTxt,
    modeloActivo,
    precioEditado,
    unidadSeleccionadaId,
    infoModeloActivo.disponibles,
    primerNombre,
    primerNombreRemitente,
    cliente.email,
  ]);

  const generarHTMLCorreo = (): string => {
    const enlaceWA = `https://wa.me/${WHATSAPP_ARIENZO}?text=${encodeURIComponent(
      `Hola ${primerNombreRemitente}, recibí su correo sobre Arienzo Living y deseo revisar opciones.`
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

    if (modo === 'cotizacion') {
      const precioFormateado = formatearPrecioUSD(precioEditado) || 'Consultar valor vigente';
      const labelDorms = modeloActivo.dorms === 1 ? '1 Dormitorio' : `${modeloActivo.dorms} Dormitorios`;
      const unidadPuntual = infoModeloActivo.disponibles.find((u) => u.id === unidadSeleccionadaId);
      const etiquetaValor = unidadPuntual
        ? `Valor Unidad ${obtenerNombreUnidad(unidadPuntual)} (${obtenerPisoUnidad(unidadPuntual)})`
        : 'Valor de Inversión en Planos';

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
                    <span style="font-size:11px; color:#964B36; font-weight:bold; text-transform:uppercase; letter-spacing:1px;">${etiquetaValor}</span><br/>
                    <span style="font-size:18px; color:#964B36; font-weight:bold;">${precioFormateado} USD</span>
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

    // DISEÑO EDITORIAL ESPECIAL PARA PROMOCIÓN DE NAVIDAD (CABECERA TERRACOTA)
    if (plantillaActiva.id === 'promo_navidad') {
      const enlaceWANavidad = `https://wa.me/${WHATSAPP_ARIENZO}?text=${encodeURIComponent(
        `Hola ${primerNombreRemitente}, recibí el correo de la promoción navideña de Arienzo Living (climatización integrada reservando con $2.500) y me gustaría conocer los departamentos disponibles.`
      )}`;

      return `<!DOCTYPE html>
<html>
<body style="margin:0; padding:0; background-color:#F9F7F5; font-family:'Helvetica Neue', Helvetica, Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F9F7F5; padding:24px 10px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px; background-color:#ffffff; border-radius:14px; overflow:hidden; box-shadow:0 12px 32px rgba(33,36,46,0.10); border:1px solid #EAE3DC;">
          <tr>
            <td align="center" style="background-color:#964B36; padding:28px 20px; border-bottom:3px solid #D1C292;">
              <img src="${LOGO_BLANCO}" alt="Arienzo Living" width="170" style="display:block; margin:0 auto;" />
              <p style="margin:10px 0 0 0; font-size:10px; letter-spacing:2.4px; color:#F3E6BE; text-transform:uppercase; font-weight:bold;">Edición Especial de Navidad · Barbasquillo, Manta</p>
            </td>
          </tr>
          <tr>
            <td style="padding:0; background-color:#ffffff;">
              <img src="${ARTE_NAVIDAD_EMAIL}" alt="Promoción Navideña Arienzo Living" width="600" style="display:block; width:100%; max-width:600px; height:auto; border:0;" />
            </td>
          </tr>
          <tr>
            <td style="padding:34px 36px 18px 36px; color:#21242E;">
              <p style="margin:0 0 8px 0; font-size:11px; font-weight:bold; letter-spacing:2px; color:#964B36; text-transform:uppercase;">🎄 Regalo Exclusivo de Temporada</p>
              <h1 style="margin:0 0 18px 0; font-size:24px; line-height:1.25; color:#21242E;">Esta Navidad, Arienzo Living tiene un regalo especial para ti.</h1>
              <p style="margin:0 0 22px 0; color:#415364; font-size:15px; line-height:1.68;">
                Estimado(a) <strong>${primerNombre}</strong>,<br/><br/>
                Queremos cerrar el año invitándote a elegir tu <strong>departamento ideal</strong> en nuestra exclusiva colección boutique de solo <strong>22 residencias</strong> en Barbasquillo, Manta —diseñada por <strong>Diez + Muller</strong>, con rooftop panorámico, piscina, gimnasio, área BBQ y entrada diferida durante los 26 meses de construcción.
              </p>

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FDFCFB; border:1px solid #D1C292; border-left:4px solid #964B36; border-radius:10px; margin-bottom:22px;">
                <tr>
                  <td style="padding:20px 22px;">
                    <p style="margin:0 0 6px 0; font-size:11px; font-weight:bold; letter-spacing:1.6px; color:#964B36; text-transform:uppercase;">Beneficio Navideño</p>
                    <p style="margin:0 0 12px 0; font-size:16px; line-height:1.5; color:#21242E;">
                      Reserva con <strong style="color:#964B36;">$2.500</strong> y recibe un <strong>sistema de climatización integrado en todo tu departamento</strong>.
                    </p>
                    <p style="margin:0; font-size:13px; color:#415364; font-weight:bold;">
                      🎁 Promoción válida únicamente hasta el 25 de diciembre.
                    </p>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 10px 0; font-size:11px; font-weight:bold; letter-spacing:1.8px; color:#21242E; text-transform:uppercase;">Escoge el formato ideal para vivir o invertir</p>
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:22px;">
                <tr>
                  <td width="32%" align="center" style="background-color:#F9F7F5; border:1px solid #EAE3DC; border-radius:10px; padding:14px 8px;">
                    <p style="margin:0; font-size:16px; font-weight:bold; color:#964B36;">1 Dorm.</p>
                    <p style="margin:4px 0 0 0; font-size:12px; color:#415364;">Desde 69 m²</p>
                  </td>
                  <td width="2%"></td>
                  <td width="32%" align="center" style="background-color:#F9F7F5; border:1px solid #EAE3DC; border-radius:10px; padding:14px 8px;">
                    <p style="margin:0; font-size:16px; font-weight:bold; color:#964B36;">2 Dorms.</p>
                    <p style="margin:4px 0 0 0; font-size:12px; color:#415364;">Desde 100 m²</p>
                  </td>
                  <td width="2%"></td>
                  <td width="32%" align="center" style="background-color:#F9F7F5; border:1px solid #EAE3DC; border-radius:10px; padding:14px 8px;">
                    <p style="margin:0; font-size:16px; font-weight:bold; color:#964B36;">3 Dorms.</p>
                    <p style="margin:4px 0 0 0; font-size:12px; color:#415364;">Desde 150 m²</p>
                  </td>
                </tr>
              </table>

              <p style="margin:0; color:#415364; font-size:14px; line-height:1.65;">
                Todos los departamentos cuentan con terraza privada, lavandería, parqueo y bodega. Escríbenos para revisar qué pisos siguen disponibles y asegurar tu unidad antes del cierre de la promoción.
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:16px 36px 34px 36px;">
              <a href="${enlaceWANavidad}" style="display:inline-block; background-color:#964B36; color:#ffffff; text-decoration:none; padding:14px 28px; border-radius:30px; font-size:12px; font-weight:bold; text-transform:uppercase; letter-spacing:1.2px; margin:5px;">📲 Escribir por WhatsApp</a>
              <a href="${CALENDLY_URL}" style="display:inline-block; background-color:#21242E; color:#E8D9AD; text-decoration:none; padding:14px 24px; border-radius:30px; font-size:12px; font-weight:bold; text-transform:uppercase; letter-spacing:1.2px; margin:5px;">Agendar 15 min</a>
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

    const vars = {
      nombre: primerNombre,
      asesor: primerNombreRemitente,
      interes: interesTxt,
    };

    const titulo = aplicarVariables(
      plantillaActiva.tituloCorreo || plantillaActiva.asunto || 'Arienzo Living · Barbasquillo, Manta',
      vars
    );

    const cuerpo = plantillaActiva.cuerpoCorreo
      ? aplicarVariables(plantillaActiva.cuerpoCorreo, vars)
      : aplicarVariables(plantillaActiva.whatsapp, vars).replace(/\n/g, '<br/>');

    const botonTexto = plantillaActiva.botonTexto || 'Responder por WhatsApp';
    const botonUrl =
      plantillaActiva.botonTipo === 'calendly'
        ? CALENDLY_URL
        : plantillaActiva.botonTipo === 'web'
          ? 'https://arienzoliving.com'
          : enlaceWA;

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
              <h1 style="margin:0 0 18px 0; font-size:21px; color:#21242E;">${titulo}</h1>
              <p style="margin:0 0 26px 0; color:#415364; font-size:15px; line-height:1.65;">${cuerpo}</p>
              <a href="${botonUrl}" style="display:inline-block; background-color:#964B36; color:#ffffff; text-decoration:none; padding:13px 26px; border-radius:30px; font-size:12px; font-weight:bold; text-transform:uppercase; letter-spacing:1px;">${botonTexto}</a>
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

  const copiarTextoWhatsApp = async () => {
    try {
      await navigator.clipboard.writeText(textoWhatsApp);
      setCopiadoOk(true);
      setTimeout(() => setCopiadoOk(false), 1800);
    } catch {
      alert('No se pudo copiar automáticamente. Selecciona el texto y usa Cmd+C.');
    }
  };

  const dispararWhatsApp = async () => {
    if (!cliente.telefono) {
      alert('Este prospecto no tiene número de teléfono registrado.');
      return;
    }
    if (modo === 'cotizacion' && textoWhatsApp.includes('[INGRESAR PRECIO]')) {
      alert('Por favor ingresa el precio del modelo antes de abrir WhatsApp.');
      return;
    }

    let num = cliente.telefono.replace(/\D/g, '');
    if (num.startsWith('09') && num.length === 10) num = '593' + num.substring(1);

    window.open(`https://wa.me/${num}?text=${encodeURIComponent(textoWhatsApp)}`, '_blank');

    const etiquetaDetalle =
      modo === 'cotizacion'
        ? `Cotización Modelo ${modeloActivo.dorms}D (${modeloActivo.area})`
        : `Plantilla "${plantillaActiva.label}"`;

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
    if (modo === 'cotizacion' && !precioEditado) {
      alert('Ingresa el precio de este modelo para incluirlo en el correo.');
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

  const htmlPreview = useMemo(
    () => generarHTMLCorreo(),
    [
      modo,
      plantillaActiva,
      interesTxt,
      modeloActivo,
      precioEditado,
      unidadSeleccionadaId,
      infoModeloActivo.disponibles,
      notaExtraCorreo,
      primerNombre,
      primerNombreRemitente,
      nombreRemitente,
      cargoRemitente,
    ]
  );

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
              onClick={() => {
                setModo('mensajes');
                setModoEditor('cerrado');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                modo === 'mensajes'
                  ? 'bg-[#21242E] text-white shadow-sm'
                  : 'text-[#415364] hover:text-[#21242E]'
              }`}
            >
              💬 Mensajes y Bienvenida
            </button>
            <button
              onClick={() => {
                setModo('cotizacion');
                setModoEditor('cerrado');
              }}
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
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {todasLasPlantillas.map((item) => {
                  const esPromoNavidad = item.id === 'promo_navidad';
                  const activa = tipoMensaje === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setTipoMensaje(item.id);
                        setModoEditor('cerrado');
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                        esPromoNavidad
                          ? activa
                            ? 'bg-[#964B36] border-[#964B36] text-white shadow-sm'
                            : 'bg-[#FDF6EE] border-[#D1C292] text-[#964B36] hover:bg-[#964B36]/10'
                          : activa
                            ? 'bg-[#25D366]/15 border-[#25D366] text-[#128C7E] shadow-sm'
                            : 'bg-neutral-50 border-neutral-200 text-[#415364] hover:bg-neutral-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={abrirCreadorNueva}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold border border-dashed border-[#964B36] text-[#964B36] bg-[#964B36]/5 hover:bg-[#964B36]/15 transition-all"
                >
                  + Nueva
                </button>

                <button
                  type="button"
                  onClick={abrirEditorActual}
                  className="ml-auto px-3 py-1.5 rounded-xl text-[11px] font-bold border border-neutral-300 text-[#415364] bg-white hover:bg-neutral-100 transition-all"
                  title="Editar y guardar esta plantilla como predeterminada"
                >
                  ✏️ Editar plantilla
                </button>

                {guardadoPlantillaOk && (
                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full">
                    ✓ Guardada
                  </span>
                )}
              </div>

              {/* PANEL INLINE DE EDICIÓN / CREACIÓN DE PLANTILLA */}
              {modoEditor !== 'cerrado' && (
                <div className="p-3.5 rounded-xl bg-[#F9F7F5] border border-[#964B36]/30 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#964B36]">
                      {modoEditor === 'crear'
                        ? 'Crear nueva plantilla preconfigurada'
                        : `Editando plantilla: ${plantillaActiva.label}`}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span className="text-[#415364]/70 font-semibold">Insertar:</span>
                      {['{nombre}', '{asesor}', '{interes}'].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => insertarVariable(v)}
                          className="px-2 py-0.5 rounded bg-white border border-neutral-300 font-mono font-bold text-[#21242E] hover:border-[#964B36]"
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#415364]/70 mb-1">
                        Nombre del botón
                      </label>
                      <input
                        type="text"
                        value={formLabel}
                        onChange={(e) => setFormLabel(e.target.value)}
                        placeholder="Ej: 15. Invitación Oficina"
                        className="w-full bg-white border border-neutral-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#21242E] outline-none focus:border-[#964B36]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#415364]/70 mb-1">
                        Asunto del correo
                      </label>
                      <input
                        type="text"
                        value={formAsunto}
                        onChange={(e) => setFormAsunto(e.target.value)}
                        placeholder="Ej: Arienzo Living · Barbasquillo, Manta"
                        className="w-full bg-white border border-neutral-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#21242E] outline-none focus:border-[#964B36]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#415364]/70 mb-1">
                      Texto base de la plantilla (se guarda para futuros clientes)
                    </label>
                    <textarea
                      rows={4}
                      value={formWhatsapp}
                      onChange={(e) => setFormWhatsapp(e.target.value)}
                      className="w-full bg-white border border-neutral-300 rounded-lg p-2.5 text-xs text-[#21242E] leading-relaxed outline-none focus:border-[#964B36] resize-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      {modoEditor === 'editar' && !plantillaActiva.esPersonalizada && tieneOverrideActivo && (
                        <button
                          type="button"
                          onClick={restaurarPlantillaOriginal}
                          className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-[#415364] border border-neutral-300 bg-white hover:bg-neutral-100"
                        >
                          Restaurar original
                        </button>
                      )}
                      {modoEditor === 'editar' && plantillaActiva.esPersonalizada && (
                        <button
                          type="button"
                          onClick={eliminarPlantillaPersonalizada}
                          className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-red-700 border border-red-200 bg-red-50 hover:bg-red-100"
                        >
                          Eliminar plantilla
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setModoEditor('cerrado')}
                        className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-[#415364] border border-neutral-300 bg-white hover:bg-neutral-100"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={guardarCambiosPlantilla}
                        className="px-4 py-1.5 rounded-lg text-[11px] font-bold text-white bg-[#964B36] hover:bg-[#7d3e2c] shadow-sm"
                      >
                        {modoEditor === 'crear' ? 'Crear y Guardar' : 'Guardar cambios'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {tipoMensaje === 'bienvenida_directa' && modoEditor === 'cerrado' && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-100">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#964B36]">
                    Interés del lead:
                  </span>
                  {[
                    { label: '1 Dorm.', val: 'un departamento de 1 dormitorio' },
                    { label: '2 Dorm.', val: 'un departamento de 2 dormitorios' },
                    { label: '3 Dorm.', val: 'un departamento de 3 dormitorios' },
                    { label: 'General', val: 'un departamento en Arienzo Living' },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => setInteresEditable(chip.val)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                        interesEditable === chip.val
                          ? 'bg-[#964B36] text-white border-[#964B36]'
                          : 'bg-[#F9F7F5] text-[#415364] border-neutral-200 hover:bg-neutral-100'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                  <input
                    type="text"
                    value={interesEditable}
                    onChange={(e) => setInteresEditable(e.target.value)}
                    placeholder="Ej: un departamento de 2 dormitorios"
                    className="flex-1 min-w-[210px] bg-amber-50/60 border border-[#964B36]/30 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#21242E] outline-none focus:border-[#964B36]"
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-5">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#415364]/70 mb-1">
                    Modelo de Departamento {cargandoInventario ? '(Sincronizando...)' : '(En vivo)'}
                  </label>
                  <select
                    value={modeloId}
                    onChange={(e) => setModeloId(e.target.value)}
                    className="w-full bg-[#F9F7F5] border border-[#964B36]/40 rounded-xl px-3 py-2.5 text-xs font-bold text-[#21242E] outline-none focus:border-[#964B36]"
                  >
                    {MODELOS_ARIENZO.map((m) => {
                      const res = resumenPorModelo[m.id];
                      const dispCount = res ? res.disponibles.length : 0;
                      const minPrecio = res?.precioMinBase ? calcularPrecioLista(res.precioMinBase) : null;
                      const sufijo = cargandoInventario
                        ? ''
                        : dispCount === 0
                          ? ' — AGOTADO'
                          : ` — ${dispCount} disp. (${formatearPrecioUSD(minPrecio || 0)})`;

                      return (
                        <option key={m.id} value={m.id}>
                          {m.dorms} Dorm. · {m.area} ({m.banos}){sufijo}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="md:col-span-4">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#415364]/70 mb-1">
                    Lista de Precios
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 bg-[#dce3eb]/50 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setListaPrecio('lista1')}
                      className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                        listaPrecio === 'lista1'
                          ? 'bg-[#21242E] text-white shadow-sm'
                          : 'text-[#415364] hover:text-[#21242E]'
                      }`}
                    >
                      Lista 1 (Base)
                    </button>
                    <button
                      type="button"
                      onClick={() => setListaPrecio('lista0')}
                      className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                        listaPrecio === 'lista0'
                          ? 'bg-emerald-700 text-white shadow-sm'
                          : 'text-[#415364] hover:text-emerald-800'
                      }`}
                    >
                      Lista 0 (-5%)
                    </button>
                  </div>
                </div>

                <div className="md:col-span-3">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#964B36]">
                      Precio a Cotizar (USD)
                    </label>
                    {cuotaReferencialMensual && (
                      <span
                        className="text-[9px] font-bold text-[#415364]/70"
                        title="Referencia: 25% diferido en 26 meses de obra"
                      >
                        ~{formatearPrecioUSD(cuotaReferencialMensual)}/mes
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    placeholder={cargandoInventario ? 'Cargando...' : 'Ej: 129535'}
                    value={precioEditado}
                    onChange={(e) => setPrecioEditado(e.target.value.replace(/\D/g, ''))}
                    className="w-full bg-amber-50/70 border border-[#964B36]/40 rounded-xl px-3 py-2 text-xs font-bold text-[#21242E] outline-none focus:border-[#964B36]"
                  />
                </div>
              </div>

              {/* TIRA DE UNIDADES DISPONIBLES EN VIVO */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {cargandoInventario ? (
                  <span className="text-[10px] font-bold text-[#415364]/60 animate-pulse">
                    Consultando disponibilidad en Inventario...
                  </span>
                ) : modeloAgotado ? (
                  <span className="text-[10px] font-bold bg-red-100 text-red-700 px-2.5 py-1 rounded-lg">
                    🔴 0 unidades disponibles de este modelo en tu inventario
                  </span>
                ) : infoModeloActivo.disponibles.length > 0 ? (
                  <>
                    <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider mr-1">
                      🟢 Disponibles ({infoModeloActivo.disponibles.length}):
                    </span>
                    {infoModeloActivo.disponibles.map((u) => {
                      const activa = unidadSeleccionadaId === u.id;
                      const pUnidad = calcularPrecioLista(u.precio);
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => seleccionarUnidadEspecifica(u)}
                          title="Clic para cotizar esta unidad puntual (vuelve a hacer clic para volver al modelo general)"
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border transition-all ${
                            activa
                              ? 'bg-[#964B36] text-white border-[#964B36] shadow-sm'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                          }`}
                        >
                          U.{obtenerNombreUnidad(u)} ({obtenerPisoUnidad(u)}
                          {u.vista ? ` · ${u.vista}` : ''}) · {formatearPrecioUSD(pUnidad)}
                        </button>
                      );
                    })}
                  </>
                ) : (
                  <span className="text-[10px] font-medium text-[#415364]/60">
                    No se encontraron unidades con área cercana a {modeloActivo.area} en inventario.
                  </span>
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
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#128C7E]">
                WhatsApp · Solo Texto
              </span>
              <button
                type="button"
                onClick={copiarTextoWhatsApp}
                className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-colors ${
                  copiadoOk
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-[#25D366]/10 text-[#128C7E] border-[#25D366]/30 hover:bg-[#25D366]/20'
                }`}
              >
                {copiadoOk ? '✓ Copiado' : 'Copiar texto'}
              </button>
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
                  Asunto del correo{' '}
                  {modo === 'cotizacion'
                    ? '(Incluye Plano del Modelo)'
                    : plantillaActiva.id === 'promo_navidad'
                      ? '(Incluye Arte Navideño)'
                      : '(Sin PDF ni Planos)'}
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