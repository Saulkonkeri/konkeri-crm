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
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[375px] z-50 animate-in slide-in-from-bottom-4 fade-in duration-500"
      style={{ fontFamily: "'Plus Jakarta Sans', 'Outfit', sans-serif" }}
    >
      <div className="bg-[#FDFCFB] border-t-[3px] border-t-[#964B36] border-x border-b border-[#D1C292]/85 ring-1 ring-[#E8D9AD]/45 rounded-2xl shadow-[0_24px_60px_-8px_rgba(33,36,46,0.34),0_10px_24px_-6px_rgba(33,36,46,0.18)] p-6 relative text-[#21242E]">
        <button
          onClick={cerrarPopup}
          aria-label="Cerrar"
          className="absolute top-4 right-4 text-neutral-400 hover:text-[#21242E] w-7 h-7 flex items-center justify-center rounded-full hover:bg-[#F3EEE8] transition-colors text-xs font-semibold"
        >
          ✕
        </button>

        {!enviado ? (
          <>
            <div className="flex items-center gap-2 mb-2">
              <span className="h-[1.5px] w-4 bg-[#964B36]" />
              <span
                className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#964B36]"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                Barbasquillo · Manta
              </span>
            </div>

            <h3
              className="text-[22px] font-semibold text-[#21242E] leading-snug tracking-[-0.015em] pr-6"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              ¿Pasaste frente a <span className="text-[#964B36]">Arienzo</span>?
            </h3>

            <p className="text-[13px] text-neutral-600 font-normal mt-1.5 mb-4 leading-relaxed">
              Déjanos tu WhatsApp para enviarte planos, disponibilidad y valores de preventa.
            </p>

            {/* SELECTOR DE DORMITORIOS */}
            <div className="grid grid-cols-3 gap-2 mb-3.5">
              {OPCIONES_INTERES.map((op) => {
                const activo = interes === op.valor;
                return (
                  <button
                    key={op.valor}
                    type="button"
                    onClick={() => setInteres(activo ? '' : op.valor)}
                    className={`py-2 rounded-full text-[11px] font-semibold tracking-[0.08em] border transition-all ${
                      activo
                        ? 'bg-[#21242E] text-white border-[#21242E] shadow-xs'
                        : 'bg-white text-neutral-700 border-[#D1C292]/70 hover:border-[#964B36]'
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
                className="w-full bg-white border border-neutral-300/90 focus:border-[#964B36] rounded-xl px-4 py-3 text-sm font-medium outline-none text-neutral-900 placeholder:text-neutral-400 transition-colors"
              />
              <input
                type="tel"
                required
                placeholder="Tu WhatsApp"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                className="w-full bg-white border border-neutral-300/90 focus:border-[#964B36] rounded-xl px-4 py-3 text-sm font-medium outline-none text-neutral-900 placeholder:text-neutral-400 transition-colors"
              />

              <button
                type="submit"
                disabled={enviando}
                className="w-full bg-[#964B36] hover:bg-[#7d3e2c] text-white font-semibold text-xs uppercase tracking-[0.15em] py-3.5 rounded-full shadow-sm transition-colors duration-300 mt-1 disabled:opacity-50"
              >
                {enviando ? 'Enviando...' : 'Recibir Información'}
              </button>
            </form>

            {/* SEPARADOR + ACCESO WHATSAPP */}
            <div className="flex items-center gap-3 my-3.5">
              <div className="h-[1px] flex-1 bg-[#EAE3DC]" />
              <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-neutral-400">
                o por WhatsApp
              </span>
              <div className="h-[1px] flex-1 bg-[#EAE3DC]" />
            </div>

            <a
              href={linkWhatsAppDirecto}
              target="_blank"
              rel="noopener noreferrer"
              onClick={registrarClicWhatsAppDirecto}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full bg-[#25D366]/10 hover:bg-[#25D366] border border-[#25D366]/55 text-[#128C7E] hover:text-white font-semibold text-xs tracking-[0.08em] transition-all duration-300"
            >
              <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
              </svg>
              <span>Escribir por WhatsApp</span>
            </a>
          </>
        ) : (
          <div className="text-center py-3 space-y-3">
            <div className="w-10 h-10 rounded-full bg-[#F9F7F5] border border-[#D1C292] text-[#964B36] flex items-center justify-center mx-auto text-sm font-bold">
              ✓
            </div>
            <h3
              className="text-xl font-semibold text-[#21242E] tracking-tight"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              Gracias, {nombres}
            </h3>
            <p className="text-xs text-neutral-600 font-normal leading-relaxed">
              Te contactaremos pronto por WhatsApp. Si prefieres escribirnos ahora mismo:
            </p>
            <a
              href={linkWhatsAppDirecto}
              target="_blank"
              rel="noopener noreferrer"
              onClick={registrarClicWhatsAppDirecto}
              className="w-full flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white font-semibold text-xs uppercase tracking-[0.14em] py-3 rounded-full shadow-sm transition-colors"
            >
              <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
              </svg>
              <span>Abrir WhatsApp</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}