'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const WHATSAPP_ARIENZO = '593959520325';

const OPCIONES_INTERES = [
  { label: '1 Dorm.', valor: 'Suite' },
  { label: '2 Dorm.', valor: '2 Dormitorios' },
  { label: '3 Dorm.', valor: '3 Dormitorios' },
];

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

      if (existente) {
        const notaActualizada = `[${fechaStr}] 📍 Escaneó QR (${utmSource}) y pidió contacto para planos y precios.${detalleInteres}\n\n${existente.notas || ''}`;
        await supabase
          .from('clientes')
          .update({
            notas: notaActualizada,
            campana: utmSource,
            ...(interes ? { tipologia_interes: interes } : {})
          })
          .eq('id', existente.id);
      } else {
        await supabase.from('clientes').insert([{
          nombres: nombres.trim(),
          apellidos: '',
          telefono: telefono.trim(),
          origen_captacion: 'QR Valla Obra',
          campana: utmSource,
          tipologia_interes: interes || 'Por definir',
          motivo_compra: 'Por definir',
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
    <div
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[365px] z-50 animate-in slide-in-from-bottom-4 fade-in duration-500"
      style={{ fontFamily: 'Montserrat, sans-serif' }}
    >
      <div className="bg-[#FDFCFB] border border-[#EAE3DC] rounded-2xl shadow-[0_20px_50px_rgba(33,36,46,0.16)] p-6 relative text-[#21242E]">
        <button
          onClick={cerrarPopup}
          aria-label="Cerrar"
          className="absolute top-4 right-4 text-neutral-400 hover:text-[#21242E] w-7 h-7 flex items-center justify-center rounded-full hover:bg-[#F3EEE8] transition-colors text-xs"
        >
          ✕
        </button>

        {!enviado ? (
          <>
            <div className="flex items-center gap-2.5 mb-2.5">
              <div className="h-[1.5px] w-5 bg-[#964B36]" />
              <span className="text-[9px] font-bold uppercase tracking-[0.26em] text-[#964B36]">
                Arienzo · Barbasquillo
              </span>
            </div>

            <h3 className="text-[20px] font-medium text-neutral-900 leading-snug tracking-tight pr-5">
              ¿Pasaste frente a <span className="font-light italic text-[#964B36]">Arienzo</span>?
            </h3>

            <p className="text-[12px] text-neutral-500 font-medium mt-1.5 mb-5 leading-relaxed">
              Déjanos tu WhatsApp para contactarte y compartirte los planos y valores de preventa.
            </p>

            {/* SELECTOR DE DORMITORIOS */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {OPCIONES_INTERES.map((op) => {
                const activo = interes === op.valor;
                return (
                  <button
                    key={op.valor}
                    type="button"
                    onClick={() => setInteres(activo ? '' : op.valor)}
                    className={`py-2 rounded-full text-[10px] font-bold uppercase tracking-[0.12em] border transition-all ${
                      activo
                        ? 'bg-[#21242E] text-white border-[#21242E]'
                        : 'bg-white text-neutral-600 border-[#EAE3DC] hover:border-[#964B36]/50'
                    }`}
                  >
                    {op.label}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="space-y-2.5">
              <input
                type="text"
                required
                placeholder="Tu nombre"
                value={nombres}
                onChange={(e) => setNombres(e.target.value)}
                className="w-full bg-[#F9F7F5] border border-[#EAE3DC] focus:border-[#964B36] focus:bg-white rounded-xl px-4 py-3 text-[12px] font-medium outline-none text-neutral-800 placeholder:text-neutral-400 transition-colors"
              />
              <input
                type="tel"
                required
                placeholder="Tu WhatsApp"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                className="w-full bg-[#F9F7F5] border border-[#EAE3DC] focus:border-[#964B36] focus:bg-white rounded-xl px-4 py-3 text-[12px] font-medium outline-none text-neutral-800 placeholder:text-neutral-400 transition-colors"
              />

              <button
                type="submit"
                disabled={enviando}
                className="w-full bg-[#964B36] hover:bg-[#21242E] text-white font-bold text-[10px] uppercase tracking-[0.18em] py-3.5 rounded-full transition-colors duration-300 mt-1 disabled:opacity-50"
              >
                {enviando ? 'Enviando...' : 'Solicitar Información'}
              </button>
            </form>

            <div className="mt-4 text-center">
              <a
                href={linkWhatsAppDirecto}
                target="_blank"
                rel="noopener noreferrer"
                onClick={registrarClicWhatsAppDirecto}
                className="text-[10px] font-medium text-neutral-400 hover:text-[#964B36] transition-colors tracking-wide"
              >
                ¿Prefieres escribir directo? <span className="underline underline-offset-2 text-neutral-600">WhatsApp</span>
              </a>
            </div>
          </>
        ) : (
          <div className="text-center py-3 space-y-3">
            <div className="w-9 h-9 rounded-full bg-[#F9F7F5] border border-[#D1C292] text-[#964B36] flex items-center justify-center mx-auto text-sm font-bold">
              ✓
            </div>
            <h3 className="text-lg font-medium text-neutral-900 tracking-tight">
              Gracias, {nombres}
            </h3>
            <p className="text-xs text-neutral-500 font-medium leading-relaxed">
              Te contactaremos pronto por WhatsApp. Si prefieres escribirnos ahora mismo:
            </p>
            <a
              href={linkWhatsAppDirecto}
              target="_blank"
              rel="noopener noreferrer"
              onClick={registrarClicWhatsAppDirecto}
              className="inline-block w-full bg-[#21242E] hover:bg-[#964B36] text-white font-bold text-[10px] uppercase tracking-[0.18em] py-3.5 rounded-full transition-colors"
            >
              Abrir WhatsApp
            </a>
          </div>
        )}
      </div>
    </div>
  );
}