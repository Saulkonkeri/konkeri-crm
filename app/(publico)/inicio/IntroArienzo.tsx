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
        @keyframes arienzoLogoBase {
          0% {
            opacity: 0;
            transform: scale(0.985);
          }
          100% {
            opacity: 0.16;
            transform: scale(1);
          }
        }

        @keyframes arienzoBarridoSuave {
          0% {
            -webkit-mask-position: 100% 0%;
            mask-position: 100% 0%;
          }
          100% {
            -webkit-mask-position: 0% 0%;
            mask-position: 0% 0%;
          }
        }

        .arienzo-intro-base {
          opacity: 0;
          animation: arienzoLogoBase 0.4s ease-out forwards;
        }

        .arienzo-intro-fill {
          -webkit-mask-image: linear-gradient(
            100deg,
            rgba(0, 0, 0, 1) 0%,
            rgba(0, 0, 0, 1) 34%,
            rgba(0, 0, 0, 0) 56%,
            rgba(0, 0, 0, 0) 100%
          );
          mask-image: linear-gradient(
            100deg,
            rgba(0, 0, 0, 1) 0%,
            rgba(0, 0, 0, 1) 34%,
            rgba(0, 0, 0, 0) 56%,
            rgba(0, 0, 0, 0) 100%
          );
          -webkit-mask-size: 300% 100%;
          mask-size: 300% 100%;
          -webkit-mask-repeat: no-repeat;
          mask-repeat: no-repeat;
          -webkit-mask-position: 100% 0%;
          mask-position: 100% 0%;
          animation: arienzoBarridoSuave 1.15s cubic-bezier(0.45, 0, 0.25, 1) 0.12s forwards;
        }
      `}</style>

      {/* Degradado terracota envolvente y luz central suave */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#7e3a27] via-[#964B36] to-[#a85740]" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(243,230,190,0.16) 0%, rgba(150,75,54,0) 62%)',
        }}
      />

      {/* Logo dorado arena más grande con aparición en degradado limpio */}
      <div
        className={`relative z-10 w-[280px] sm:w-[380px] md:w-[460px] lg:w-[500px] px-4 transition-all duration-700 ease-out ${
          subiendo ? 'opacity-0 -translate-y-4 scale-[0.99]' : 'opacity-100 translate-y-0 scale-100'
        }`}
      >
        <div className="relative w-full">
          {/* Capa 1: silueta sutil del logo */}
          <img
            src={LOGO_ARIENZO_DORADO}
            alt="Arienzo Living"
            className="arienzo-intro-base block w-full h-auto object-contain select-none"
            loading="eager"
            decoding="sync"
          />

          {/* Capa 2: logo dorado arena apareciendo con degradado suave sin bordes rectos */}
          <img
            src={LOGO_ARIENZO_DORADO}
            alt=""
            className="arienzo-intro-fill absolute inset-0 block w-full h-full object-contain select-none"
            loading="eager"
            decoding="sync"
          />
        </div>
      </div>
    </div>
  );
}