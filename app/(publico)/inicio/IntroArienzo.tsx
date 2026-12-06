'use client';

import { useEffect, useState } from 'react';

const LOGO_ARIENZO_DORADO =
  'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/logo%20arienzo%20living%20dorado_Mesa%20de%20trabajo%201.svg';

export default function IntroArienzo() {
  const [visible, setVisible] = useState(true);
  const [subiendo, setSubiendo] = useState(false);

  useEffect(() => {
    // Se muestra una sola vez por visita para no repetirse al recargar
    if (sessionStorage.getItem('arienzo_intro_visto')) {
      setVisible(false);
      return;
    }

    sessionStorage.setItem('arienzo_intro_visto', '1');
    document.body.style.overflow = 'hidden';

    // Sube la cortina apenas termina el barrido del logo
    const tSubir = setTimeout(() => {
      setSubiendo(true);
      document.body.style.overflow = '';
    }, 1500);

    // Retira el componente cuando la cortina sale de pantalla
    const tCerrar = setTimeout(() => {
      setVisible(false);
    }, 2400);

    return () => {
      clearTimeout(tSubir);
      clearTimeout(tCerrar);
      document.body.style.overflow = '';
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#964B36] transition-transform duration-[850ms] ease-[cubic-bezier(0.76,0,0.24,1)] ${
        subiendo ? '-translate-y-full pointer-events-none' : 'translate-y-0'
      }`}
    >
      <style>{`
        @keyframes arienzoLogoBase {
          0% { opacity: 0; transform: scale(0.98); }
          100% { opacity: 0.24; transform: scale(1); }
        }
        @keyframes arienzoLogoBarrido {
          0% { clip-path: inset(0 100% 0 0); opacity: 0.85; }
          100% { clip-path: inset(0 0% 0 0); opacity: 1; }
        }
        .arienzo-intro-base {
          animation: arienzoLogoBase 0.4s ease-out forwards;
        }
        .arienzo-intro-fill {
          clip-path: inset(0 100% 0 0);
          animation: arienzoLogoBarrido 1.15s cubic-bezier(0.65, 0, 0.35, 1) 0.2s forwards;
        }
      `}</style>

      {/* Fondo terracota de Arienzo */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#87412e] via-[#964B36] to-[#a3533d]" />
      <div
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at center, rgba(243,230,190,0.22) 0%, rgba(150,75,54,0) 65%)',
        }}
      />

      {/* Logo dorado arena con barrido luminoso de izquierda a derecha */}
      <div
        className={`relative z-10 w-[230px] sm:w-[290px] md:w-[350px] px-4 transition-all duration-700 ease-out ${
          subiendo ? 'opacity-0 -translate-y-4 scale-[0.98]' : 'opacity-100 translate-y-0 scale-100'
        }`}
      >
        <div className="relative w-full">
          {/* Capa 1: silueta sutil */}
          <img
            src={LOGO_ARIENZO_DORADO}
            alt="Arienzo Living"
            className="arienzo-intro-base w-full h-auto object-contain select-none"
            loading="eager"
            decoding="sync"
          />

          {/* Capa 2: relleno dorado arena barriendo de izquierda a derecha */}
          <img
            src={LOGO_ARIENZO_DORADO}
            alt=""
            className="arienzo-intro-fill absolute inset-0 w-full h-full object-contain select-none drop-shadow-[0_4px_24px_rgba(243,230,190,0.35)]"
            loading="eager"
            decoding="sync"
          />
        </div>
      </div>
    </div>
  );
}