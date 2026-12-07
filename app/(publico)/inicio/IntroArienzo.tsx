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

    const tSubir = setTimeout(() => {
      setSubiendo(true);
      document.body.style.overflow = '';
    }, 1350);

    const tCerrar = setTimeout(() => {
      setVisible(false);
    }, 2250);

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
        @keyframes arienzoSweep {
          0% {
            -webkit-mask-position: 100% 0%;
            mask-position: 100% 0%;
          }
          100% {
            -webkit-mask-position: 0% 0%;
            mask-position: 0% 0%;
          }
        }

        .arienzo-sweep-mask {
          -webkit-mask-image: linear-gradient(
            90deg,
            rgba(0, 0, 0, 1) 0%,
            rgba(0, 0, 0, 1) 44%,
            rgba(0, 0, 0, 0) 64%,
            rgba(0, 0, 0, 0) 100%
          );
          mask-image: linear-gradient(
            90deg,
            rgba(0, 0, 0, 1) 0%,
            rgba(0, 0, 0, 1) 44%,
            rgba(0, 0, 0, 0) 64%,
            rgba(0, 0, 0, 0) 100%
          );
          -webkit-mask-size: 300% 100%;
          mask-size: 300% 100%;
          -webkit-mask-repeat: no-repeat;
          mask-repeat: no-repeat;
          -webkit-mask-position: 100% 0%;
          mask-position: 100% 0%;
        }

        .arienzo-sweep-oro {
          animation: arienzoSweep 0.95s cubic-bezier(0.35, 0, 0.25, 1) 0.05s forwards;
        }

        .arienzo-sweep-blanco {
          animation: arienzoSweep 0.95s cubic-bezier(0.35, 0, 0.25, 1) 0.32s forwards;
        }
      `}</style>

      {/* Logo centrado con doble barrido: primero dorado arena y enseguida blanco nítido */}
      <div className="relative z-10 w-[280px] sm:w-[380px] md:w-[460px] lg:w-[500px] px-4">
        <div className="relative w-full">
          {/* Capa 1: primer barrido en dorado arena */}
          <img
            src={LOGO_ARIENZO_DORADO}
            alt="Arienzo Living"
            className="arienzo-sweep-mask arienzo-sweep-oro block w-full h-auto object-contain select-none"
            loading="eager"
            decoding="sync"
          />

          {/* Capa 2: segundo barrido en blanco puro sobre las mismas letras */}
          <img
            src={LOGO_ARIENZO_DORADO}
            alt=""
            className="arienzo-sweep-mask arienzo-sweep-blanco brightness-0 invert absolute inset-0 block w-full h-full object-contain select-none"
            loading="eager"
            decoding="sync"
          />
        </div>
      </div>
    </div>
  );
}