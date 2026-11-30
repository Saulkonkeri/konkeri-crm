'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const WHATSAPP_ARIENZO = '593959520325';
const OPCIONES_INTERES = ['Suite', '2 Dormitorios', '3 Dormitorios', 'Para Invertir'];

export default function PopupVallaQR() {
  const [visible, setVisible] = useState(false);
  const [utmSource, setUtmSource] = useState('');
  const [nombres, setNombres] = useState('');
  const [telefono, setTelefono] = useState('');
  const [interes, setInteres] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const sourceUrl = params.get('utm_source') || '';
    const mediumUrl = params.get('utm_medium') || 'impreso';
    const campaignUrl = params.get('utm_campaign') || 'valla_terreno';

    const sourceActivo = sourceUrl.toLowerCase().startsWith('qr')
      ? sourceUrl
      : sessionStorage.getItem('arienzo_qr_source') || '';

    if (!sourceActivo) return;

    setUtmSource(sourceActivo);
    sessionStorage.setItem('arienzo_qr_source', sourceActivo);

    // Registrar visita en Radar Web (1 vez por sesión)
    if (!sessionStorage.getItem('arienzo_qr_tracked')) {
      sessionStorage.setItem('arienzo_qr_tracked', '1');
      const visitorId = localStorage.getItem('arienzo_visitor_id') || `qr-${Date.now()}`;
      const sessionId = sessionStorage.getItem('arienzo_session_id') || `sess-${Date.now()}`;

      supabase.from('tracking_inventario').insert([{
        visitor_id: visitorId,
        session_id: sessionId,
        email_cliente: 'Anónimo',
        accion: 'VISITA_LANDING',
        detalle: `Escaneo QR físico (${sourceActivo})`,
        metadata: {
          utm_source: sourceActivo,
          utm_medium: mediumUrl,
          utm_campaign: campaignUrl
        }
      }]).then(() => {});
    }

    // Mostrar pop-up a los 4 segundos si no lo ha cerrado antes
    if (!sessionStorage.getItem('arienzo_qr_closed')) {
      const timer = setTimeout(() => {
        setVisible(true);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, []);

  const cerrarPopup = () => {
    setVisible(false);
    sessionStorage.setItem('arienzo_qr_closed', '1');
  };

  const registrarClicWhatsAppDirecto = () => {
    const visitorId = localStorage.getItem('arienzo_visitor_id') || `qr-${Date.now()}`;
    const sessionId = sessionStorage.getItem('arienzo_session_id') || `sess-${Date.now()}`;
    supabase.from('tracking_inventario').insert([{
      visitor_id: visitorId,
      session_id: sessionId,
      email_cliente: nombres.trim() ? `${nombres.trim()} (${telefono.trim() || 'Sin tel'})` : 'Anónimo',
      accion: 'CLIC_WHATSAPP',
      detalle: `Clic directo a WhatsApp desde pop-up QR (${utmSource})`,
      metadata: { utm_source: utmSource, utm_campaign: 'valla_terreno' }
    }]).then(() => {});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombres.trim() || !telefono.trim()) return;
    setEnviando(true);

    try {
      const ahora = new Date();
      const fechaStr = `${String(ahora.getDate()).padStart(2, '0')}/${String(ahora.getMonth() + 1).padStart(2, '0')}/${ahora.getFullYear()} ${ahora.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })}`;
      const telLimpio = telefono.replace(/\D/g, '');
      const ultimos9 = telLimpio.slice(-9);
      const detalleInteres = interes ? ` Interés: ${interes}.` : '';

      let existente = null;
      if (ultimos9.length >= 8) {
        const { data } = await supabase
          .from('clientes')
          .select('id, notas')
          .ilike('telefono', `%${ultimos9}`)
          .maybeSingle();
        existente = data;
      }

      const tipologiaGuardar =
        interes === 'Para Invertir' || !interes ? 'Por definir' : interes;
      const motivoGuardar =
        interes === 'Para Invertir' ? 'Para Invertir' : 'Por definir';

      if (existente) {
        const notaActualizada = `[${fechaStr}] 📍 Escaneó QR (${utmSource}) y pidió contacto para planos y precios.${detalleInteres}\n\n${existente.notas || ''}`;
        await supabase
          .from('clientes')
          .update({
            notas: notaActualizada,
            campana: utmSource,
            ...(tipologiaGuardar !== 'Por definir' ? { tipologia_interes: tipologiaGuardar } : {})
          })
          .eq('id', existente.id);
      } else {
        await supabase.from('clientes').insert([{
          nombres: nombres.trim(),
          apellidos: '',
          telefono: telefono.trim(),
          origen_captacion: 'QR Valla Obra',
          campana: utmSource,
          tipologia_interes: tipologiaGuardar,
          motivo_compra: motivoGuardar,
          estado: 'Interesado',
          temperatura: '🔥 Caliente',
          tipo: 'prospecto',
          ingresado_por: 'QR Valla Web',
          notas: `[${fechaStr}] 📍 Registrado desde QR de valla (${utmSource}). Solicitó contacto para planos y valores de preventa.${detalleInteres}`
        }]);
      }

      const visitorId = localStorage.getItem('arienzo_visitor_id') || `qr-${Date.now()}`;
      const sessionId = sessionStorage.getItem('arienzo_session_id') || `sess-${Date.now()}`;
      await supabase.from('tracking_inventario').insert([{
        visitor_id: visitorId,
        session_id: sessionId,
        email_cliente: `${nombres.trim()} (${telefono.trim()})`,
        accion: 'REGISTRO_COMPLETADO',
        detalle: `Lead captado desde QR Valla (${utmSource})${detalleInteres}`,
        metadata: { utm_source: utmSource, utm_campaign: 'valla_terreno', interes: interes || 'No especificado' }
      }]);

      setEnviado(true);
      sessionStorage.setItem('arienzo_qr_closed', '1');
    } catch (error) {
      console.error('Error registrando lead QR:', error);
    } finally {
      setEnviando(false);
    }
  };

  if (!visible) return null;

  const textoInteresWa = interes ? ` Me interesa conocer opciones de ${interes}.` : '';
  const linkWhatsAppDirecto = `https://wa.me/${WHATSAPP_ARIENZO}?text=${encodeURIComponent(
    `Hola, soy ${nombres.trim() || 'un interesado'}. Vi la valla de Arienzo Living en Barbasquillo y me gustaría conversar para conocer los planos y valores de preventa.${textoInteresWa}`
  )}`;

  return (
    <div className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[400px] z-50 animate-in slide-in-from-bottom-6 fade-in duration-500">
      <div className="bg-[#FDFCFB] border border-[#D1C292]/70 rounded-2xl shadow-[0_24px_60px_rgba(20,23,31,0.38)] overflow-hidden text-[#21242E]">

        {/* CABECERA VISUAL CON RENDER DE ARIENZO */}
        <div className="relative bg-[#21242E] px-5 pt-4 pb-4 overflow-hidden">
          <img
            src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-Exterior-Frontal.jpg"
            alt="Arienzo Living"
            className="absolute inset-0 w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#181B23]/95 via-[#21242E]/85 to-[#21242E]/70" />

          <button
            onClick={cerrarPopup}
            aria-label="Cerrar ventana"
            className="absolute top-3 right-3 z-20 w-7 h-7 rounded-full bg-white/10 hover:bg-white/25 border border-white/20 text-white/80 hover:text-white flex items-center justify-center text-xs transition-colors backdrop-blur-sm"
          >
            ✕
          </button>

          <div className="relative z-10 pr-7">
            <div className="inline-flex items-center gap-1.5 bg-[#D1C292]/15 border border-[#D1C292]/40 px-2.5 py-1 rounded-full mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D1C292] animate-pulse" />
              <span className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#D1C292]">
                Preventa · Solo 22 Deptos.
              </span>
            </div>

            <h3
              className="text-[20px] text-white leading-tight font-medium tracking-tight"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              ¿Pasaste frente a <span className="italic text-[#D1C292]">Arienzo</span>?
            </h3>
            <p className="text-[11px] text-white/75 mt-1 font-medium">
              Barbasquillo · Departamentos desde <strong className="text-[#D1C292]">$129.000</strong>
            </p>
          </div>
        </div>

        {/* CUERPO DEL POP-UP */}
        <div className="p-5">
          {!enviado ? (
            <>
              <p className="text-[12px] text-[#415364] leading-relaxed mb-3.5">
                Déjanos tu nombre y WhatsApp para contactarte, resolver tus dudas y compartirte los <strong className="text-[#21242E]">planos y valores de preventa</strong>.
              </p>

              {/* SELECTOR RÁPIDO DE INTERÉS (1 TOQUE - OPCIONAL) */}
              <div className="mb-3.5">
                <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#415364]/70 block mb-1.5">
                  ¿Qué te interesa ver? <span className="font-normal normal-case tracking-normal">(opcional)</span>
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {OPCIONES_INTERES.map((op) => {
                    const activo = interes === op;
                    return (
                      <button
                        key={op}
                        type="button"
                        onClick={() => setInteres(activo ? '' : op)}
                        className={`text-[11px] font-semibold py-1.5 px-2.5 rounded-lg border transition-all ${
                          activo
                            ? 'bg-[#21242E] text-[#D1C292] border-[#21242E] shadow-xs'
                            : 'bg-white text-[#415364] border-[#E5DDD3] hover:border-[#974932]/50'
                        }`}
                      >
                        {op === 'Suite' ? '1 Dormitorio' : op}
                      </button>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-2.5">
                <div className="relative">
                  <span className="absolute inset-y-0 left-3 flex items-center text-[#974932]/60 pointer-events-none">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="Tu nombre"
                    value={nombres}
                    onChange={(e) => setNombres(e.target.value)}
                    className="w-full bg-white border border-[#DFD5C7] focus:border-[#974932] focus:ring-2 focus:ring-[#974932]/15 rounded-xl pl-9 pr-3.5 py-2.5 text-xs outline-none text-[#21242E] transition-all"
                  />
                </div>

                <div className="relative">
                  <span className="absolute inset-y-0 left-3 flex items-center text-[#974932]/60 pointer-events-none">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                  </span>
                  <input
                    type="tel"
                    required
                    placeholder="Tu WhatsApp (ej: 099 123 4567)"
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    className="w-full bg-white border border-[#DFD5C7] focus:border-[#974932] focus:ring-2 focus:ring-[#974932]/15 rounded-xl pl-9 pr-3.5 py-2.5 text-xs outline-none text-[#21242E] transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={enviando}
                  className="group w-full bg-[#974932] hover:bg-[#21242E] text-white font-bold text-[11px] uppercase tracking-[0.18em] py-3.5 rounded-xl shadow-[0_8px_20px_rgba(151,73,50,0.32)] hover:shadow-[0_10px_24px_rgba(33,36,46,0.35)] transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <span>{enviando ? 'Registrando...' : 'Solicitar Planos y Precios'}</span>
                  {!enviando && (
                    <span className="transform group-hover:translate-x-1 transition-transform">→</span>
                  )}
                </button>
              </form>

              {/* OPCIÓN SECUNDARIA DIRECTA A WHATSAPP */}
              <div className="mt-3 pt-3 border-t border-[#EAE3DC] flex items-center justify-between text-[10px] text-[#415364]/75">
                <span>Atención directa · Sin spam</span>
                <a
                  href={linkWhatsAppDirecto}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={registrarClicWhatsAppDirecto}
                  className="font-bold text-[#128C7E] hover:text-[#25D366] transition-colors flex items-center gap-1"
                >
                  <span>Escribir por WhatsApp</span>
                  <span>↗</span>
                </a>
              </div>
            </>
          ) : (
            <div className="text-center py-2 space-y-3">
              <div className="w-11 h-11 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto font-bold text-lg shadow-xs">
                ✓
              </div>
              <h3
                className="text-lg text-[#21242E] font-medium"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                ¡Gracias, {nombres}!
              </h3>
              <p className="text-xs text-[#415364] leading-relaxed">
                Ya registramos tu solicitud y te contactaremos pronto. Si prefieres iniciar la conversación ahora mismo:
              </p>
              <a
                href={linkWhatsAppDirecto}
                target="_blank"
                rel="noopener noreferrer"
                onClick={registrarClicWhatsAppDirecto}
                className="w-full bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-[11px] uppercase tracking-[0.16em] py-3.5 rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
                </svg>
                <span>Abrir WhatsApp Ahora</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}