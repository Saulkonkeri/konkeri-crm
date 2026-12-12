'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import Script from 'next/script';
import PopupVallaQR from './PopupVallaQR';
import IntroArienzo from './IntroArienzo';

const WHATSAPP_ARIENZO = '593959520325';
const INSTAGRAM_ARIENZO = 'https://instagram.com/arienzoliving';
const FACEBOOK_ARIENZO = 'https://facebook.com/arienzoliving';
const IMAGEN_PORTADA_AEREA =
  'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/Arienzo%20-%20Aereo%20Terraza%202%20-%20RGB.jpg';
const FOTO_ASESORA_WA =
  'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/Gemini_Generated_Image_24t68h24t68h24t6.jpeg';

const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

// === BASE DE DATOS DE MODELOS ARIENZO ===
const modelosArienzo = [
  { id: 'm1', area: '69.43m²', dorms: 1, banos: '1.5 Baños', lavanderia: true, extras: 'Terraza', imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/1D_%2069,43m2.png' },
  { id: 'm2', area: '86.78m²', dorms: 1, banos: '1.5 Baños', lavanderia: true, extras: 'Terraza', imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/1D_86,78m2.png' },
  { id: 'm3', area: '100.02m²', dorms: 2, banos: '2 Baños', lavanderia: true, extras: 'Terraza', imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/2D_100.2m2.png' },
  { id: 'm4', area: '106.65m²', dorms: 2, banos: '2.5 Baños', lavanderia: true, extras: 'Terraza', imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/2D_106,65m2.png' },
  { id: 'm5', area: '121.61m²', dorms: 2, banos: '2.5 Baños', lavanderia: true, extras: 'Terraza', imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/2D_121,61m2.png', agotado: true },
  { id: 'm6', area: '129.42m²', dorms: 2, banos: '2.5 Baños', lavanderia: true, extras: 'Terraza', imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/2d_129,42m2.png' },
  { id: 'm7', area: '150.14m²', dorms: 3, banos: '3.5 Baños', lavanderia: true, extras: 'Terraza', imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/3D_150,14m2.png' },
  { id: 'm8', area: '158.77m²', dorms: 3, banos: '3.5 Baños', lavanderia: true, extras: 'Terraza', imagen: 'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/planos%20para%20landing/3D_158,77m2.png' },
];

export default function ArienzoLandingPremium() {
  const [mostrarModalVip, setMostrarModalVip] = useState(false);
  const [mostrarModalCalendly, setMostrarModalCalendly] = useState(false);
  const [mostrarModalBrochure, setMostrarModalBrochure] = useState(false);
  const [mostrarModalPlano, setMostrarModalPlano] = useState(false); 
  
  const [imagenIndex, setImagenIndex] = useState<number | null>(null);
  const [planoZoom, setPlanoZoom] = useState<string | null>(null); 
  const [cargando, setCargando] = useState(false);
  const [cargandoInferior, setCargandoInferior] = useState(false);
  const [solicitudEnviada, setSolicitudEnviada] = useState(false);
  const [registroInferiorEnviado, setRegistroInferiorEnviado] = useState(false);
  const [brochureDescargado, setBrochureDescargado] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mostrarWhatsappInferior, setMostrarWhatsappInferior] = useState(false);

  const carruselRef = useRef<HTMLDivElement>(null);
  const amenidadesRef = useRef<HTMLElement>(null);
  const [modeloActivo, setModeloActivo] = useState(modelosArienzo[0]);

  const [formData, setFormData] = useState({ nombres: '', telefono: '', email: '', ciudad: '', modeloCotizado: '' });
  const [formInferior, setFormInferior] = useState({ nombres: '', telefono: '', email: '', ciudad: '' });
  const [formBrochure, setFormBrochure] = useState({ nombres: '', telefono: '', email: '', ciudad: '' });

  const imagenesGaleria = useMemo(() => [
    IMAGEN_PORTADA_AEREA,
    "https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-Exterior-Frontal.jpg",
    "https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-PISCINA-PARA-PAGINA.jpg",
    "https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-Interior-Departamento-1.jpg",
    "https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-living2.jpg",
    "https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-Exterior-Derecho-A4.jpg",
    "https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/Arienzo-Plaza-Comercial-1-1.jpg"
  ], []);

  const imagenesInfinitas = useMemo(() => {
    return Array(3).fill(imagenesGaleria).flat();
  }, [imagenesGaleria]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source') || '';
    const utmMedium = params.get('utm_medium') || '';
    const utmCampaign = params.get('utm_campaign') || '';

    if (utmSource.toLowerCase().startsWith('qr')) {
      sessionStorage.setItem('arienzo_qr_source', utmSource);
      sessionStorage.setItem('arienzo_qr_tracked', '1');
    }

    if (!sessionStorage.getItem('visita_registrada_landing')) {
      let visitorId = localStorage.getItem('arienzo_visitor_id');
      if (!visitorId) { visitorId = generateUUID(); localStorage.setItem('arienzo_visitor_id', visitorId); }
      let sessionId = sessionStorage.getItem('arienzo_session_id');
      if (!sessionId || sessionId.startsWith('sess-')) { sessionId = generateUUID(); sessionStorage.setItem('arienzo_session_id', sessionId); }

      const registrarVisitaInicial = async () => {
        try {
          await supabase.from('tracking_inventario').insert([{
            visitor_id: visitorId,
            session_id: sessionId,
            email_cliente: 'Anónimo',
            accion: 'VISITA_LANDING',
            detalle: utmSource ? `Ingresó a la página principal (${utmSource})` : 'Ingresó a la página principal de Arienzo',
            metadata: {
              referrer: document.referrer || 'Directo',
              ...(utmSource ? { utm_source: utmSource } : {}),
              ...(utmMedium ? { utm_medium: utmMedium } : {}),
              ...(utmCampaign ? { utm_campaign: utmCampaign } : {})
            }
          }]);
          sessionStorage.setItem('visita_registrada_landing', 'true');
        } catch (err) {
          console.error(err);
        }
      };

      registrarVisitaInicial();
    }

    let ticking = false;
    const handleScrollNav = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 50);

        if (amenidadesRef.current) {
          const rect = amenidadesRef.current.getBoundingClientRect();
          setMostrarWhatsappInferior(rect.top <= window.innerHeight * 0.85);
        }

        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        if (maxScroll > 0) {
          const scrolledPercentage = (y / maxScroll) * 100;

          if (scrolledPercentage >= 50 && !sessionStorage.getItem('scroll_50')) {
            if ((window as any).fbq) (window as any).fbq('trackCustom', 'SCROLL_50');
            sessionStorage.setItem('scroll_50', 'true');
          }
          if (scrolledPercentage >= 90 && !sessionStorage.getItem('scroll_90')) {
            if ((window as any).fbq) (window as any).fbq('trackCustom', 'SCROLL_90');
            sessionStorage.setItem('scroll_90', 'true');
          }
        }
        ticking = false;
      });
    };

    window.addEventListener('scroll', handleScrollNav, { passive: true });

    if (carruselRef.current) {
      const indiceCentral = imagenesGaleria.length;
      setTimeout(() => {
        if (carruselRef.current && carruselRef.current.children.length > indiceCentral) {
          const itemCentral = carruselRef.current.children[indiceCentral] as HTMLElement;
          const scrollPos = itemCentral.offsetLeft - (window.innerWidth / 2) + (itemCentral.clientWidth / 2);
          carruselRef.current.scrollTo({ left: scrollPos, behavior: 'instant' });
        }
      }, 200);
    }

    return () => window.removeEventListener('scroll', handleScrollNav);
  }, [imagenesGaleria.length]);

  const trackEventRadar = async (accion: string, detalle: string) => {
    if (typeof window !== 'undefined' && (window as any).fbq) {
      (window as any).fbq('trackCustom', accion);
    }
    try {
      const emailConocido = localStorage.getItem('arienzo_lead_email') || formData.email || formInferior.email || formBrochure.email;
      const visitorId = localStorage.getItem('arienzo_visitor_id') || generateUUID();
      await supabase.from('tracking_inventario').insert([{
        visitor_id: visitorId,
        session_id: sessionStorage.getItem('arienzo_session_id') || generateUUID(),
        email_cliente: emailConocido || 'Anónimo',
        accion,
        detalle
      }]);
    } catch (error) {}
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;

      if (imagenIndex !== null) {
        if (e.key === 'ArrowRight') setImagenIndex((prev) => prev !== null ? (prev + 1) % imagenesGaleria.length : null);
        else if (e.key === 'ArrowLeft') setImagenIndex((prev) => prev !== null ? (prev - 1 + imagenesGaleria.length) % imagenesGaleria.length : null);
        else if (e.key === 'Escape') setImagenIndex(null);
      } else if (planoZoom) {
        if (e.key === 'Escape') setPlanoZoom(null);
      } else if (mostrarModalPlano) {
        if (e.key === 'Escape') setMostrarModalPlano(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [imagenIndex, imagenesGaleria.length, planoZoom, mostrarModalPlano]);

  const desplazarCarrusel = (direccion: 'izq' | 'der') => {
    if (!carruselRef.current) return;
    const paso = Math.min(window.innerWidth * 0.45, 560);
    carruselRef.current.scrollBy({
      left: direccion === 'der' ? paso : -paso,
      behavior: 'smooth',
    });
  };

  const irASeccion = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const clickImagen = (index: number) => { 
    const realIndex = index % imagenesGaleria.length;
    trackEventRadar('VIO_ARQUITECTURA', `Abrió render ${realIndex + 1} de la galería`); 
    setImagenIndex(realIndex); 
  };
  
  const prevImagen = (e?: React.MouseEvent) => { 
    if(e) e.stopPropagation(); 
    setImagenIndex((prev) => prev !== null ? (prev - 1 + imagenesGaleria.length) % imagenesGaleria.length : null); 
  };
  
  const nextImagen = (e?: React.MouseEvent) => { 
    if(e) e.stopPropagation(); 
    setImagenIndex((prev) => prev !== null ? (prev + 1) % imagenesGaleria.length : null); 
  };

  const abrirPlanoInteractivo = (mod: any) => {
    setModeloActivo(mod);
    setMostrarModalPlano(true);
    trackEventRadar('CLIC_DISPONIBILIDAD', `Abrió disponibilidad del modelo ${mod.area}`);
    trackEventRadar('VIO_PLANO', `Abrió modal inmersivo del modelo ${mod.area}`);
  };

  const abrirModalVIP = (modeloOpcional?: string) => { 
    setSolicitudEnviada(false);
    if(modeloOpcional) {
      setFormData((prev) => ({ ...prev, modeloCotizado: modeloOpcional }));
      trackEventRadar('INICIO_COTIZACION', `Clic en cotizar modelo: ${modeloOpcional}`);
    } else {
      setFormData((prev) => ({ ...prev, modeloCotizado: '' }));
    }
    trackEventRadar('ABRIO_FORMULARIO', 'Hizo clic en botón de Registrarse'); 
    setMostrarModalVip(true); 
  };
  
  const abrirCalendly = () => { 
    trackEventRadar('ABRIO_CALENDLY', 'Abrió modal de agendamiento'); 
    setMostrarModalCalendly(true); 
  };

  const abrirModalBrochureTracking = () => {
    trackEventRadar('ABRIO_MODAL_BROCHURE', 'Hizo clic para abrir el modal del brochure');
    setMostrarModalBrochure(true);
  };

  const procesarSolicitudVIP = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    const correoLimpio = formData.email.trim().toLowerCase();
    
    if (!correoLimpio.includes('@') || !correoLimpio.includes('.')) {
      alert("Por favor ingresa un correo electrónico válido.");
      setCargando(false);
      return;
    }

    const qrSourceGuardado = typeof window !== 'undefined' ? sessionStorage.getItem('arienzo_qr_source') : null;
    const origenDinamico = formData.modeloCotizado
      ? 'Landing - Cotización Específica'
      : qrSourceGuardado
        ? 'QR Valla Obra'
        : 'Landing - Registro General';
    const campanaDinamica = formData.modeloCotizado || qrSourceGuardado || 'Tráfico Web General';

    try {
      const { error: errorUpsert } = await supabase.from('clientes').upsert([{
        nombres: formData.nombres,
        telefono: formData.telefono,
        email: correoLimpio,
        ciudad_residencia: formData.ciudad,
        tipo: 'prospecto',
        origen_captacion: origenDinamico,
        campana: campanaDinamica,
        estado: 'Interesado',
        temperatura: '☀️ Tibio',
        estado_acceso: 'pendiente',
        created_at: new Date().toISOString()
      }], { onConflict: 'email' }); 

      if (errorUpsert) {
        console.error("Error al insertar Lead VIP:", errorUpsert);
        alert("Hubo un problema al registrar tus datos en la base. Inténtalo de nuevo.");
        setCargando(false);
        return;
      }

      localStorage.setItem('arienzo_lead_email', correoLimpio);
      await trackEventRadar('REGISTRO_COMPLETADO', `Se registró exitosamente en: ${origenDinamico}`);

      if (typeof window !== 'undefined' && (window as any).fbq) {
        (window as any).fbq('track', 'Lead');
      }

      setSolicitudEnviada(true);
    } catch (error) {
      console.error(error);
      alert("Ocurrió un error inesperado.");
    } finally {
      setCargando(false);
    }
  };

  const procesarFormularioInferior = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargandoInferior(true);
    const correoLimpio = formInferior.email.trim().toLowerCase();

    if (!correoLimpio.includes('@') || !correoLimpio.includes('.')) {
      alert("Por favor ingresa un correo electrónico válido.");
      setCargandoInferior(false);
      return;
    }

    const qrSourceGuardado = typeof window !== 'undefined' ? sessionStorage.getItem('arienzo_qr_source') : null;
    const origenDinamico = qrSourceGuardado ? 'QR Valla Obra' : 'Landing - Formulario Inferior';
    const campanaDinamica = qrSourceGuardado || 'Tráfico Web General';

    try {
      const { error: errorUpsert } = await supabase.from('clientes').upsert([{
        nombres: formInferior.nombres,
        telefono: formInferior.telefono,
        email: correoLimpio,
        ciudad_residencia: formInferior.ciudad,
        tipo: 'prospecto',
        origen_captacion: origenDinamico,
        campana: campanaDinamica,
        estado: 'Interesado',
        temperatura: '☀️ Tibio',
        estado_acceso: 'pendiente',
        created_at: new Date().toISOString()
      }], { onConflict: 'email' });

      if (errorUpsert) {
        console.error("Error al insertar Lead Formulario Inferior:", errorUpsert);
        alert("Hubo un problema al registrar tus datos en la base. Inténtalo de nuevo.");
        setCargandoInferior(false);
        return;
      }

      localStorage.setItem('arienzo_lead_email', correoLimpio);
      await trackEventRadar('REGISTRO_COMPLETADO', `Se registró desde el formulario inferior en: ${origenDinamico}`);

      if (typeof window !== 'undefined' && (window as any).fbq) {
        (window as any).fbq('track', 'Lead');
      }

      setRegistroInferiorEnviado(true);
      setFormInferior({ nombres: '', telefono: '', email: '', ciudad: '' });
    } catch (error) {
      console.error(error);
      alert("Ocurrió un error inesperado.");
    } finally {
      setCargandoInferior(false);
    }
  };

  const procesarDescargaBrochure = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    const correoLimpio = formBrochure.email.trim().toLowerCase();

    if (!correoLimpio.includes('@') || !correoLimpio.includes('.')) {
      alert("Por favor ingresa un correo electrónico válido.");
      setCargando(false);
      return;
    }

    const qrSourceGuardado = typeof window !== 'undefined' ? sessionStorage.getItem('arienzo_qr_source') : null;

    try {
      const { error: errorDescarga } = await supabase.from('clientes').upsert([{
        nombres: formBrochure.nombres,
        telefono: formBrochure.telefono,
        email: correoLimpio,
        ciudad_residencia: formBrochure.ciudad,
        tipo: 'prospecto',
        origen_captacion: qrSourceGuardado ? 'QR Valla Obra' : 'Landing - Descarga Brochure',
        campana: qrSourceGuardado || 'Tráfico Web General',
        estado: 'Interesado',
        temperatura: '☀️ Tibio',
        created_at: new Date().toISOString()
      }], { onConflict: 'email' });

      if (errorDescarga) {
        console.error("Error al descargar brochure:", errorDescarga);
        alert("Hubo un problema al procesar tu descarga. Inténtalo de nuevo.");
        setCargando(false);
        return;
      }

      localStorage.setItem('arienzo_lead_email', correoLimpio);
      await trackEventRadar('DESCARGA_BROCHURE', `Descargó el brochure exitosamente. Correo: ${correoLimpio}`);

      if (typeof window !== 'undefined' && (window as any).fbq) {
        (window as any).fbq('track', 'Lead');
      }

      window.open('https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/documentos-publicos/Brochure_Arienzo%20.pdf', '_blank');
      setBrochureDescargado(true);
      
      setTimeout(() => {
        setMostrarModalBrochure(false);
        setBrochureDescargado(false);
        setFormBrochure({ nombres: '', telefono: '', email: '', ciudad: '' });
      }, 4000);
      
    } catch (error) {
      console.error(error);
      alert("Ocurrió un error inesperado.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#F9F7F5] text-neutral-800 antialiased selection:bg-[#964B36] selection:text-white overflow-x-hidden font-sans"
      style={{ fontFamily: "'Plus Jakarta Sans', 'Outfit', sans-serif" }}
    >
      {/* Precarga de portada y tipografías para reducir tiempo de primer pintado */}
      <link rel="preload" as="image" href={IMAGEN_PORTADA_AEREA} fetchPriority="high" />
      <link rel="preconnect" href="https://ijzqqbybubruthargcnq.supabase.co" />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        rel="stylesheet"
      />

      {/* Script de Facebook Pixel con carga diferida para no frenar el primer pintado */}
      <Script id="facebook-pixel" strategy="lazyOnload">
        {`
          !function(f,b,e,v,n,t,s)
          {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};
          if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
          n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t,s)}(window, document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          fbq('init', '1698482924903057');
          fbq('track', 'PageView');
        `}
      </Script>

      {/* NAVEGACIÓN */}
      <header className={`fixed top-0 w-full z-40 transition-all duration-500 ${scrolled ? 'bg-white/95 backdrop-blur-md shadow-sm py-4 md:py-5' : 'bg-transparent py-5 md:py-7'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 flex justify-between items-center gap-3">
          <img 
            src={scrolled ? "https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/arienzo-logo-terracota.svg" : "https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/arienzo-logo-blanco.svg"} 
            alt="Arienzo Living Barbasquillo Manta"
            className="w-[132px] sm:w-[155px] md:w-[195px] h-auto transition-all duration-500 shrink-0"
          />

          <nav className="hidden lg:flex items-center gap-8">
            {[
              { id: 'ubicacion', label: 'Ubicación' },
              { id: 'amenidades', label: 'Amenidades' },
              { id: 'planos', label: 'Planos' },
              { id: 'galeria', label: 'Galería' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => irASeccion(item.id)}
                className={`text-xs font-semibold uppercase tracking-[0.16em] transition-colors ${
                  scrolled
                    ? 'text-neutral-700 hover:text-[#964B36]'
                    : 'text-white/90 hover:text-[#F3E6BE] [text-shadow:0_1px_6px_rgba(0,0,0,0.85)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button 
            onClick={() => abrirModalVIP()}
            className={`text-[11px] sm:text-xs md:text-[13px] font-semibold uppercase tracking-[0.14em] sm:tracking-[0.16em] px-4 py-2.5 sm:px-6 md:px-7 md:py-3 rounded-full transition-all duration-300 shrink-0 ${scrolled ? 'bg-[#964B36] text-white hover:bg-[#7d3e2c] shadow-sm' : 'bg-black/35 backdrop-blur-md text-white border border-white/75 hover:bg-white hover:text-[#964B36]'}`}
          >
            Registrarse
          </button>
        </div>
      </header>

      {/* 1. HERO INMERSIVO */}
      <section className="relative min-h-[100svh] flex flex-col items-center justify-center bg-[#21242E] py-24 sm:py-28">
        <img 
          src={IMAGEN_PORTADA_AEREA} 
          alt="Arienzo Living Barbasquillo Manta - Vista Aérea Terraza y Rooftop"
          className="absolute inset-0 w-full h-full object-cover object-center z-0"
          fetchPriority="high"
          loading="eager"
          decoding="async"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/25 to-black/65 z-0"></div>

        <div className="relative z-10 text-center px-4 sm:px-6 w-full max-w-5xl mx-auto pt-10 sm:pt-12">
          <div className="mb-5 sm:mb-7 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
            <span
              className="text-[15px] sm:text-lg md:text-[19px] font-bold tracking-[0.2em] sm:tracking-[0.24em] text-[#F3E6BE] uppercase [text-shadow:0_2px_16px_rgba(0,0,0,0.98),0_1px_4px_rgba(0,0,0,1)]"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              PREVENTA
            </span>
            <span className="text-[#F3E6BE] font-bold text-base sm:text-lg [text-shadow:0_2px_12px_rgba(0,0,0,0.95)]">·</span>
            <span
              className="text-sm sm:text-base md:text-[17px] font-semibold tracking-[0.18em] sm:tracking-[0.22em] text-white uppercase [text-shadow:0_2px_14px_rgba(0,0,0,0.95),0_1px_4px_rgba(0,0,0,0.98)]"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              BARBASQUILLO, MANTA
            </span>
          </div>
          
          <h1
            className="text-[2.35rem] sm:text-[3.35rem] md:text-[3.95rem] lg:text-[4.35rem] font-semibold text-white leading-[1.08] mb-6 sm:mb-7 tracking-[-0.02em] [text-shadow:0_4px_24px_rgba(0,0,0,0.85),0_2px_6px_rgba(0,0,0,0.95)] max-w-4xl mx-auto"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            Exclusividad, lujo <br />
            <span className="font-semibold text-[#F3E6BE]">y ubicación.</span>
          </h1>
          
          <div className="mb-8 sm:mb-10 md:mb-12 flex flex-col items-center">
            <p className="text-[1.25rem] sm:text-[1.65rem] md:text-[29px] text-white font-semibold tracking-wide [text-shadow:0_3px_18px_rgba(0,0,0,0.88),0_1px_4px_rgba(0,0,0,0.98)]">
              22 departamentos <span className="text-[#F3E6BE]/85 font-normal mx-1.5 sm:mx-2">|</span> <span className="text-[#F3E6BE] font-bold">Desde $129.000</span>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 md:gap-5 max-w-md sm:max-w-none mx-auto">
            <button 
              onClick={abrirCalendly}
              className="group w-full sm:w-auto bg-[#964B36] text-white px-8 py-3.5 sm:px-9 sm:py-4 md:px-11 md:py-4 rounded-full text-xs md:text-sm font-semibold uppercase tracking-[0.14em] sm:tracking-[0.15em] transition-all duration-300 ring-2 ring-[#F3E6BE]/75 shadow-[0_10px_30px_rgba(150,75,54,0.85)] hover:bg-[#7d3e2c] hover:ring-[#F3E6BE] hover:shadow-[0_14px_38px_rgba(150,75,54,0.95)] hover:-translate-y-1 flex items-center justify-center gap-2.5"
            >
              <svg className="w-4 h-4 text-[#F3E6BE] group-hover:scale-110 transition-transform shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
              Agendar Presentación
            </button>
            <button 
              onClick={() => abrirModalVIP()}
              className="w-full sm:w-auto bg-black/40 backdrop-blur-md border border-white/75 text-white px-8 py-3.5 sm:px-8 sm:py-4 md:px-10 md:py-4 rounded-full text-xs md:text-sm font-semibold uppercase tracking-[0.14em] hover:bg-white hover:text-[#964B36] transition-all duration-300 hover:-translate-y-1 shadow-[0_6px_24px_rgba(0,0,0,0.4)]"
            >
              Solicitar Precios
            </button>
          </div>
        </div>

        <div className="absolute bottom-5 right-5 sm:bottom-6 sm:right-6 md:bottom-10 md:right-10 z-20 flex flex-col items-end">
          <span className="text-[10px] md:text-xs font-medium text-white/90 uppercase tracking-[0.18em] sm:tracking-[0.2em] mb-1 [text-shadow:0_2px_8px_rgba(0,0,0,0.85)]">Diseño Arquitectónico</span>
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="w-5 md:w-8 h-[1px] bg-[#F3E6BE] shadow-sm"></div>
            <span
              className="text-xs md:text-sm font-semibold tracking-[0.15em] sm:tracking-[0.16em] text-[#F3E6BE] uppercase [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              Diez + Muller
            </span>
          </div>
        </div>
      </section>

      {/* 2. UBICACIÓN */}
      <section id="ubicacion" className="scroll-mt-20 py-16 sm:py-20 md:py-32 px-4 sm:px-6 bg-[#F9F7F5] relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:40px_40px]"></div>

        <div className="max-w-6xl mx-auto relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-16 items-center">
            
            <div className="md:col-span-5 z-10 order-2 md:order-1">
              <div className="flex items-center gap-3.5 sm:gap-4 mb-5 sm:mb-6">
                <div className="h-[2px] w-7 sm:w-8 bg-[#964B36]"></div>
                <span
                  className="text-xs sm:text-sm md:text-[15px] font-semibold tracking-[0.18em] sm:tracking-[0.2em] text-[#964B36] uppercase"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  Barbasquillo, Manta
                </span>
              </div>
              <h3
                className="text-3xl sm:text-4xl md:text-5xl font-semibold text-neutral-900 leading-[1.12] mb-5 sm:mb-6 md:mb-8 tracking-[-0.015em]"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                La mejor zona <br className="hidden md:block"/> de la ciudad.
              </h3>
              <p className="text-base sm:text-[17px] md:text-[19px] text-neutral-700 font-normal leading-[1.7] mb-6">
                Vivir en Arienzo es disfrutar de una ubicación estratégica. A pasos de La Quadra y del nuevo Riocentro Plaza Barbasquillo, con acceso inmediato a hoteles, restaurantes y las principales vías de conexión.
              </p>
            </div>

            <div className="md:col-span-7 relative order-1 md:order-2 flex justify-center md:justify-end">
              <div className="relative w-full max-w-[600px]">
                
                <div className="absolute -inset-4 bg-[#D1C292]/20 rounded-2xl transform translate-x-4 translate-y-4 hidden md:block z-0"></div>
                
                <div className="absolute -top-5 left-2.5 sm:-top-6 sm:left-3 md:-top-7 md:left-5 z-20 bg-white/95 backdrop-blur-md px-4 py-3 sm:px-5 sm:py-3.5 md:px-6 md:py-4 rounded-2xl shadow-[0_15px_35px_rgba(0,0,0,0.12)] border border-[#D1C292]/60 flex items-center gap-3 sm:gap-3.5">
                  <div className="relative flex h-4 w-4 md:h-5 md:w-5 items-center justify-center shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#25D366] opacity-75 duration-1000"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 md:h-3.5 md:w-3.5 bg-[#25D366] border-2 border-white shadow-sm"></span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] sm:text-[11px] md:text-xs font-semibold tracking-[0.16em] sm:tracking-[0.18em] text-[#964B36] uppercase">Ubicación Privilegiada</span>
                    <span className="text-xs sm:text-sm md:text-[15px] font-semibold text-neutral-900 tracking-tight">Alta Plusvalía Garantizada</span>
                  </div>
                </div>

                <div className="relative w-full aspect-[4/5] md:aspect-[3/4] rounded-xl overflow-hidden shadow-2xl group z-10 bg-[#EAE3DC]">
                  <img 
                    src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/ubicacion-arienzo3.jpg" 
                    alt="Ubicación estratégica de Arienzo Living en Barbasquillo, Manta" 
                    className="absolute inset-0 w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="absolute inset-0 bg-black/5 group-hover:bg-transparent transition-colors duration-500"></div>
                </div>

              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LA FRANJA TERRACOTA CON LOGO */}
      <div className="relative h-[180px] sm:h-[200px] md:h-[260px] flex justify-center items-center shadow-inner z-20 bg-[#964B36] overflow-hidden px-4">
        <div className="absolute inset-0 bg-gradient-to-r from-[#87412e] via-[#964B36] to-[#a3533d]"></div>
        <div className="relative z-10 w-[190px] sm:w-[220px] md:w-[300px] h-[60px] sm:h-[68px] md:h-[90px] hover:scale-105 transition-transform duration-700">
          <img 
            src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/logo%20arienzo%20living%20dorado_Mesa%20de%20trabajo%201.svg" 
            alt="Arienzo Living" 
            className="w-full h-full object-contain drop-shadow-2xl" 
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>

      {/* 3. AMENIDADES (AQUÍ EMPIEZA A APARECER EL BOTÓN FLOTANTE DE WHATSAPP) */}
      <section id="amenidades" ref={amenidadesRef} className="scroll-mt-20 py-16 sm:py-20 md:py-28 px-4 sm:px-6 bg-white border-y border-[#EAE3DC] relative overflow-hidden">
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center mb-12 sm:mb-16 md:mb-20">
            <span
              className="text-xs sm:text-sm md:text-[15px] font-semibold tracking-[0.18em] sm:tracking-[0.2em] text-[#964B36] uppercase mb-3 sm:mb-4 block"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              Amenidades Exclusivas
            </span>
            <h3
              className="text-3xl sm:text-4xl md:text-5xl font-semibold text-neutral-900 tracking-[-0.015em] mb-5 sm:mb-6 leading-[1.12]"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              Espacios pensados para vivir.
            </h3>
            <p className="max-w-2xl mx-auto text-base sm:text-[17px] md:text-[19px] text-neutral-600 font-normal leading-[1.7]">
              El rooftop reúne las áreas comunes en un solo nivel, organizadas para una circulación fluida y funcionamiento eficiente, elevando tu experiencia diaria.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            <div className="group bg-white rounded-2xl overflow-hidden border border-[#EAE3DC] shadow-sm hover:shadow-xl transition-all duration-500 hover:-translate-y-2">
              <div className="aspect-[4/3] overflow-hidden relative bg-[#EAE3DC]">
                <img 
                  src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-PISCINA-PARA-PAGINA.jpg" 
                  alt="Piscina y Rooftop de Arienzo Living" 
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                  loading="lazy" 
                  decoding="async"
                />
              </div>
              <div className="p-6 sm:p-8">
                <div className="w-8 h-[2px] bg-[#D1C292] mb-4 transition-all duration-300 group-hover:w-16"></div>
                <h4 className="text-xl sm:text-2xl font-semibold text-neutral-900 mb-3" style={{ fontFamily: "'Outfit', sans-serif" }}>Piscina & Rooftop</h4>
                <p className="text-[15px] sm:text-[16px] md:text-[17px] text-neutral-700 font-normal leading-[1.65]">
                  Concebida desde la experiencia de uso. Un ambiente donde el bienestar, el diseño y la comodidad encuentran el equilibrio perfecto, incluyendo un área de BBQ.
                </p>
              </div>
            </div>

             <div className="group bg-white rounded-2xl overflow-hidden border border-[#EAE3DC] shadow-sm hover:shadow-xl transition-all duration-500 hover:-translate-y-2">
              <div className="aspect-[4/3] overflow-hidden relative bg-[#EAE3DC]">
                <img 
                  src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-living-arienzo.jpg" 
                  alt="Social Living y Gimnasio en Arienzo Living" 
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                  loading="lazy" 
                  decoding="async"
                />
              </div>
              <div className="p-6 sm:p-8">
                <div className="w-8 h-[2px] bg-[#D1C292] mb-4 transition-all duration-300 group-hover:w-16"></div>
                <h4 className="text-xl sm:text-2xl font-semibold text-neutral-900 mb-3" style={{ fontFamily: "'Outfit', sans-serif" }}>Social Living & Gym</h4>
                <p className="text-[15px] sm:text-[16px] md:text-[17px] text-neutral-700 font-normal leading-[1.65]">
                  Un ambiente flexible que integra áreas de descanso, coworking y un gimnasio panorámico. Pensado para entrenar o trabajar de forma remota.
                </p>
              </div>
            </div>

             <div className="group bg-white rounded-2xl overflow-hidden border border-[#EAE3DC] shadow-sm hover:shadow-xl transition-all duration-500 hover:-translate-y-2">
              <div className="aspect-[4/3] overflow-hidden relative bg-[#EAE3DC]">
                <img 
                  src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/Arienzo-Plaza-Comercial-1-1.jpg" 
                  alt="Plaza Comercial de planta baja en Arienzo Living" 
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                  loading="lazy" 
                  decoding="async"
                />
              </div>
              <div className="p-6 sm:p-8">
                <div className="w-8 h-[2px] bg-[#D1C292] mb-4 transition-all duration-300 group-hover:w-16"></div>
                <h4 className="text-xl sm:text-2xl font-semibold text-neutral-900 mb-3" style={{ fontFamily: "'Outfit', sans-serif" }}>Área Comercial</h4>
                <p className="text-[15px] sm:text-[16px] md:text-[17px] text-neutral-700 font-normal leading-[1.65]">
                  Un retail de planta baja curado para complementar tu experiencia. Marcas seleccionadas por su calidad, conveniencia y afinidad con el proyecto.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4.5. ESPACIOS DE AUTOR */}
      <section id="planos" className="scroll-mt-20 py-20 sm:py-24 md:py-32 px-4 md:px-8 bg-[#FDFCFB] border-y border-[#EAE3DC] relative overflow-hidden">
        
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-[size:48px_48px] z-0"></div>
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-3xl h-[1px] bg-gradient-to-r from-transparent via-[#D1C292]/50 to-transparent z-0"></div>
        
        <div className="hidden md:block absolute -left-20 top-20 w-[500px] h-[500px] bg-[#964B36]/5 rounded-full blur-[100px] pointer-events-none z-0"></div>
        <div className="hidden md:block absolute -right-20 bottom-10 w-[500px] h-[500px] bg-[#D1C292]/10 rounded-full blur-[100px] pointer-events-none z-0"></div>

        <div className="max-w-5xl mx-auto relative z-10">
          
          <div className="text-center mb-12 sm:mb-16 md:mb-20">
            <div className="flex items-center justify-center gap-3 sm:gap-4 mb-5 sm:mb-6">
              <div className="h-[1px] w-7 sm:w-12 bg-[#964B36]/40"></div>
              <span
                className="text-xs md:text-sm font-semibold tracking-[0.2em] sm:tracking-[0.24em] text-[#964B36] uppercase"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                Colección de Planos
              </span>
              <div className="h-[1px] w-7 sm:w-12 bg-[#964B36]/40"></div>
            </div>
            
            <h2
              className="text-[#21242E] text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.02em] mb-5 sm:mb-6 leading-tight drop-shadow-sm"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              Tipologías <span className="font-medium text-neutral-500">de Autor</span>
            </h2>
            
            <p className="max-w-2xl mx-auto text-base sm:text-[17px] md:text-xl text-neutral-700 font-normal leading-[1.7]">
              Explore nuestra exclusiva colección de <strong className="text-neutral-900 font-semibold">departamentos de 1, 2 y 3 dormitorios</strong>. Seleccione el modelo ideal para visualizar sus detalles y cotizar su inversión en tiempo real.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4 md:gap-5 max-w-4xl mx-auto">
            {modelosArienzo.map((mod) => (
              <button
                key={mod.id}
                onClick={() => abrirPlanoInteractivo(mod)}
                className="group relative flex flex-col items-center justify-center py-5 px-3 w-full h-24 md:h-28 rounded-2xl transition-all duration-500 border-[2px] border-dashed border-[#D1C292]/80 bg-white/95 backdrop-blur-sm shadow-[0_8px_20px_rgba(0,0,0,0.04)] hover:bg-white hover:border-solid hover:border-[#964B36]/80 hover:shadow-[0_20px_40px_rgba(150,75,54,0.15)] hover:-translate-y-2 overflow-hidden"
              >
                {mod.agotado && (
                  <div className="absolute top-2.5 -right-7 bg-red-800 text-white text-[10px] font-semibold tracking-wider uppercase py-1 px-9 transform rotate-45 shadow-sm z-10">
                    Sold Out
                  </div>
                )}

                <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#D1C292] to-[#964B36] scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-500 ease-out"></div>
                
                <span
                  className={`text-[#21242E] group-hover:text-[#964B36] text-xl sm:text-2xl md:text-3xl font-semibold tracking-tight transition-colors mb-1.5 ${mod.agotado ? 'opacity-60' : ''}`}
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  {mod.area.replace('m²', '')}
                  <span className="text-sm font-medium text-neutral-500 ml-0.5 group-hover:text-[#964B36]/80">m²</span>
                </span>
                
                <div className={`flex items-center gap-1.5 ${mod.agotado ? 'opacity-60' : ''}`}>
                  <svg className="w-4 h-4 text-[#964B36]/80 group-hover:text-[#964B36] transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 12h18M3 16h18M5 12V8a2 2 0 012-2h10a2 2 0 012 2v4M7 16v2m10-2v2"></path>
                  </svg>
                  <span className="text-neutral-700 group-hover:text-[#964B36] text-xs md:text-[13px] font-semibold uppercase tracking-[0.14em] transition-colors">{mod.dorms} Dorm.</span>
                </div>
              </button>
            ))}
          </div>

        </div>
      </section>

      {/* MODAL INMERSIVO DEL PLANO INTERACTIVO */}
      {mostrarModalPlano && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 md:p-6 bg-[#21242E]/90 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setMostrarModalPlano(false)}>
          
          <div className="bg-white w-full max-w-4xl rounded-2xl md:rounded-3xl overflow-hidden shadow-2xl flex flex-col relative animate-in zoom-in-95 duration-300" onClick={(e) => e.stopPropagation()}>
            
            <button 
              onClick={() => setMostrarModalPlano(false)}
              className="absolute top-4 right-4 md:top-5 md:right-5 w-10 h-10 bg-neutral-100 hover:bg-[#964B36] text-neutral-600 hover:text-white rounded-full flex items-center justify-center transition-colors z-20 shadow-sm"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>

            <div className="flex flex-col w-full">
              
              <div className="px-6 pt-8 pb-4 md:px-10 md:pt-10 text-center border-b border-[#EAE3DC] bg-white relative overflow-hidden">
                {modeloActivo.agotado && (
                   <span className="inline-block bg-red-100 text-red-800 text-xs font-semibold uppercase tracking-widest px-3.5 py-1 rounded-full mb-3">
                     Unidades Agotadas
                   </span>
                )}
                <h3 className="text-xs md:text-sm font-semibold tracking-[0.22em] text-[#964B36] uppercase mb-1.5 md:mb-2">Distribución Espacial</h3>
                <div className="text-3xl md:text-4xl font-semibold text-neutral-900 tracking-tight" style={{ fontFamily: "'Outfit', sans-serif" }}>{modeloActivo.area}</div>
                {!modeloActivo.agotado && (
                  <p className="text-xs sm:text-[13px] text-neutral-500 mt-1.5 font-medium">
                    Reserva desde <strong className="text-neutral-800">$2.500</strong> · Entrada diferida durante construcción
                  </p>
                )}
              </div>

              <div className="w-full h-[280px] sm:h-[350px] md:h-[420px] bg-[#FDFCFB] flex items-center justify-center p-4 md:p-8 relative group cursor-zoom-in" onClick={(e) => { e.stopPropagation(); setPlanoZoom(modeloActivo.imagen); }}>
                <img 
                  src={modeloActivo.imagen} 
                  alt={`Plano Arienzo ${modeloActivo.area}`}
                  className="max-w-full max-h-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-[1.02]"
                  decoding="async"
                />
                <div className="absolute bottom-3 right-3 sm:bottom-5 sm:right-5 bg-white/95 backdrop-blur-md rounded-full p-2.5 sm:p-3 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shadow-md text-[#964B36] animate-pulse md:animate-none">
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"></path></svg>
                </div>
              </div>

              <div className="bg-white px-5 py-6 md:px-10 md:py-7 border-t border-[#EAE3DC] flex flex-col gap-6">
                
                <div className="flex flex-row items-center justify-between sm:justify-center w-full gap-2 sm:gap-10 text-[#21242E]">
                  
                  <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2 text-center">
                    <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 stroke-current text-[#964B36]" fill="none" viewBox="0 0 24 24" strokeWidth="1.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 12h18M3 16h18M5 12V8a2 2 0 012-2h10a2 2 0 012 2v4M7 16v2m10-2v2"></path>
                    </svg>
                    <span className="text-xs sm:text-sm md:text-base font-semibold leading-tight">{modeloActivo.dorms} Dorm.</span>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2 text-center">
                    <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 stroke-current text-[#964B36]" fill="none" viewBox="0 0 24 24" strokeWidth="1.5">
                       <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v6m-4 0h8m-6 4v1m4-1v1m-2 2v1"></path>
                       <path strokeLinecap="round" strokeLinejoin="round" d="M12 2a4 4 0 00-4 4"></path>
                    </svg>
                    <span className="text-xs sm:text-sm md:text-base font-semibold leading-tight">{modeloActivo.banos}</span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2 text-center">
                    <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 stroke-current text-[#964B36]" fill="none" viewBox="0 0 24 24" strokeWidth="1.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 21v-4a2 2 0 012-2h12a2 2 0 012 2v4M4 15V8a2 2 0 012-2h12a2 2 0 012 2v7M8 15v6M16 15v6"></path>
                    </svg>
                    <span className="text-xs sm:text-sm md:text-base font-semibold leading-tight">{modeloActivo.extras}</span>
                  </div>
                  
                  {modeloActivo.lavanderia && (
                    <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2 text-center">
                      <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 stroke-current text-[#964B36]" fill="none" viewBox="0 0 24 24" strokeWidth="1.5">
                        <rect x="5" y="3" width="14" height="18" rx="2" strokeLinecap="round" strokeLinejoin="round"></rect>
                        <circle cx="12" cy="13" r="4" strokeLinecap="round" strokeLinejoin="round"></circle>
                        <path d="M8 7h3" strokeLinecap="round" strokeLinejoin="round"></path>
                      </svg>
                      <span className="text-xs sm:text-sm md:text-base font-semibold leading-tight">Lavandería</span>
                    </div>
                  )}

                </div>

                <div className="flex flex-col sm:flex-row justify-center items-center gap-3 md:gap-4 mt-1">
                  <button 
                    onClick={() => { setMostrarModalPlano(false); abrirModalVIP(`Distribución de ${modeloActivo.area}`); }}
                    disabled={modeloActivo.agotado}
                    className={`w-full sm:w-auto px-8 py-3.5 md:px-10 md:py-4 rounded-full text-xs md:text-sm font-semibold uppercase tracking-[0.14em] transition-all duration-300 flex items-center justify-center shadow-lg ${modeloActivo.agotado ? 'bg-neutral-300 text-neutral-500 cursor-not-allowed shadow-none' : 'bg-[#21242E] text-white hover:bg-black hover:-translate-y-0.5'}`}
                  >
                    {modeloActivo.agotado ? 'Unidades Agotadas' : 'Cotizar este Depto.'}
                  </button>
                  
                  <a 
                    href={modeloActivo.agotado ? '#' : `https://wa.me/${WHATSAPP_ARIENZO}?text=${encodeURIComponent(`Hola, quiero cotizar el modelo de ${modeloActivo.area} de ${modeloActivo.dorms} dormitorio(s) en el proyecto Arienzo.`)}`}
                    target={modeloActivo.agotado ? '_self' : '_blank'}
                    rel="noopener noreferrer"
                    onClick={(e) => { 
                      if(modeloActivo.agotado) { e.preventDefault(); return; }
                      trackEventRadar('CLIC_WHATSAPP_PLANO', `Hizo clic en WhatsApp para el plano ${modeloActivo.area}`) 
                    }}
                    className={`w-full sm:w-auto px-8 py-3.5 md:px-10 md:py-4 rounded-full text-xs md:text-sm font-semibold uppercase tracking-[0.14em] transition-all duration-300 flex items-center justify-center gap-2 ${modeloActivo.agotado ? 'border border-neutral-300 text-neutral-400 cursor-not-allowed bg-transparent' : 'bg-transparent border-2 border-[#25D366] text-[#128C7E] hover:bg-[#25D366] hover:text-white hover:-translate-y-0.5'}`}
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>
                    Hablar con un asesor
                  </a>
                </div>

              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. GALERÍA DEL PROYECTO (MISMO TONO CARBÓN QUE RESPALDO INSTITUCIONAL) */}
      <section id="galeria" className="scroll-mt-20 py-16 md:py-20 bg-[#21242E] relative overflow-hidden text-center">
        <div className="max-w-6xl mx-auto relative z-10 px-4 sm:px-6 mb-6">
          <span className="text-xs md:text-sm font-semibold tracking-[0.22em] sm:tracking-[0.24em] text-[#E8D9AD] uppercase mb-3 block">Galería del Proyecto</span>
          <h3 className="text-3xl md:text-4xl font-semibold text-white tracking-tight" style={{ fontFamily: "'Outfit', sans-serif" }}>Imágenes que hablan por sí solas.</h3>
        </div>

        <div className="relative w-full z-20 mb-8">
          <button
            type="button"
            onClick={() => desplazarCarrusel('izq')}
            aria-label="Imagen anterior"
            className="hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-black/55 hover:bg-[#964B36] text-white border border-white/25 backdrop-blur-md absolute left-6 top-1/2 -translate-y-1/2 z-30 transition-all shadow-lg"
          >
            &#8249;
          </button>

          <button
            type="button"
            onClick={() => desplazarCarrusel('der')}
            aria-label="Imagen siguiente"
            className="hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-black/55 hover:bg-[#964B36] text-white border border-white/25 backdrop-blur-md absolute right-6 top-1/2 -translate-y-1/2 z-30 transition-all shadow-lg"
          >
            &#8250;
          </button>

          <div 
            ref={carruselRef}
            className="flex overflow-x-auto snap-x snap-mandatory gap-4 md:gap-8 px-[50vw] py-8 items-center scroll-smooth [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
          >
            {imagenesInfinitas.map((img, index) => (
              <div 
                key={index} 
                onClick={() => clickImagen(index)} 
                className="relative shrink-0 snap-center w-[78vw] sm:w-[75vw] md:w-[40vw] max-w-[600px] aspect-[4/3] md:aspect-[16/9] rounded-2xl overflow-hidden cursor-pointer shadow-[0_15px_35px_rgba(0,0,0,0.3)] transition-all duration-500 hover:scale-[1.02] bg-[#1a1d24] group"
              >
                <img 
                  src={img} 
                  alt={`Arienzo Living Barbasquillo Manta - Render ${(index % imagenesGaleria.length) + 1}`} 
                  className="absolute inset-0 w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity duration-500" 
                  loading="lazy"
                  decoding="async"
                />
                <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors duration-300"></div>
                
                <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md rounded-full p-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"></path></svg>
                </div>
              </div>
            ))}
          </div>
          
          <div className="max-w-6xl mx-auto px-6 mt-2 relative z-10 flex justify-center">
            <span className="flex items-center justify-center gap-2 text-xs font-medium tracking-[0.2em] text-white/70 uppercase">
              Desliza para explorar
            </span>
          </div>
        </div>

        <div className="pt-4 max-w-lg mx-auto flex flex-col items-center relative z-10 px-4 sm:px-6">
          <button 
            onClick={abrirModalBrochureTracking}
            className="bg-transparent border-2 border-[#E8D9AD] text-[#E8D9AD] px-8 py-3.5 sm:px-9 rounded-full text-xs md:text-sm font-semibold uppercase tracking-[0.15em] hover:bg-[#E8D9AD] hover:text-[#21242E] transition-all duration-300 w-full sm:w-auto"
          >
            Descargar Brochure Oficial
          </button>
        </div>
      </section>

      {/* LIGHTBOX GALERÍA */}
      {imagenIndex !== null && (
        <div 
          className="fixed inset-0 bg-[#21242E]/98 z-[70] flex items-center justify-center p-4 md:p-8 backdrop-blur-md animate-in fade-in cursor-zoom-out" 
          onClick={() => setImagenIndex(null)}
        >
          <button className="absolute top-6 right-6 text-white/70 hover:text-white text-5xl font-light transition-colors z-50 cursor-pointer" onClick={(e) => { e.stopPropagation(); setImagenIndex(null); }}>&times;</button>
          <button onClick={(e) => { e.stopPropagation(); prevImagen(e); }} className="absolute left-2 md:left-10 text-white/60 hover:text-white text-5xl md:text-7xl p-2 md:p-4 z-50 transition-all hover:scale-110 cursor-pointer">&#8249;</button>
          
          <div className="relative w-full max-w-5xl h-[80vh] flex items-center justify-center">
            <img 
              src={imagenesGaleria[imagenIndex]} 
              alt="Vista Ampliada" 
              className="max-w-full max-h-[80vh] object-contain rounded-md shadow-2xl pointer-events-none" 
            />
          </div>
          
          <button onClick={(e) => { e.stopPropagation(); nextImagen(e); }} className="absolute right-2 md:right-10 text-white/60 hover:text-white text-5xl md:text-7xl p-2 md:p-4 z-50 transition-all hover:scale-110 cursor-pointer">&#8250;</button>
        </div>
      )}

      {/* LIGHTBOX ZOOM PLANOS */}
      {planoZoom && (
        <div 
          className="fixed inset-0 bg-white/95 z-[80] flex items-center justify-center p-8 md:p-24 backdrop-blur-md animate-in fade-in cursor-zoom-out" 
          onClick={() => setPlanoZoom(null)}
        >
          <button className="absolute top-6 right-6 text-neutral-600 hover:text-neutral-900 text-5xl font-light transition-colors z-50 cursor-pointer" onClick={(e) => { e.stopPropagation(); setPlanoZoom(null); }}>&times;</button>
          
          <div className="relative w-full h-full max-w-6xl mx-auto flex items-center justify-center">
            <img 
              src={planoZoom} 
              alt="Plano Ampliado" 
              className="max-w-full max-h-full object-contain mix-blend-multiply drop-shadow-2xl animate-in zoom-in-95 pointer-events-none" 
            />
          </div>
        </div>
      )}

      {/* 6. VISIÓN DE INVERSIÓN */}
      <section className="py-16 sm:py-20 md:py-28 px-4 sm:px-6 bg-[#FDFCFB] relative border-t border-[#EAE3DC] overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:40px_40px]"></div>
        <div className="hidden md:block absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#D1C292]/10 rounded-full blur-[120px] pointer-events-none z-0"></div>
        
        <div className="max-w-3xl mx-auto text-center relative z-10">
          <div className="w-[1px] h-12 bg-gradient-to-b from-transparent to-[#964B36] mx-auto mb-6"></div>
          
          <span className="text-xs md:text-sm font-semibold tracking-[0.22em] sm:tracking-[0.24em] text-[#964B36] uppercase mb-4 block">Inversión Temprana</span>
          <h3 className="text-3xl sm:text-4xl md:text-5xl font-semibold text-neutral-900 mb-6 tracking-[-0.015em] leading-[1.12]" style={{ fontFamily: "'Outfit', sans-serif" }}>Visión de Inversión</h3>
          
          <p className="text-base sm:text-[17px] md:text-[19px] text-neutral-700 font-normal leading-[1.7] mb-10">
            Arienzo representa una entrada estratégica en un sector premium consolidado. Ingresar en la etapa de <strong className="font-semibold text-[#964B36]">lanzamiento en planos</strong> permite capturar la mayor plusvalía del proyecto. Un formato íntimo que ofrece exclusividad y flexibilidad, ideal tanto para residencia principal como para modelo de renta.
          </p>

          <button 
            onClick={() => abrirModalVIP()}
            className="inline-flex items-center justify-center gap-3 text-xs md:text-sm font-semibold tracking-[0.14em] bg-[#21242E] text-white px-8 py-3.5 sm:px-9 rounded-full hover:bg-[#964B36] hover:-translate-y-1 transition-all duration-300 shadow-lg w-full sm:w-auto"
          >
            CONSULTAR PRECIOS EN PLANOS <span className="text-base">→</span>
          </button>
        </div>
      </section>

      {/* 7. RESPALDO INSTITUCIONAL (CARBÓN #21242E Y PÁRRAFOS UNIFORMES) */}
      <section className="py-16 sm:py-20 md:py-28 px-4 sm:px-6 bg-[#21242E] text-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14 sm:mb-16 md:mb-20">
            <span className="text-xs sm:text-sm font-semibold tracking-[0.22em] sm:tracking-[0.25em] text-[#F3E6BE] uppercase mb-4 block">Confianza y Experiencia</span>
            <h3 className="text-3xl sm:text-4xl md:text-5xl font-semibold text-white tracking-[-0.015em]" style={{ fontFamily: "'Outfit', sans-serif" }}>Respaldo Institucional</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8 md:divide-x divide-white/15 max-w-7xl mx-auto">
            <div className="md:px-8 text-center group">
              <span className="text-xs md:text-sm font-semibold tracking-[0.2em] uppercase text-[#F3E6BE] block mb-3">Diseño Arquitectónico</span>
              <h4 className="text-xl md:text-2xl font-semibold text-white mb-4" style={{ fontFamily: "'Outfit', sans-serif" }}>DIEZ + MULLER</h4>
              <p className="text-sm md:text-[15px] text-neutral-200 font-normal leading-[1.68]">
                Estudio de arquitectura contemporánea en Ecuador, autores de Serene en Marina Blue. Aportan diseño funcional, elegancia y calidad espacial en cada residencia.
              </p>
            </div>
            <div className="md:px-8 text-center group border-t border-white/15 md:border-t-0 pt-8 md:pt-0">
              <span className="text-xs md:text-sm font-semibold tracking-[0.2em] uppercase text-[#F3E6BE] block mb-3">Construcción</span>
              <h4 className="text-xl md:text-2xl font-semibold text-white mb-4" style={{ fontFamily: "'Outfit', sans-serif" }}>CARRASCO SUAREZ</h4>
              <p className="text-sm md:text-[15px] text-neutral-200 font-normal leading-[1.68]">
                Constructora con trayectoria desde 1992 en obras residenciales en la costa. Respalda la ejecución técnica, seguridad y cumplimiento en cada etapa del proyecto.
              </p>
            </div>
            <div className="md:px-8 text-center group border-t border-white/15 md:border-t-0 pt-8 md:pt-0">
              <span className="text-xs md:text-sm font-semibold tracking-[0.2em] uppercase text-[#F3E6BE] block mb-3">Desarrollo y Ventas</span>
              <h4 className="text-xl md:text-2xl font-semibold text-white mb-4" style={{ fontFamily: "'Outfit', sans-serif" }}>KONKERI</h4>
              <p className="text-sm md:text-[15px] text-neutral-200 font-normal leading-[1.68]">
                Promotora inmobiliaria en Manta enfocada en estructuración y tecnología. Impulsa desarrollos planificados y orientados a la plusvalía sostenible del sector.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 8. CERRADA FINAL + FORMULARIO VIDRIO ESMERILADO SOBRE FONDO B/N CLARO CON TOQUE DORADO SUAVE ABAJO */}
      <section className="relative py-16 sm:py-20 md:py-28 px-4 sm:px-6 overflow-hidden bg-[#FAF7F2]">
        <img
          src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/familia-en-sala-banco-imagenes-ia.jpg"
          alt="Arienzo Barbasquillo"
          className="absolute inset-0 w-full h-full object-cover grayscale opacity-55 z-0"
          loading="lazy"
          decoding="async"
        />
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(250,247,242,0.38) 62%, rgba(209,194,146,0.25) 100%)',
          }}
        ></div>

        <div className="max-w-3xl mx-auto relative z-10">
          <div
            className="border border-[#D1C292]/90 ring-1 ring-[#E8D9AD]/60 rounded-3xl p-5 sm:p-8 md:p-11 shadow-[0_24px_60px_rgba(33,36,46,0.18)]"
            style={{
              backgroundColor: 'rgba(249, 247, 245, 0.36)',
              backdropFilter: 'blur(24px) saturate(140%)',
              WebkitBackdropFilter: 'blur(24px) saturate(140%)',
            }}
          >
            <div className="text-center mb-7 sm:mb-8">
              <span className="text-[11px] sm:text-xs md:text-sm font-semibold tracking-[0.18em] sm:tracking-[0.22em] text-[#964B36] uppercase block mb-2 sm:mb-2.5">
                Colección Limitada · Barbasquillo, Manta
              </span>
              <h2
                className="text-2xl sm:text-3xl md:text-[2.35rem] font-semibold text-[#21242E] tracking-[-0.02em] leading-[1.15] mb-3"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                Sé uno de los pocos privilegiados.
              </h2>
              <p className="text-sm sm:text-[15px] md:text-[17px] text-neutral-800 leading-relaxed max-w-xl mx-auto">
                El privilegio de pertenecer está limitado a <strong className="font-semibold text-[#21242E]">solo 22 departamentos</strong>. Déjanos tus datos para recibir información y precios de Arienzo.
              </p>
            </div>

            {!registroInferiorEnviado ? (
              <form onSubmit={procesarFormularioInferior} className="space-y-3.5 sm:space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <input
                    required
                    type="text"
                    placeholder="Nombres Completos"
                    autoComplete="name"
                    value={formInferior.nombres}
                    onChange={e => setFormInferior({...formInferior, nombres: e.target.value.replace(/[0-9!@#\$%^&*()_+=\[\]{};':"\\|,.<>/?]/g, '')})}
                    className="w-full border border-[#D1C292]/85 rounded-xl px-4 py-3.5 text-base font-medium text-neutral-900 placeholder:text-neutral-600 focus:outline-none focus:border-[#964B36] transition-colors"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.52)',
                      backdropFilter: 'blur(14px)',
                      WebkitBackdropFilter: 'blur(14px)',
                    }}
                  />
                  <input
                    required
                    type="tel"
                    placeholder="WhatsApp (Solo números)"
                    autoComplete="tel"
                    value={formInferior.telefono}
                    onChange={e => setFormInferior({...formInferior, telefono: e.target.value.replace(/\D/g, '').slice(0, 15)})}
                    className="w-full border border-[#D1C292]/85 rounded-xl px-4 py-3.5 text-base font-medium text-neutral-900 placeholder:text-neutral-600 focus:outline-none focus:border-[#964B36] transition-colors"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.52)',
                      backdropFilter: 'blur(14px)',
                      WebkitBackdropFilter: 'blur(14px)',
                    }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <input
                    required
                    type="email"
                    placeholder="Correo Electrónico"
                    autoComplete="email"
                    value={formInferior.email}
                    onChange={e => setFormInferior({...formInferior, email: e.target.value})}
                    className="w-full border border-[#D1C292]/85 rounded-xl px-4 py-3.5 text-base font-medium text-neutral-900 placeholder:text-neutral-600 focus:outline-none focus:border-[#964B36] transition-colors"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.52)',
                      backdropFilter: 'blur(14px)',
                      WebkitBackdropFilter: 'blur(14px)',
                    }}
                  />
                  <select
                    required
                    value={formInferior.ciudad}
                    onChange={e => setFormInferior({...formInferior, ciudad: e.target.value})}
                    className="w-full border border-[#D1C292]/85 rounded-xl px-4 py-3.5 text-base font-medium text-neutral-800 focus:outline-none focus:border-[#964B36] transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.52)',
                      backdropFilter: 'blur(14px)',
                      WebkitBackdropFilter: 'blur(14px)',
                    }}
                  >
                    <option value="" disabled>Selecciona tu ciudad de residencia</option>
                    <option value="Manta">Manta</option>
                    <option value="Quito">Quito</option>
                    <option value="Guayaquil">Guayaquil</option>
                    <option value="Otra Ciudad (Ecuador)">Otra Ciudad (Ecuador)</option>
                    <option value="Exterior">En el Exterior</option>
                  </select>
                </div>

                <div className="pt-2 flex justify-center">
                  <button
                    type="submit"
                    disabled={cargandoInferior}
                    className="w-full sm:w-auto bg-[#964B36] hover:bg-[#7d3e2c] text-white px-9 py-3.5 rounded-full text-xs md:text-sm font-semibold uppercase tracking-[0.14em] transition-all shadow-md hover:shadow-lg disabled:opacity-70"
                  >
                    {cargandoInferior ? 'Enviando...' : 'Enviar Solicitud'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="text-center py-6">
                <div className="w-14 h-14 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M5 13l4 4L19 7"></path></svg>
                </div>
                <h3 className="text-2xl font-semibold text-neutral-900 mb-2" style={{ fontFamily: "'Outfit', sans-serif" }}>Solicitud Recibida</h3>
                <p className="text-base text-neutral-700 max-w-md mx-auto mb-6">
                  Nuestro equipo comercial validará tu información y se comunicará brevemente a tu WhatsApp.
                </p>
                <button
                  type="button"
                  onClick={() => setRegistroInferiorEnviado(false)}
                  className="bg-[#21242E] text-white rounded-full px-7 py-3 text-xs font-semibold uppercase tracking-widest hover:bg-black transition-colors"
                >
                  Enviar otro registro
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* MODAL REGISTRO VIP/COTIZADOR */}
      {mostrarModalVip && (
        <div className="fixed inset-0 bg-[#21242E]/95 z-[60] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white w-full max-w-md p-8 md:p-10 rounded-2xl relative shadow-2xl animate-in zoom-in-95">
            <button 
              onClick={() => { setMostrarModalVip(false); setSolicitudEnviada(false); setFormData({...formData, modeloCotizado: ''}); }}
              className="absolute top-4 right-4 text-neutral-500 hover:text-[#964B36] font-bold w-9 h-9 text-xl flex items-center justify-center bg-neutral-100 rounded-full transition-colors"
            >
              &times;
            </button>
            
            {!solicitudEnviada ? (
              <>
                <div className="text-center mb-7">
                  <div className="w-12 h-1 bg-[#964B36] mx-auto mb-5 rounded-full"></div>
                  <h3 className="text-2xl md:text-3xl font-semibold text-neutral-900 mb-2.5 tracking-tight" style={{ fontFamily: "'Outfit', sans-serif" }}>
                    {formData.modeloCotizado ? 'Solicitar Cotización' : 'Registro Arienzo'}
                  </h3>
                  <p className="text-sm md:text-[15px] text-neutral-600 font-normal leading-relaxed">
                    {formData.modeloCotizado 
                      ? `Ingresa tus datos para recibir la información financiera y detalles del ${formData.modeloCotizado}.`
                      : 'Regístrate en el proyecto y te enviaremos la información financiera, disponibilidad en tiempo real y precios de lanzamiento.'
                    }
                  </p>
                </div>

                <form onSubmit={procesarSolicitudVIP} className="space-y-4">
                  <div>
                    <input 
                      required 
                      type="text" 
                      placeholder="Nombres Completos" 
                      autoComplete="name"
                      value={formData.nombres} 
                      onChange={e => setFormData({...formData, nombres: e.target.value.replace(/[0-9!@#\$%^&*()_+=\[\]{};':"\\|,.<>/?]/g, '')})} 
                      className="w-full bg-neutral-50 border border-neutral-300 rounded-xl p-4 text-base font-medium text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:border-[#964B36] transition-colors" 
                    />
                  </div>
                  <div>
                    <input 
                      required 
                      type="tel" 
                      placeholder="WhatsApp (Solo números)" 
                      autoComplete="tel"
                      value={formData.telefono} 
                      onChange={e => setFormData({...formData, telefono: e.target.value.replace(/\D/g, '').slice(0, 15)})} 
                      className="w-full bg-neutral-50 border border-neutral-300 rounded-xl p-4 text-base font-medium text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:border-[#964B36] transition-colors" 
                    />
                  </div>
                  <div>
                    <input 
                      required 
                      type="email" 
                      placeholder="Correo Electrónico" 
                      autoComplete="email"
                      value={formData.email} 
                      onChange={e => setFormData({...formData, email: e.target.value})} 
                      className="w-full bg-neutral-50 border border-neutral-300 rounded-xl p-4 text-base font-medium text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:border-[#964B36] transition-colors" 
                    />
                  </div>
                  <div>
                    <select
                      required
                      value={formData.ciudad}
                      onChange={e => setFormData({...formData, ciudad: e.target.value})}
                      className="w-full bg-neutral-50 border border-neutral-300 rounded-xl p-4 text-base font-medium text-neutral-700 focus:outline-none focus:border-[#964B36] transition-colors cursor-pointer"
                    >
                      <option value="" disabled>Selecciona tu ciudad de residencia</option>
                      <option value="Manta">Manta</option>
                      <option value="Quito">Quito</option>
                      <option value="Guayaquil">Guayaquil</option>
                      <option value="Otra Ciudad (Ecuador)">Otra Ciudad (Ecuador)</option>
                      <option value="Exterior">En el Exterior</option>
                    </select>
                  </div>
                  
                  <button 
                    type="submit" 
                    disabled={cargando}
                    className="w-full bg-[#964B36] text-white py-4 rounded-xl text-xs md:text-sm font-semibold uppercase tracking-[0.16em] hover:bg-[#7d3e2c] transition-all mt-4 shadow-lg disabled:opacity-70 flex justify-center items-center"
                  >
                    {cargando ? 'Enviando...' : (formData.modeloCotizado ? 'Enviar Solicitud' : 'Registrarse')}
                  </button>
                </form>
              </>
            ) : (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl shadow-inner">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                </div>
                <h3 className="text-2xl md:text-3xl font-semibold text-neutral-900 mb-3 tracking-tight" style={{ fontFamily: "'Outfit', sans-serif" }}>Solicitud Recibida</h3>
                <p className="text-base text-neutral-600 font-normal leading-relaxed mb-8">
                  Nuestro equipo comercial validará tu información y se comunicará brevemente a tu WhatsApp.
                </p>
                <button 
                  onClick={() => { setMostrarModalVip(false); setSolicitudEnviada(false); setFormData({...formData, modeloCotizado: ''}); }}
                  className="bg-neutral-900 text-white rounded-xl px-8 py-4 text-xs md:text-sm font-semibold uppercase tracking-widest hover:bg-neutral-800 transition-colors w-full"
                >
                  Cerrar
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL DESCARGA BROCHURE */}
      {mostrarModalBrochure && (
        <div className="fixed inset-0 bg-[#21242E]/95 z-[60] flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in">
          <div className="bg-white w-full max-w-md p-8 md:p-10 rounded-2xl relative shadow-2xl animate-in zoom-in-95">
            <button 
              onClick={() => { setMostrarModalBrochure(false); setBrochureDescargado(false); }}
              className="absolute top-4 right-4 text-neutral-500 hover:text-[#964B36] font-bold w-9 h-9 text-xl flex items-center justify-center bg-neutral-100 rounded-full transition-colors"
            >
              &times;
            </button>
            
            {!brochureDescargado ? (
              <>
                <div className="text-center mb-7">
                  <div className="w-12 h-1 bg-[#D1C292] mx-auto mb-5 rounded-full"></div>
                  <h3 className="text-2xl md:text-3xl font-semibold text-neutral-900 mb-2.5 tracking-tight" style={{ fontFamily: "'Outfit', sans-serif" }}>Descargar Brochure</h3>
                  <p className="text-sm md:text-[15px] text-neutral-600 font-normal leading-relaxed">Ingresa tus datos para habilitar la descarga inmediata del archivo PDF oficial del proyecto.</p>
                </div>

                <form onSubmit={procesarDescargaBrochure} className="space-y-4">
                  <div>
                    <input 
                      required 
                      type="text" 
                      placeholder="Nombres Completos" 
                      autoComplete="name"
                      value={formBrochure.nombres} 
                      onChange={e => setFormBrochure({...formBrochure, nombres: e.target.value.replace(/[0-9!@#\$%^&*()_+=\[\]{};':"\\|,.<>/?]/g, '')})} 
                      className="w-full bg-neutral-50 border border-neutral-300 rounded-xl p-4 text-base font-medium text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:border-[#D1C292] transition-colors" 
                    />
                  </div>
                  <div>
                    <input 
                      required 
                      type="tel" 
                      placeholder="WhatsApp (Solo números)" 
                      autoComplete="tel"
                      value={formBrochure.telefono} 
                      onChange={e => setFormBrochure({...formBrochure, telefono: e.target.value.replace(/\D/g, '').slice(0, 15)})} 
                      className="w-full bg-neutral-50 border border-neutral-300 rounded-xl p-4 text-base font-medium text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:border-[#D1C292] transition-colors" 
                    />
                  </div>
                  <div>
                    <input 
                      required 
                      type="email" 
                      placeholder="Correo Electrónico" 
                      autoComplete="email"
                      value={formBrochure.email} 
                      onChange={e => setFormBrochure({...formBrochure, email: e.target.value})} 
                      className="w-full bg-neutral-50 border border-neutral-300 rounded-xl p-4 text-base font-medium text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:border-[#D1C292] transition-colors" 
                    />
                  </div>
                  <div>
                    <select
                      required
                      value={formBrochure.ciudad}
                      onChange={e => setFormBrochure({...formBrochure, ciudad: e.target.value})}
                      className="w-full bg-neutral-50 border border-neutral-300 rounded-xl p-4 text-base font-medium text-neutral-700 focus:outline-none focus:border-[#D1C292] transition-colors cursor-pointer"
                    >
                      <option value="" disabled>Selecciona tu ciudad de residencia</option>
                      <option value="Manta">Manta</option>
                      <option value="Quito">Quito</option>
                      <option value="Guayaquil">Guayaquil</option>
                      <option value="Otra Ciudad (Ecuador)">Otra Ciudad (Ecuador)</option>
                      <option value="Exterior">En el Exterior</option>
                    </select>
                  </div>
                  
                  <button 
                    type="submit" 
                    disabled={cargando}
                    className="w-full bg-[#21242E] text-white py-4 rounded-xl text-xs md:text-sm font-semibold uppercase tracking-[0.16em] hover:bg-black transition-all mt-4 shadow-lg disabled:opacity-70 flex justify-center items-center"
                  >
                    {cargando ? 'Procesando...' : 'Descargar PDF'}
                  </button>
                </form>
              </>
            ) : (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl shadow-inner">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                </div>
                <h3 className="text-2xl md:text-3xl font-semibold text-neutral-900 mb-3 tracking-tight" style={{ fontFamily: "'Outfit', sans-serif" }}>¡Descarga en curso!</h3>
                <p className="text-base text-neutral-600 font-normal leading-relaxed mb-8">
                  El brochure de Arienzo se está abriendo en una nueva pestaña.
                </p>
                <button 
                  onClick={() => { setMostrarModalBrochure(false); setBrochureDescargado(false); }}
                  className="bg-neutral-900 text-white rounded-xl px-8 py-4 text-xs md:text-sm font-semibold uppercase tracking-widest hover:bg-neutral-800 transition-colors w-full"
                >
                  Cerrar
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL CALENDLY */}
      {mostrarModalCalendly && (
        <div className="fixed inset-0 bg-[#21242E]/95 z-[60] flex items-center justify-center p-2 md:p-6 backdrop-blur-md animate-in fade-in">
          <div className="bg-white w-full max-w-4xl h-[85vh] rounded-2xl relative shadow-2xl flex flex-col animate-in zoom-in-95 overflow-hidden">
            <div className="flex justify-between items-center p-4 md:p-5 border-b border-neutral-100 bg-white">
              <h3 className="text-xs md:text-sm font-semibold tracking-[0.18em] uppercase text-neutral-800">Agendar Asesoría Inmobiliaria</h3>
              <button 
                onClick={() => setMostrarModalCalendly(false)}
                className="w-9 h-9 text-xl flex items-center justify-center bg-neutral-100 text-neutral-600 hover:bg-neutral-200 rounded-full font-bold transition-colors"
              >
                &times;
              </button>
            </div>
            <div className="flex-1 w-full bg-[#F9F7F5]">
              <iframe 
                src="https://calendly.com/saul-intriago/asesoria-inmobiliaria" 
                className="w-full h-full border-none"
                title="Agendar Presentación"
              ></iframe>
            </div>
          </div>
        </div>
      )}

      {/* BOTÓN WHATSAPP FLOTANTE CON FOTO DE ASESORA (APARECE DESDE AMENIDADES) */}
      <a
        href={`https://wa.me/${WHATSAPP_ARIENZO}?text=${encodeURIComponent('Hola, estoy viendo la página de Arienzo Living y me gustaría conversar con un asesor.')}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEventRadar('CLIC_WHATSAPP_FLOTANTE', 'Hizo clic en WhatsApp flotante en la zona inferior')}
        aria-label="Escribir por WhatsApp"
        className={`fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 inline-flex items-center gap-3 bg-white/95 backdrop-blur-md hover:bg-white text-neutral-800 p-2 pr-5 rounded-full shadow-[0_14px_34px_rgba(33,36,46,0.24)] border border-[#D1C292]/70 transition-all duration-300 hover:scale-[1.03] active:scale-95 ${
          mostrarWhatsappInferior
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <div className="relative shrink-0">
          <div className="w-[54px] h-[54px] sm:w-[60px] sm:h-[60px] rounded-full overflow-hidden border-2 border-[#25D366] bg-[#964B36] shadow-sm">
            <img
              src={FOTO_ASESORA_WA}
              alt="Asesora Comercial Arienzo Living"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <span className="absolute bottom-0 right-0 w-4 h-4 bg-[#25D366] border-2 border-white rounded-full shadow-sm">
            <span className="absolute inset-0 rounded-full bg-[#25D366] animate-ping opacity-75"></span>
          </span>
        </div>

        <div className="flex flex-col items-start leading-tight">
          <span className="text-[10px] font-bold text-[#128C7E] uppercase tracking-[0.14em] mb-0.5 flex items-center gap-1.5">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#25D366]"></span>
            Asesora en línea
          </span>
          <span className="text-[13px] sm:text-sm font-bold text-[#21242E] tracking-tight flex items-center gap-1.5">
            ¿Desea cotizar?
            <svg className="w-4 h-4 text-[#25D366] shrink-0" fill="currentColor" viewBox="0 0 24 24">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
            </svg>
          </span>
        </div>
      </a>

      {/* FOOTER DETALLADO (SIN LOGO DE ARIENZO, REDES SOLO CON ÍCONOS Y CIERRE OSCURO SEPARADO POR FILO DORADO) */}
      <footer className="bg-[#21242E] text-neutral-200 border-t-2 border-[#D1C292]/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-14 md:py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10">
          
          {/* Columna 1: Solo "Un proyecto de KONKERI" */}
          <div className="flex flex-col items-center sm:items-start text-center sm:text-left gap-2">
            <span className="text-xs font-semibold tracking-[0.2em] text-[#F3E6BE] uppercase" style={{ fontFamily: "'Outfit', sans-serif" }}>
              Un proyecto de
            </span>
            <a
              href="https://konkeri.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-2xl font-semibold tracking-[0.16em] text-white hover:text-[#F3E6BE] transition-colors"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              KONKERI
            </a>
          </div>

          {/* Columna 2: Ubicación y Oficina */}
          <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
            <span className="text-xs font-semibold tracking-[0.22em] text-[#F3E6BE] uppercase mb-4" style={{ fontFamily: "'Outfit', sans-serif" }}>
              Ubicación
            </span>
            <div className="space-y-3.5 text-sm leading-relaxed">
              <div>
                <p className="font-semibold text-white">Proyecto · Barbasquillo, Manta</p>
                <p className="text-neutral-200">Ingreso a la urbanización Lomas de Barbasquillo, a una cuadra del nuevo Paseo Shopping Plaza Barbasquillo.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Oficina</p>
                <p className="text-neutral-200">Manta Business Center, Torre B, Oficina 801.</p>
              </div>
            </div>
          </div>

          {/* Columna 3: Contacto Directo */}
          <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
            <span className="text-xs font-semibold tracking-[0.22em] text-[#F3E6BE] uppercase mb-4" style={{ fontFamily: "'Outfit', sans-serif" }}>
              Contáctanos
            </span>
            <div className="space-y-3 text-sm">
              <a
                href={`https://wa.me/${WHATSAPP_ARIENZO}?text=${encodeURIComponent('Hola, deseo información sobre Arienzo Living en Barbasquillo, Manta.')}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEventRadar('CLIC_WHATSAPP_FOOTER', 'Hizo clic en WhatsApp desde el footer')}
                className="block font-semibold text-white hover:text-[#F3E6BE] transition-colors"
              >
                +593 95 952 0325
              </a>
              <button
                type="button"
                onClick={() => abrirModalVIP()}
                className="block text-neutral-200 hover:text-[#F3E6BE] transition-colors font-medium"
              >
                Solicitar información →
              </button>
            </div>
          </div>

          {/* Columna 4: Redes (Solo íconos: Instagram y Facebook) */}
          <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
            <span className="text-xs font-semibold tracking-[0.22em] text-[#F3E6BE] uppercase mb-4" style={{ fontFamily: "'Outfit', sans-serif" }}>
              Síguenos
            </span>
            <div className="flex items-center gap-3">
              <a
                href={INSTAGRAM_ARIENZO}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEventRadar('CLIC_INSTAGRAM', 'Hizo clic en Instagram desde el footer')}
                className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#F3E6BE]/55 bg-white/[0.05] text-[#F9F7F5] hover:bg-[#F3E6BE] hover:text-[#21242E] hover:border-[#F3E6BE] transition-all duration-300"
                aria-label="Instagram"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                </svg>
              </a>
              <a
                href={FACEBOOK_ARIENZO}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEventRadar('CLIC_FACEBOOK', 'Hizo clic en Facebook desde el footer')}
                className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#F3E6BE]/55 bg-white/[0.05] text-[#F9F7F5] hover:bg-[#F3E6BE] hover:text-[#21242E] hover:border-[#F3E6BE] transition-all duration-300"
                aria-label="Facebook"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M22.675 0h-21.35c-.732 0-1.325.593-1.325 1.325v21.351c0 .731.593 1.324 1.325 1.324h11.495v-9.294h-3.128v-3.622h3.128v-2.671c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12v9.293h6.116c.73 0 1.323-.593 1.323-1.325v-21.35c0-.732-.593-1.325-1.325-1.325z"/>
                </svg>
              </a>
            </div>
          </div>

        </div>

        <div className="bg-[#1B1E26] border-t border-[#D1C292]/45 text-[#E8D9AD] py-4 px-6 text-center text-xs md:text-sm font-medium tracking-wide">
          © {new Date().getFullYear()} Arienzo Living. Todos los derechos reservados.
        </div>
      </footer>

      <IntroArienzo />
      <PopupVallaQR />

    </div>
  );
}