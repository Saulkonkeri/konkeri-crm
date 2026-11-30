'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import Script from 'next/script';
import PopupVallaQR from './PopupVallaQR';

const WHATSAPP_ARIENZO = '593959520325';
const INSTAGRAM_ARIENZO = 'https://instagram.com/arienzoliving';

// Generador de UUID matemático (Para que no falle el radar)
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
  const [solicitudEnviada, setSolicitudEnviada] = useState(false);
  const [brochureDescargado, setBrochureDescargado] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const carruselRef = useRef<HTMLDivElement>(null);
  const [modeloActivo, setModeloActivo] = useState(modelosArienzo[0]);

  const [formData, setFormData] = useState({ nombres: '', telefono: '', email: '', ciudad: '', modeloCotizado: '' });
  const [formBrochure, setFormBrochure] = useState({ nombres: '', telefono: '', email: '', ciudad: '' });

  const imagenesGaleria = useMemo(() => [
    "https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-Exterior-Frontal.jpg",
    "https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-PISCINA-PARA-PAGINA.jpg",
    "https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-Interior-Departamento-1.jpg",
    "https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-living2.jpg",
    "https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-Exterior-Derecho-A4.jpg",
    "https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/Arienzo-Plaza-Comercial-1-1.jpg"
  ], []);

  const imagenesInfinitas = useMemo(() => {
    return Array(15).fill(imagenesGaleria).flat();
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

    // Scroll Tracking para Facebook Pixel
    const handleScrollNav = () => {
      setScrolled(window.scrollY > 50);
      
      const scrolledPercentage = (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100;
      if (scrolledPercentage >= 50 && !sessionStorage.getItem('scroll_50')) {
        if (typeof window !== 'undefined' && (window as any).fbq) (window as any).fbq('trackCustom', 'SCROLL_50');
        sessionStorage.setItem('scroll_50', 'true');
      }
      if (scrolledPercentage >= 90 && !sessionStorage.getItem('scroll_90')) {
        if (typeof window !== 'undefined' && (window as any).fbq) (window as any).fbq('trackCustom', 'SCROLL_90');
        sessionStorage.setItem('scroll_90', 'true');
      }
    };
    
    window.addEventListener('scroll', handleScrollNav);
    
    if (carruselRef.current) {
      setTimeout(() => {
        if (carruselRef.current && carruselRef.current.children.length > 5) {
          const itemCentral = carruselRef.current.children[5] as HTMLElement;
          const scrollPos = itemCentral.offsetLeft - (window.innerWidth / 2) + (itemCentral.clientWidth / 2);
          carruselRef.current.scrollTo({ left: scrollPos, behavior: 'instant' });
        }
      }, 200);
    }

    // Carga de imágenes pesadas retrasada
    const preloadImages = () => {
      const imagesToPreload = [...modelosArienzo.map(m => m.imagen)];
      imagesToPreload.forEach((src) => {
        const img = new window.Image();
        img.src = src;
      });
    };
    setTimeout(preloadImages, 3500);

    return () => window.removeEventListener('scroll', handleScrollNav);
  }, []);

  const trackEventRadar = async (accion: string, detalle: string) => {
    if (typeof window !== 'undefined' && (window as any).fbq) {
      (window as any).fbq('trackCustom', accion);
    }
    try {
      const emailConocido = localStorage.getItem('arienzo_lead_email') || formData.email || formBrochure.email;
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
    if(modeloOpcional) {
      setFormData({...formData, modeloCotizado: modeloOpcional});
      trackEventRadar('INICIO_COTIZACION', `Clic en cotizar modelo: ${modeloOpcional}`);
    } else {
      setFormData({...formData, modeloCotizado: ''});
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
    <div className="min-h-screen bg-[#F9F7F5] text-neutral-800 selection:bg-[#964B36] selection:text-white overflow-x-hidden" style={{ fontFamily: 'Montserrat, sans-serif' }}>
      
      {/* Script de Facebook Pixel nativo de Next.js */}
      <Script id="facebook-pixel" strategy="afterInteractive">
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
      <header className={`fixed top-0 w-full z-40 transition-all duration-500 ${scrolled ? 'bg-white/95 backdrop-blur-md shadow-sm py-5 md:py-6' : 'bg-transparent py-6 md:py-8'}`}>
        <div className="max-w-7xl mx-auto px-5 md:px-12 flex justify-between items-center">
          <img 
            src={scrolled ? "https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/arienzo-logo-terracota.svg" : "https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/arienzo-logo-blanco.svg"} 
            alt="Arienzo Logo"
            className="w-[135px] md:w-[185px] h-auto transition-all duration-500"
          />
          <button 
            onClick={() => abrirModalVIP()}
            className={`text-[9px] md:text-[10px] font-bold uppercase tracking-[0.2em] px-4 py-3 md:px-6 md:py-3.5 rounded-full transition-all duration-300 ${scrolled ? 'bg-[#964B36] text-white hover:bg-[#7d3e2c] shadow-md' : 'bg-white/20 backdrop-blur-md text-white border border-white/40 hover:bg-white hover:text-[#964B36]'}`}
          >
            Registrarse
          </button>
        </div>
      </header>

      {/* 1. HERO INMERSIVO */}
      <section className="relative h-[100vh] min-h-[650px] flex flex-col items-center justify-center">
        <img 
          src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-PISCINA-PARA-PAGINA.jpg" 
          alt="Arienzo Fachada"
          className="absolute inset-0 w-full h-full object-cover z-0"
          fetchPriority="high"
          loading="eager"
          decoding="sync"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/20 to-black/60 z-0"></div>

        <div className="relative z-10 text-center px-6 w-full max-w-4xl mx-auto pt-20">
          <div className="inline-block px-5 py-2.5 border border-[#D1C292]/60 backdrop-blur-md rounded-full mb-6 md:mb-8 shadow-[0_0_15px_rgba(209,194,146,0.2)] bg-black/10">
            <span className="text-[11px] md:text-[12px] font-bold tracking-[0.35em] text-[#D1C292] uppercase drop-shadow-md">
              Manta <span className="opacity-60 font-light mx-1">|</span> Barbasquillo
            </span>
          </div>
          
          <h1 className="text-[2.2rem] md:text-5xl lg:text-[4.5rem] font-medium text-white md:leading-[1.1] mb-6 tracking-[-0.02em] drop-shadow-lg max-w-3xl mx-auto">
            Todo empieza con <br />
            <span className="font-light italic text-[#F9F7F5]">una buena ubicación.</span>
          </h1>
          
          {/* TEXTOS SECUNDARIOS Y PRECIO ULTRA LIMPIO Y LEÍBLE */}
          <div className="mb-10 md:mb-12 flex flex-col items-center gap-3">
            <p className="text-base md:text-lg text-white/90 font-medium max-w-2xl mx-auto leading-relaxed drop-shadow-md">
              Colección exclusiva de solo <strong className="text-white font-bold">22 departamentos premium</strong> de 1, 2 y 3 dormitorios.
            </p>
            <p className="text-2xl md:text-3xl text-[#D1C292] font-bold tracking-wide drop-shadow-[0_0_15px_rgba(209,194,146,0.4)]">
              Desde $129.000
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 md:gap-4">
            <button 
              onClick={abrirCalendly}
              className="group w-full sm:w-auto bg-[#964B36] text-white px-6 py-3.5 md:px-8 md:py-4 rounded-full text-[10px] md:text-[11px] font-bold uppercase tracking-[0.15em] transition-all duration-300 shadow-[0_4px_20px_rgba(150,75,54,0.6)] hover:shadow-[0_8px_30px_rgba(150,75,54,0.8)] hover:-translate-y-1 flex items-center justify-center gap-2"
            >
              <svg className="w-3.5 h-3.5 opacity-90 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
              Agendar Presentación
            </button>
            <button 
              onClick={() => abrirModalVIP()}
              className="w-full sm:w-auto bg-black/30 backdrop-blur-md border border-white/50 text-white px-6 py-3.5 md:px-8 md:py-4 rounded-full text-[10px] md:text-[11px] font-bold uppercase tracking-[0.15em] hover:bg-white hover:text-[#964B36] transition-all duration-300 hover:-translate-y-1 shadow-[0_4px_20px_rgba(0,0,0,0.3)]"
            >
              Solicitar Precios
            </button>
          </div>
        </div>

        <div className="absolute bottom-6 right-6 md:bottom-10 md:right-10 z-20 flex flex-col items-end opacity-90 hover:opacity-100 transition-opacity">
          <span className="text-[6px] md:text-[8px] font-medium text-white/80 uppercase tracking-[0.3em] mb-1 drop-shadow-md">Diseño Arquitectónico</span>
          <div className="flex items-center gap-2">
            <div className="w-4 md:w-8 h-[1px] bg-[#D1C292] shadow-sm"></div>
            <span className="text-[9px] md:text-[11px] font-bold tracking-[0.2em] text-[#D1C292] uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">Diez + Muller</span>
          </div>
        </div>
      </section>

      {/* 2. UBICACIÓN */}
      <section className="py-20 md:py-32 px-6 bg-[#F9F7F5] relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:40px_40px]"></div>

        <div className="max-w-6xl mx-auto relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-16 items-center">
            
            {/* Textos de ubicación */}
            <div className="md:col-span-5 z-10 order-2 md:order-1">
              <div className="flex items-center gap-4 mb-6">
                <div className="h-[2px] w-8 bg-[#964B36]"></div>
                <span className="text-[13px] font-bold tracking-[0.25em] text-[#964B36] uppercase">Barbasquillo, Manta</span>
              </div>
              <h3 className="text-3xl md:text-4xl font-medium text-neutral-900 leading-tight mb-6 md:mb-8 tracking-tight">
                La mejor zona <br className="hidden md:block"/> de la ciudad.
              </h3>
              <p className="text-[15px] md:text-[17px] text-neutral-600 font-medium leading-relaxed mb-6">
                Vivir en Arienzo es disfrutar de una ubicación estratégica. A pasos de La Quadra y del nuevo Riocentro Plaza Barbasquillo, con acceso inmediato a hoteles, restaurantes y las principales vías de conexión.
              </p>
            </div>

            {/* Contenedor de la Imagen del Mapa */}
            <div className="md:col-span-7 relative order-1 md:order-2 flex justify-center md:justify-end">
              <div className="relative w-full max-w-[600px]">
                
                <div className="absolute -inset-4 bg-[#D1C292]/20 rounded-2xl transform translate-x-4 translate-y-4 hidden md:block z-0"></div>
                
                <div className="absolute -top-6 left-3 md:-top-7 md:left-5 z-20 bg-white/95 backdrop-blur-md px-5 py-3 md:px-6 md:py-3.5 rounded-2xl shadow-[0_15px_35px_rgba(0,0,0,0.12)] border border-[#D1C292]/50 flex items-center gap-3.5">
                  <div className="relative flex h-4 w-4 md:h-5 md:w-5 items-center justify-center shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#25D366] opacity-75 duration-1000"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 md:h-3.5 md:w-3.5 bg-[#25D366] border-2 border-white shadow-sm"></span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[9px] md:text-[10px] font-bold tracking-[0.25em] text-[#964B36] uppercase">Ubicación Privilegiada</span>
                    <span className="text-[12px] md:text-[13px] font-semibold text-neutral-900 tracking-tight">Alta Plusvalía Garantizada</span>
                  </div>
                </div>

                <div className="relative w-full aspect-[4/5] md:aspect-[3/4] rounded-xl overflow-hidden shadow-2xl group z-10 bg-[#EAE3DC]">
                  <img 
                    src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/ubicacion-arienzo3.jpg" 
                    alt="Ubicación Manta" 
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

      {/* LA FRANJA TERRACOTA */}
      <div className="relative h-[200px] md:h-[280px] flex justify-center items-center shadow-inner z-20 bg-[#964B36] overflow-hidden">
        <img 
          src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/familia-en-sala-banco-imagenes-ia.jpg" 
          alt="Familia en Arienzo" 
          className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-30"
          loading="lazy"
          decoding="async"
        />
        <div className="absolute inset-0 bg-[#964B36]/70"></div>
        <div className="relative z-10 w-[200px] md:w-[300px] h-[60px] md:h-[90px] hover:scale-105 transition-transform duration-700">
          <img 
            src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/logo%20arienzo%20living%20dorado_Mesa%20de%20trabajo%201.svg" 
            alt="Arienzo Living" 
            className="w-full h-full object-contain drop-shadow-2xl" 
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>

      {/* 3. AMENIDADES */}
      <section className="py-20 md:py-28 px-6 bg-white border-y border-[#EAE3DC] relative overflow-hidden">
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center mb-16 md:mb-20">
            <span className="text-[13px] font-bold tracking-[0.25em] text-[#964B36] uppercase mb-4 block">Amenidades Exclusivas</span>
            <h3 className="text-3xl md:text-4xl font-medium text-neutral-900 tracking-tight mb-6">
              Espacios pensados para vivir.
            </h3>
            <p className="max-w-2xl mx-auto text-[15px] md:text-[17px] text-neutral-500 font-medium leading-relaxed">
              El rooftop reúne las áreas comunes en un solo nivel, organizadas para una circulación fluida y funcionamiento eficiente, elevando tu experiencia diaria.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="group bg-white rounded-2xl overflow-hidden border border-[#EAE3DC] shadow-sm hover:shadow-xl transition-all duration-500 hover:-translate-y-2">
              <div className="aspect-[4/3] overflow-hidden relative">
                <img 
                  src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-PISCINA-PARA-PAGINA.jpg" 
                  alt="Piscina" 
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                  loading="lazy" 
                  decoding="async"
                />
              </div>
              <div className="p-8">
                <div className="w-8 h-[2px] bg-[#D1C292] mb-4 transition-all duration-300 group-hover:w-16"></div>
                <h4 className="text-xl font-medium text-neutral-900 mb-3">Piscina & Rooftop</h4>
                <p className="text-[14px] md:text-[15px] text-neutral-500 font-medium leading-relaxed">
                  Concebida desde la experiencia de uso. Un ambiente donde el bienestar, el diseño y la comodidad encuentran el equilibrio perfecto, incluyendo un área de BBQ.
                </p>
              </div>
            </div>

             <div className="group bg-white rounded-2xl overflow-hidden border border-[#EAE3DC] shadow-sm hover:shadow-xl transition-all duration-500 hover:-translate-y-2">
              <div className="aspect-[4/3] overflow-hidden relative">
                <img 
                  src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/render-living-arienzo.jpg" 
                  alt="Living" 
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                  loading="lazy" 
                  decoding="async"
                />
              </div>
              <div className="p-8">
                <div className="w-8 h-[2px] bg-[#D1C292] mb-4 transition-all duration-300 group-hover:w-16"></div>
                <h4 className="text-xl font-medium text-neutral-900 mb-3">Social Living & Gym</h4>
                <p className="text-[14px] md:text-[15px] text-neutral-500 font-medium leading-relaxed">
                  Un ambiente flexible que integra áreas de descanso, coworking y un gimnasio panorámico. Pensado para entrenar o trabajar de forma remota.
                </p>
              </div>
            </div>

             <div className="group bg-white rounded-2xl overflow-hidden border border-[#EAE3DC] shadow-sm hover:shadow-xl transition-all duration-500 hover:-translate-y-2">
              <div className="aspect-[4/3] overflow-hidden relative">
                <img 
                  src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/Arienzo-Plaza-Comercial-1-1.jpg" 
                  alt="Comercial" 
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                  loading="lazy" 
                  decoding="async"
                />
              </div>
              <div className="p-8">
                <div className="w-8 h-[2px] bg-[#D1C292] mb-4 transition-all duration-300 group-hover:w-16"></div>
                <h4 className="text-xl font-medium text-neutral-900 mb-3">Área Comercial</h4>
                <p className="text-[14px] md:text-[15px] text-neutral-500 font-medium leading-relaxed">
                  Un retail de planta baja curado para complementar tu experiencia. Marcas seleccionadas por su calidad, conveniencia y afinidad con el proyecto.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4.5. ESPACIOS DE AUTOR */}
      {/* ========================================================================= */}
      <section className="py-24 md:py-32 px-4 md:px-8 bg-[#FDFCFB] border-y border-[#EAE3DC] font-sans relative overflow-hidden">
        
        {/* Fondo Arquitectónico Premium */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-[size:48px_48px] z-0"></div>
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-3xl h-[1px] bg-gradient-to-r from-transparent via-[#D1C292]/50 to-transparent z-0"></div>
        
        <div className="absolute -left-20 top-20 w-[500px] h-[500px] bg-[#964B36]/5 rounded-full blur-[100px] pointer-events-none z-0"></div>
        <div className="absolute -right-20 bottom-10 w-[500px] h-[500px] bg-[#D1C292]/10 rounded-full blur-[100px] pointer-events-none z-0"></div>

        <div className="max-w-5xl mx-auto relative z-10">
          
          <div className="text-center mb-16 md:mb-20">
            <div className="flex items-center justify-center gap-4 mb-6">
              <div className="h-[1px] w-8 md:w-12 bg-[#964B36]/40"></div>
              <span className="text-[10px] md:text-[11px] font-bold tracking-[0.35em] text-[#964B36] uppercase">
                Colección de Planos
              </span>
              <div className="h-[1px] w-8 md:w-12 bg-[#964B36]/40"></div>
            </div>
            
            <h2 className="text-[#21242E] text-4xl md:text-5xl lg:text-6xl font-medium tracking-tight mb-6 leading-tight drop-shadow-sm">
              Tipologías <span className="font-light italic text-neutral-400">de Autor</span>
            </h2>
            
            <p className="max-w-2xl mx-auto text-[15px] md:text-lg text-neutral-500 font-medium leading-relaxed">
              Explore nuestra exclusiva colección de <strong className="text-neutral-800 font-bold">departamentos de 1, 2 y 3 dormitorios</strong>. Seleccione el modelo ideal para visualizar sus detalles y cotizar su inversión en tiempo real.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-5 max-w-4xl mx-auto">
            {modelosArienzo.map((mod) => (
              <button
                key={mod.id}
                onClick={() => abrirPlanoInteractivo(mod)}
                className="group relative flex flex-col items-center justify-center py-4 px-2 w-full h-20 md:h-24 rounded-2xl transition-all duration-500 border-[2px] border-dashed border-[#D1C292]/70 bg-white/90 backdrop-blur-sm shadow-[0_8px_20px_rgba(0,0,0,0.03)] hover:bg-white hover:border-solid hover:border-[#964B36]/70 hover:shadow-[0_20px_40px_rgba(150,75,54,0.15)] hover:-translate-y-2 overflow-hidden"
              >
                {/* Etiqueta de SOLD OUT si el modelo está agotado */}
                {mod.agotado && (
                  <div className="absolute top-2 -right-6 bg-red-800 text-white text-[8px] font-bold tracking-widest uppercase py-1 px-8 transform rotate-45 shadow-sm opacity-90 z-10">
                    Sold Out
                  </div>
                )}

                <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#D1C292] to-[#964B36] scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-500 ease-out"></div>
                
                <span className={`text-[#415364] group-hover:text-[#964B36] text-xl md:text-2xl font-bold tracking-tight transition-colors mb-1.5 ${mod.agotado ? 'opacity-60' : ''}`}>
                  {mod.area.replace('m²', '')}
                  <span className="text-xs font-normal text-neutral-400 ml-0.5 group-hover:text-[#964B36]/70">m²</span>
                </span>
                
                <div className={`flex items-center gap-1.5 ${mod.agotado ? 'opacity-60' : ''}`}>
                  <svg className="w-3.5 h-3.5 text-[#D1C292] group-hover:text-[#964B36] transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 12h18M3 16h18M5 12V8a2 2 0 012-2h10a2 2 0 012 2v4M7 16v2m10-2v2"></path>
                  </svg>
                  <span className="text-neutral-500 group-hover:text-[#964B36] text-[10px] font-bold uppercase tracking-[0.2em] transition-colors">{mod.dorms} Dorm.</span>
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
              className="absolute top-4 right-4 md:top-5 md:right-5 w-8 h-8 md:w-10 md:h-10 bg-neutral-100 hover:bg-[#964B36] text-neutral-500 hover:text-white rounded-full flex items-center justify-center transition-colors z-20 shadow-sm"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>

            <div className="flex flex-col w-full">
              
              <div className="px-6 pt-8 pb-4 md:px-10 md:pt-10 text-center border-b border-[#EAE3DC] bg-white relative overflow-hidden">
                {modeloActivo.agotado && (
                   <span className="inline-block bg-red-100 text-red-800 text-[9px] font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-3">
                     Unidades Agotadas
                   </span>
                )}
                <h3 className="text-[10px] md:text-xs font-bold tracking-[0.3em] text-[#964B36] uppercase mb-1.5 md:mb-2">Distribución Espacial</h3>
                <div className="text-2xl md:text-4xl font-medium text-neutral-900 tracking-tight">{modeloActivo.area}</div>
              </div>

              <div className="w-full h-[280px] sm:h-[350px] md:h-[420px] bg-[#FDFCFB] flex items-center justify-center p-4 md:p-8 relative group cursor-zoom-in" onClick={(e) => { e.stopPropagation(); setPlanoZoom(modeloActivo.imagen); }}>
                <img 
                  src={modeloActivo.imagen} 
                  alt={`Plano Arienzo ${modeloActivo.area}`}
                  className="max-w-full max-h-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-[1.02]"
                />
                <div className="absolute bottom-3 right-3 sm:bottom-5 sm:right-5 bg-white/90 backdrop-blur-md rounded-full p-2.5 sm:p-3 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shadow-md text-[#964B36] animate-pulse md:animate-none">
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"></path></svg>
                </div>
              </div>

              <div className="bg-white px-4 py-5 md:px-10 md:py-6 border-t border-[#EAE3DC] flex flex-col gap-6">
                
                <div className="flex flex-row items-center justify-between sm:justify-center w-full gap-2 sm:gap-10 text-[#415364]">
                  
                  <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 text-center">
                    <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-8 md:h-8 stroke-current text-[#964B36]" fill="none" viewBox="0 0 24 24" strokeWidth="1.2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 12h18M3 16h18M5 12V8a2 2 0 012-2h10a2 2 0 012 2v4M7 16v2m10-2v2"></path>
                    </svg>
                    <span className="text-[10px] sm:text-[13px] md:text-[15px] font-medium leading-tight">{modeloActivo.dorms} Dorm.</span>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 text-center">
                    <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-8 md:h-8 stroke-current text-[#964B36]" fill="none" viewBox="0 0 24 24" strokeWidth="1.2">
                       <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v6m-4 0h8m-6 4v1m4-1v1m-2 2v1"></path>
                       <path strokeLinecap="round" strokeLinejoin="round" d="M12 2a4 4 0 00-4 4"></path>
                    </svg>
                    <span className="text-[10px] sm:text-[13px] md:text-[15px] font-medium leading-tight">{modeloActivo.banos}</span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 text-center">
                    <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-8 md:h-8 stroke-current text-[#964B36]" fill="none" viewBox="0 0 24 24" strokeWidth="1.2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 21v-4a2 2 0 012-2h12a2 2 0 012 2v4M4 15V8a2 2 0 012-2h12a2 2 0 012 2v7M8 15v6M16 15v6"></path>
                    </svg>
                    <span className="text-[10px] sm:text-[13px] md:text-[15px] font-medium leading-tight">{modeloActivo.extras}</span>
                  </div>
                  
                  {modeloActivo.lavanderia && (
                    <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 text-center">
                      <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-8 md:h-8 stroke-current text-[#964B36]" fill="none" viewBox="0 0 24 24" strokeWidth="1.2">
                        <rect x="5" y="3" width="14" height="18" rx="2" strokeLinecap="round" strokeLinejoin="round"></rect>
                        <circle cx="12" cy="13" r="4" strokeLinecap="round" strokeLinejoin="round"></circle>
                        <path d="M8 7h3" strokeLinecap="round" strokeLinejoin="round"></path>
                      </svg>
                      <span className="text-[10px] sm:text-[13px] md:text-[15px] font-medium leading-tight">Lavandería</span>
                    </div>
                  )}

                </div>

                <div className="flex flex-col sm:flex-row justify-center items-center gap-3 md:gap-4 mt-1">
                  <button 
                    onClick={() => { setMostrarModalPlano(false); abrirModalVIP(`Distribución de ${modeloActivo.area}`); }}
                    disabled={modeloActivo.agotado}
                    className={`w-full sm:w-auto px-8 py-3.5 md:px-10 md:py-4 rounded-full text-[10px] md:text-xs font-bold uppercase tracking-[0.15em] transition-all duration-300 flex items-center justify-center shadow-xl ${modeloActivo.agotado ? 'bg-neutral-300 text-neutral-500 cursor-not-allowed shadow-none' : 'bg-[#21242E] text-white hover:bg-black hover:-translate-y-0.5'}`}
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
                    className={`w-full sm:w-auto px-8 py-3.5 md:px-10 md:py-4 rounded-full text-[10px] md:text-xs font-bold uppercase tracking-[0.15em] transition-all duration-300 flex items-center justify-center gap-2 ${modeloActivo.agotado ? 'border border-neutral-300 text-neutral-400 cursor-not-allowed bg-transparent' : 'bg-transparent border border-[#25D366] text-[#25D366] hover:bg-[#25D366] hover:text-white hover:-translate-y-0.5'}`}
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

      {/* 5. GALERÍA DEL PROYECTO */}
      <section className="py-12 md:py-16 bg-[#21242E] relative overflow-hidden text-center">
        <div className="max-w-6xl mx-auto relative z-10 px-6 mb-6">
          <span className="text-[11px] font-bold tracking-[0.25em] text-[#D1C292] uppercase mb-3 block">Galería del Proyecto</span>
          <h3 className="text-2xl md:text-3xl font-medium text-white tracking-tight">Imágenes que hablan por sí solas.</h3>
        </div>

        <div className="relative w-full z-20 mb-8">
          <div 
            ref={carruselRef}
            className="flex overflow-x-auto snap-x snap-mandatory gap-4 md:gap-8 px-[50vw] py-8 items-center scroll-smooth [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
          >
            {imagenesInfinitas.map((img, index) => (
              <div 
                key={index} 
                onClick={() => clickImagen(index)} 
                className="relative shrink-0 snap-center w-[75vw] md:w-[40vw] max-w-[600px] aspect-[4/3] md:aspect-[16/9] rounded-2xl overflow-hidden cursor-pointer shadow-[0_15px_35px_rgba(0,0,0,0.3)] transition-all duration-500 hover:scale-[1.02] bg-[#1a1d24] group"
              >
                <img 
                  src={img} 
                  alt={`Render ${(index % imagenesGaleria.length) + 1}`} 
                  className="absolute inset-0 w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity duration-500" 
                  loading="lazy"
                  decoding="async"
                />
                <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors duration-300"></div>
                
                <div className="absolute top-3 right-3 bg-black/50 backdrop-blur-md rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"></path></svg>
                </div>
              </div>
            ))}
          </div>
          
          <div className="max-w-6xl mx-auto px-6 mt-2 relative z-10 flex justify-center">
            <span className="flex items-center justify-center gap-2 text-[9px] font-bold tracking-[0.2em] text-white/40 uppercase">
              Desliza para explorar
            </span>
          </div>
        </div>

        <div className="pt-4 max-w-lg mx-auto flex flex-col items-center relative z-10 px-6">
          <button 
            onClick={abrirModalBrochureTracking}
            className="bg-transparent border border-[#D1C292] text-[#D1C292] px-8 py-3 rounded-full text-[10px] md:text-[11px] font-bold uppercase tracking-[0.15em] hover:bg-[#D1C292] hover:text-[#21242E] transition-all duration-300 w-full sm:w-auto"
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
          <button className="absolute top-6 right-6 text-white/50 hover:text-white text-4xl font-light transition-colors z-50 cursor-pointer" onClick={(e) => { e.stopPropagation(); setImagenIndex(null); }}>&times;</button>
          <button onClick={(e) => { e.stopPropagation(); prevImagen(e); }} className="absolute left-2 md:left-10 text-white/40 hover:text-white text-4xl md:text-7xl p-2 md:p-4 z-50 transition-all hover:scale-110 cursor-pointer">&#8249;</button>
          
          <div className="relative w-full max-w-5xl h-[80vh] flex items-center justify-center">
            <img 
              src={imagenesGaleria[imagenIndex]} 
              alt="Vista Ampliada" 
              className="max-w-full max-h-[80vh] object-contain rounded-md shadow-2xl pointer-events-none" 
            />
          </div>
          
          <button onClick={(e) => { e.stopPropagation(); nextImagen(e); }} className="absolute right-2 md:right-10 text-white/40 hover:text-white text-4xl md:text-7xl p-2 md:p-4 z-50 transition-all hover:scale-110 cursor-pointer">&#8250;</button>
        </div>
      )}

      {/* LIGHTBOX ZOOM PLANOS */}
      {planoZoom && (
        <div 
          className="fixed inset-0 bg-white/95 z-[80] flex items-center justify-center p-8 md:p-24 backdrop-blur-md animate-in fade-in cursor-zoom-out" 
          onClick={() => setPlanoZoom(null)}
        >
          <button className="absolute top-6 right-6 text-neutral-400 hover:text-neutral-900 text-4xl font-light transition-colors z-50 cursor-pointer" onClick={(e) => { e.stopPropagation(); setPlanoZoom(null); }}>&times;</button>
          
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
      <section className="py-16 md:py-24 px-6 bg-[#FDFCFB] relative border-t border-[#EAE3DC] overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:40px_40px]"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#D1C292]/10 rounded-full blur-[120px] pointer-events-none z-0"></div>
        
        <div className="max-w-3xl mx-auto text-center relative z-10">
          <div className="w-[1px] h-12 bg-gradient-to-b from-transparent to-[#964B36] mx-auto mb-6"></div>
          
          <span className="text-[11px] font-bold tracking-[0.25em] text-[#964B36] uppercase mb-4 block">Inversión Temprana</span>
          <h3 className="text-3xl md:text-4xl font-medium text-neutral-900 mb-6 tracking-tight">Visión de Inversión</h3>
          
          <p className="text-[15px] md:text-[17px] text-neutral-600 font-medium leading-relaxed mb-8">
            Arienzo representa una entrada estratégica en un sector premium consolidado. Ingresar en la etapa de <strong className="font-bold text-[#964B36]">lanzamiento en planos</strong> permite capturar la mayor plusvalía del proyecto. Un formato íntimo que ofrece exclusividad y flexibilidad, ideal tanto para residencia principal como para modelo de renta.
          </p>

          <button 
            onClick={() => abrirModalVIP()}
            className="inline-flex items-center justify-center gap-3 text-[11px] font-bold tracking-[0.15em] bg-[#21242E] text-white px-8 py-3.5 rounded-full hover:bg-[#964B36] hover:-translate-y-1 transition-all duration-300 shadow-xl"
          >
            CONSULTAR PRECIOS EN PLANOS <span className="text-base">→</span>
          </button>
        </div>
      </section>

      {/* 7. RESPALDO INSTITUCIONAL */}
      <section className="py-20 md:py-28 px-6 bg-[#21242E] text-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 md:mb-20">
            <span className="text-[13px] font-bold tracking-[0.3em] text-[#D1C292] uppercase mb-4 block">Confianza y Experiencia</span>
            <h3 className="text-3xl md:text-4xl font-medium text-white tracking-tight">Respaldo Institucional</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8 md:divide-x divide-white/10 max-w-7xl mx-auto">
            <div className="md:px-8 text-center group">
              <span className="text-xs font-bold tracking-[0.2em] uppercase text-[#D1C292] block mb-3">Diseño Arquitectónico</span>
              <h4 className="text-xl md:text-2xl font-medium text-white mb-5">DIEZ + MULLER</h4>
              <p className="text-[14px] md:text-[15px] text-neutral-400 font-medium leading-relaxed">
                Estudio quiteño reconocido, considerado entre los más destacados del Ecuador por su trayectoria y la calidad de sus proyectos. Con una amplia experiencia en proyectos residenciales y corporativos, son los autores de Serene en Marina Blue, un proyecto que refleja su arquitectura contemporánea y atención al detalle.
              </p>
            </div>
            <div className="md:px-8 text-center group border-t border-white/10 md:border-t-0 pt-8 md:pt-0">
              <span className="text-xs font-bold tracking-[0.2em] uppercase text-[#D1C292] block mb-3">Construcción</span>
              <h4 className="text-xl md:text-2xl font-medium text-white mb-5">CARRASCO SUAREZ</h4>
              <p className="text-[14px] md:text-[15px] text-neutral-400 font-medium leading-relaxed">
                Constructora con sólida trayectoria desde 1992. Amplia experiencia ejecutando obras residenciales premium en la costa ecuatoriana, garantizando altos estándares de calidad, seguridad y cumplimiento en cada proyecto asignado.
              </p>
            </div>
            <div className="md:px-8 text-center group border-t border-white/10 md:border-t-0 pt-8 md:pt-0">
              <span className="text-xs font-bold tracking-[0.2em] uppercase text-[#D1C292] block mb-3">Desarrollo y Ventas</span>
              <h4 className="text-xl md:text-2xl font-medium text-white mb-5">KONKERI</h4>
              <p className="text-[14px] md:text-[15px] text-neutral-400 font-medium leading-relaxed">
                Promotora inmobiliaria con base en Manta que concibe, estructura y desarrolla proyectos bajo una visión integral. Nuestra experiencia en el sector y enfoque en innovación tecnológica nos permite entregar desarrollos sólidos, bien planificados y alineados con las verdaderas necesidades del mercado.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 8. CERRADA FINAL */}
      <section className="py-20 md:py-28 bg-[#F9F7F5] text-center px-6 relative border-b-[2px] border-[#D1C292] overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] md:w-[600px] h-[300px] md:h-[600px] bg-[#D1C292]/20 rounded-full blur-[80px] pointer-events-none select-none z-0"></div>
        
        <div className="max-w-2xl mx-auto flex flex-col items-center relative z-10">
          <h2 className="text-[11px] font-bold tracking-[0.3em] text-[#964B36] uppercase mb-4">Colección Limitada</h2>
          <h3 className="text-3xl md:text-4xl font-medium tracking-tight text-neutral-900 mb-4">Sé uno de los pocos privilegiados.</h3>
          
          <div className="text-[15px] md:text-[17px] text-neutral-500 font-medium mb-10 leading-relaxed max-w-2xl">
            <p className="mb-2">El privilegio de pertenecer está limitado a <strong className="font-bold text-neutral-800">solo 22 departamentos</strong>.</p>
            <p>Oportunidades en etapa de pre-lanzamiento. Solicita tu registro para descubrir tipologías y disponibilidad en tiempo real.</p>
          </div>
          
          <div className="flex flex-col sm:flex-row justify-center gap-4 w-full sm:w-auto">
            <button 
              onClick={abrirCalendly}
              className="group w-full sm:w-auto bg-[#964B36] text-white px-6 py-3.5 md:px-8 md:py-4 rounded-full text-[10px] md:text-[11px] font-bold uppercase tracking-[0.15em] transition-all duration-300 shadow-[0_4px_20px_rgba(150,75,54,0.4)] hover:shadow-[0_8px_30px_rgba(150,75,54,0.6)] hover:-translate-y-1 flex items-center justify-center gap-2"
            >
              <svg className="w-3.5 h-3.5 opacity-90 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
              Agendar Presentación
            </button>
            <button 
              onClick={() => abrirModalVIP()}
              className="w-full sm:w-auto bg-[#21242E] text-white px-6 py-3.5 md:px-8 md:py-4 rounded-full text-[10px] md:text-[11px] font-bold uppercase tracking-[0.15em] hover:bg-black transition-all duration-300 hover:-translate-y-1 shadow-xl flex items-center justify-center"
            >
              Registrarse
            </button>
          </div>

          {/* INDICADOR DISCRETO DE ASESOR ACTIVO EN WHATSAPP */}
          <a
            href={`https://wa.me/${WHATSAPP_ARIENZO}?text=${encodeURIComponent('Hola, estoy viendo la página de Arienzo Living y me gustaría conversar con un asesor.')}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEventRadar('CLIC_WHATSAPP', 'Hizo clic en Asesor Activo (WhatsApp) al final de la landing')}
            className="mt-8 inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-white/90 backdrop-blur-sm border border-[#EAE3DC] hover:border-[#25D366]/60 shadow-sm hover:shadow-md transition-all duration-300 group"
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#25D366] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#25D366]"></span>
            </span>
            <span className="text-[10px] md:text-[11px] font-bold uppercase tracking-[0.15em] text-neutral-700 group-hover:text-[#128C7E] transition-colors">
              Asesor activo ahora · Escribir por WhatsApp
            </span>
            <span className="text-neutral-400 group-hover:text-[#128C7E] group-hover:translate-x-0.5 transition-all text-xs">→</span>
          </a>
        </div>
      </section>

      {/* MODAL REGISTRO VIP/COTIZADOR */}
      {mostrarModalVip && (
        <div className="fixed inset-0 bg-[#21242E]/95 z-[60] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white w-full max-w-md p-10 rounded-2xl relative shadow-2xl animate-in zoom-in-95">
            <button 
              onClick={() => { setMostrarModalVip(false); setSolicitudEnviada(false); setFormData({...formData, modeloCotizado: ''}); }}
              className="absolute top-4 right-4 text-neutral-400 hover:text-[#964B36] font-bold w-8 h-8 flex items-center justify-center bg-neutral-100 rounded-full transition-colors"
            >
              &times;
            </button>
            
            {!solicitudEnviada ? (
              <>
                <div className="text-center mb-8">
                  <div className="w-12 h-1 bg-[#964B36] mx-auto mb-6 rounded-full"></div>
                  <h3 className="text-2xl font-medium text-neutral-900 mb-2 tracking-tight">
                    {formData.modeloCotizado ? 'Solicitar Cotización' : 'Registro Arienzo'}
                  </h3>
                  <p className="text-xs text-neutral-500 font-medium">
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
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-xl p-4 text-[14px] font-medium focus:outline-none focus:border-[#964B36] transition-colors" 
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
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-xl p-4 text-[14px] font-medium focus:outline-none focus:border-[#964B36] transition-colors" 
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
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-xl p-4 text-[14px] font-medium focus:outline-none focus:border-[#964B36] transition-colors" 
                    />
                  </div>
                  <div>
                    <select
                      required
                      value={formData.ciudad}
                      onChange={e => setFormData({...formData, ciudad: e.target.value})}
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-xl p-4 text-[14px] font-medium text-neutral-600 focus:outline-none focus:border-[#964B36] transition-colors cursor-pointer"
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
                    className="w-full bg-[#964B36] text-white py-4 rounded-xl text-[11px] font-bold uppercase tracking-[0.2em] hover:bg-[#7d3e2c] transition-all mt-4 shadow-lg disabled:opacity-70 flex justify-center items-center"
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
                <h3 className="text-2xl font-medium text-neutral-900 mb-3 tracking-tight">Solicitud Recibida</h3>
                <p className="text-sm text-neutral-500 font-medium leading-relaxed mb-8">
                  Nuestro equipo comercial validará tu información y se comunicará brevemente a tu WhatsApp.
                </p>
                <button 
                  onClick={() => { setMostrarModalVip(false); setSolicitudEnviada(false); setFormData({...formData, modeloCotizado: ''}); }}
                  className="bg-neutral-900 text-white rounded-xl px-8 py-4 text-[11px] font-bold uppercase tracking-widest hover:bg-neutral-800 transition-colors w-full"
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
          <div className="bg-white w-full max-w-md p-10 rounded-2xl relative shadow-2xl animate-in zoom-in-95">
            <button 
              onClick={() => { setMostrarModalBrochure(false); setBrochureDescargado(false); }}
              className="absolute top-4 right-4 text-neutral-400 hover:text-[#964B36] font-bold w-8 h-8 flex items-center justify-center bg-neutral-100 rounded-full transition-colors"
            >
              &times;
            </button>
            
            {!brochureDescargado ? (
              <>
                <div className="text-center mb-8">
                  <div className="w-12 h-1 bg-[#D1C292] mx-auto mb-6 rounded-full"></div>
                  <h3 className="text-2xl font-medium text-neutral-900 mb-2 tracking-tight">Descargar Brochure</h3>
                  <p className="text-xs text-neutral-500 font-medium">Ingresa tus datos para habilitar la descarga inmediata del archivo PDF oficial del proyecto.</p>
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
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-xl p-4 text-[14px] font-medium focus:outline-none focus:border-[#D1C292] transition-colors" 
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
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-xl p-4 text-[14px] font-medium focus:outline-none focus:border-[#D1C292] transition-colors" 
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
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-xl p-4 text-[14px] font-medium focus:outline-none focus:border-[#D1C292] transition-colors" 
                    />
                  </div>
                  <div>
                    <select
                      required
                      value={formBrochure.ciudad}
                      onChange={e => setFormBrochure({...formBrochure, ciudad: e.target.value})}
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-xl p-4 text-[14px] font-medium text-neutral-600 focus:outline-none focus:border-[#D1C292] transition-colors cursor-pointer"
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
                    className="w-full bg-[#21242E] text-white py-4 rounded-xl text-[11px] font-bold uppercase tracking-[0.2em] hover:bg-black transition-all mt-4 shadow-lg disabled:opacity-70 flex justify-center items-center"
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
                <h3 className="text-2xl font-medium text-neutral-900 mb-3 tracking-tight">¡Descarga en curso!</h3>
                <p className="text-sm text-neutral-500 font-medium leading-relaxed mb-8">
                  El brochure de Arienzo se está abriendo en una nueva pestaña.
                </p>
                <button 
                  onClick={() => { setMostrarModalBrochure(false); setBrochureDescargado(false); }}
                  className="bg-neutral-900 text-white rounded-xl px-8 py-4 text-[11px] font-bold uppercase tracking-widest hover:bg-neutral-800 transition-colors w-full"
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
            <div className="flex justify-between items-center p-4 border-b border-neutral-100 bg-white">
              <h3 className="text-[11px] font-bold tracking-[0.2em] uppercase text-neutral-800">Agendar Asesoría Inmobiliaria</h3>
              <button 
                onClick={() => setMostrarModalCalendly(false)}
                className="w-8 h-8 flex items-center justify-center bg-neutral-100 text-neutral-500 hover:bg-neutral-200 rounded-full font-bold transition-colors"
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

      {/* FOOTER */}
      <footer className="bg-[#21242E] text-neutral-400 py-8 border-t border-[#D1C292]/30">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="text-xs font-medium tracking-wide text-center md:text-left order-1 md:order-1">
            Un proyecto de <a href="https://konkeri.com" target="_blank" rel="noopener noreferrer" className="text-[#D1C292] hover:text-white transition-colors font-bold tracking-widest ml-1">KONKERI</a>
          </div>
          <div className="flex justify-center order-2 md:order-2">
            <img 
              src="https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/logo%20arienzo%20living%20dorado_Mesa%20de%20trabajo%201.svg" 
              alt="Arienzo Living" 
              className="w-[140px] md:w-[170px] h-auto opacity-90" 
            />
          </div>
          <div className="flex flex-col items-center md:items-end gap-2 order-3 md:order-3">
            <a
              href={INSTAGRAM_ARIENZO}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEventRadar('CLIC_INSTAGRAM', 'Hizo clic en Instagram desde el footer')}
              className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-[#D1C292] transition-colors text-[11px] font-medium tracking-wider"
              aria-label="Instagram Arienzo Living"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
              </svg>
              <span>@arienzoliving</span>
            </a>
            <div className="text-[10px] md:text-[11px] font-medium opacity-60 text-center md:text-right">
              © {new Date().getFullYear()} Todos los derechos reservados.
            </div>
          </div>
        </div>
      </footer>

      <PopupVallaQR />

    </div>
  );
}