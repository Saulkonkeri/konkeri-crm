'use client';

import { useEffect, useState } from 'react';

const LOGO_ARIENZO_DORADO =
  'https://ijzqqbybubruthargcnq.supabase.co/storage/v1/object/public/imagenes%20para%20web%20arienzo/logo%20arienzo%20living%20dorado_Mesa%20de%20trabajo%201.svg';

export default function IntroArienzo() {
  const [visible, setVisible] = useState(true);
  const [subiendo, setSubiendo] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem('arienzo_intro_visto')) {
      setVisible(false);
      return;
    }

    sessionStorage.setItem('arienzo_intro_visto', '1');
    document.body.style.overflow = 'hidden';

    // El barrido de las letras corre un poco más lento y luego sube el telón al mismo ritmo
    const tSubir = setTimeout(() => {
      setSubiendo(true);
      document.body.style.overflow = '';
    }, 1850);

    const tCerrar = setTimeout(() => {
      setVisible(false);
    }, 2750);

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
        @keyframes arienzoSweepSuave {
          0% {
            -webkit-mask-position: 100% 0%;
            mask-position: 100% 0%;
          }
          100% {
            -webkit-mask-position: 0% 0%;
            mask-position: 0% 0%;
          }
        }

        @keyframes arienzoLuzInterna {
          0% {
            -webkit-mask-position: 100% 0%;
            mask-position: 100% 0%;
            opacity: 0;
          }
          25% {
            opacity: 0.45;
          }
          100% {
            -webkit-mask-position: 28% 0%;
            mask-position: 28% 0%;
            opacity: 0.4;
          }
        }

        /* Máscara ancha y difuminada para que las letras se revelen con degradado suave */
        .arienzo-mask-suave {
          -webkit-mask-image: linear-gradient(
            102deg,
            rgba(0, 0, 0, 1) 0%,
            rgba(0, 0, 0, 1) 33%,
            rgba(0, 0, 0, 0) 67%,
            rgba(0, 0, 0, 0) 100%
          );
          mask-image: linear-gradient(
            102deg,
            rgba(0, 0, 0, 1) 0%,
            rgba(0, 0, 0, 1) 33%,
            rgba(0, 0, 0, 0) 67%,
            rgba(0, 0, 0, 0) 100%
          );
          -webkit-mask-size: 340% 100%;
          mask-size: 340% 100%;
          -webkit-mask-repeat: no-repeat;
          mask-repeat: no-repeat;
          -webkit-mask-position: 100% 0%;
          mask-position: 100% 0%;
        }

        .arienzo-capa-sutil {
          opacity: 0.36;
          animation: arienzoSweepSuave 1.35s cubic-bezier(0.32, 0, 0.2, 1) 0.05s forwards;
        }

        .arienzo-capa-dorado {
          animation: arienzoSweepSuave 1.55s cubic-bezier(0.32, 0, 0.2, 1) 0.22s forwards;
        }

        /* Degradado interno súper ligero dentro de las letras (nunca blanco, siempre en gama dorado arena) */
        .arienzo-capa-degradado-interno {
          filter: brightness(1.14) saturate(0.85);
          -webkit-mask-image: linear-gradient(
            105deg,
            rgba(0, 0, 0, 0) 0%,
            rgba(0, 0, 0, 0.9) 24%,
            rgba(0, 0, 0, 0.35) 48%,
            rgba(0, 0, 0, 0) 68%,
            rgba(0, 0, 0, 0) 100%
          );
          mask-image: linear-gradient(
            105deg,
            rgba(0, 0, 0, 0) 0%,
            rgba(0, 0, 0, 0.9) 24%,
            rgba(0, 0, 0, 0.35) 48%,
            rgba(0, 0, 0, 0) 68%,
            rgba(0, 0, 0, 0) 100%
          );
          -webkit-mask-size: 340% 100%;
          mask-size: 340% 100%;
          -webkit-mask-repeat: no-repeat;
          mask-repeat: no-repeat;
          -webkit-mask-position: 100% 0%;
          mask-position: 100% 0%;
          opacity: 0;
          animation: arienzoLuzInterna 1.6s cubic-bezier(0.32, 0, 0.2, 1) 0.22s forwards;
        }
      `}</style>

      {/* Logo dorado arena sobre terracota sólido */}
      <div className="relative z-10 w-[280px] sm:w-[380px] md:w-[460px] lg:w-[500px] px-4">
        <div className="relative w-full">
          {/* Capa 1: primer velo suave del logo */}
          <img
            src={LOGO_ARIENZO_DORADO}
            alt="Arienzo Living"
            className="arienzo-mask-suave arienzo-capa-sutil block w-full h-auto object-contain select-none"
            loading="eager"
            decoding="sync"
          />

          {/* Capa 2: relleno principal dorado arena */}
          <img
            src={LOGO_ARIENZO_DORADO}
            alt=""
            className="arienzo-mask-suave arienzo-capa-dorado absolute inset-0 block w-full h-full object-contain select-none"
            loading="eager"
            decoding="sync"
          />

          {/* Capa 3: matiz interno degradado muy ligero en las letras */}
          <img
            src={LOGO_ARIENZO_DORADO}
            alt=""
            className="arienzo-capa-degradado-interno absolute inset-0 block w-full h-full object-contain select-none pointer-events-none"
            loading="eager"
            decoding="sync"
          />
        </div>
      </div>
    </div>
  );
}