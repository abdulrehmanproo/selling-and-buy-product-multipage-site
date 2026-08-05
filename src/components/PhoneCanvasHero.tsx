import React, { useEffect, useState } from 'react';
import { ArrowRight, Sparkles, Zap, Smartphone, Watch, Headphones } from 'lucide-react';
import { Product } from '../types';

interface PhoneCanvasHeroProps {
  onExplore: () => void;
  products?: Product[];
}

export const PhoneCanvasHero: React.FC<PhoneCanvasHeroProps> = ({ onExplore, products = [] }) => {
  // The intro text sequence loops forever: plays, fades out gently, waits,
  // then replays (no hard cut).
  const [animCycle, setAnimCycle] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const fadeOut = window.setTimeout(() => setVisible(false), 2600);
    const replay = window.setTimeout(() => {
      setAnimCycle(c => c + 1);
      setVisible(true);
    }, 4600);
    return () => {
      window.clearTimeout(fadeOut);
      window.clearTimeout(replay);
    };
  }, [animCycle]);

  const main = products[0] || null;
  const smallA = products[1] || null;
  const smallB = products[2] || null;

  return (
    <section
      className="relative min-h-[640px] md:min-h-[700px] rounded-3xl overflow-hidden border border-[#2a2d35]/60 shadow-[0_40px_100px_rgba(0,0,0,0.95)] flex flex-col md:flex-row items-center md:items-center justify-center md:justify-between px-6 md:px-16 gap-10 md:gap-8"
      style={{
        background: 'radial-gradient(ellipse 90% 80% at 65% 50%, #141820 0%, #0b0d12 55%, #070809 100%)',
        userSelect: 'none',
      }}
    >
      {/* Grid overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-30" style={{
        backgroundImage: 'linear-gradient(rgba(192,193,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(192,193,255,0.04) 1px, transparent 1px)',
        backgroundSize: '70px 70px',
      }} />

      {/* Ambient center glow */}
      <div className="absolute right-1/3 top-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(80,90,180,0.14) 0%, transparent 70%)',
          filter: 'blur(60px)',
        }}
      />

      {/* ===== LEFT TEXT ===== */}
      <div
        key={animCycle}
        className="relative z-10 flex-1 w-full md:w-auto max-w-lg space-y-6 py-12 md:py-0 hero-anim"
        style={{
          opacity: visible ? 1 : 0,
          transition: 'opacity 1.1s cubic-bezier(0.22,1,0.36,1)',
        }}
      >

        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest hero-badge"
          style={{
            background: 'rgba(192,193,255,0.08)',
            border: '1px solid rgba(192,193,255,0.22)',
            color: '#c0c1ff',
          }}>
          <Sparkles className="w-3.5 h-3.5" />
          Luxe Mobile Marketplace — New & Used Devices
        </div>

        <h2 style={{
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontSize: 'clamp(2.2rem, 5vw, 3.6rem)',
          fontWeight: 900,
          lineHeight: 1.04,
          letterSpacing: '-0.03em',
          color: '#fff',
        }}>
          <span className="hero-line1" style={{ display: 'block' }}>
            Buy &amp; Sell.
          </span>
          <span className="hero-line2" style={{
            display: 'inline-block',
            background: 'linear-gradient(130deg, #c0c1ff 0%, #7879f1 30%, #a5b4fc 55%, #c0c1ff 80%)',
            backgroundSize: '250% 100%',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}>
            The Smart Way.
          </span>
        </h2>

        <p className="hero-sub" style={{ color: '#9da3b4', fontSize: '1rem', lineHeight: 1.7, maxWidth: '400px' }}>
          Discover new and pre-owned phones, audio, watches and accessories listed by sellers — chat directly on WhatsApp and close the deal in minutes.
        </p>

        <div className="flex flex-wrap gap-2">
          {['New & Used', 'Verified Sellers', 'Best Prices', 'WhatsApp Chat', 'Secure Deals'].map((spec, i) => (
            <span key={spec} className="hero-chip" style={{
              padding: '5px 14px',
              borderRadius: '999px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#b0b8cc',
              fontSize: '12px',
              fontWeight: 600,
              animationDelay: `${0.75 + i * 0.09}s`,
            }}>
              {spec}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <button
            onClick={onExplore}
            className="flex items-center gap-2 font-bold text-sm active:scale-95 hero-cta"
            style={{
              padding: '14px 28px',
              borderRadius: '999px',
              background: '#c0c1ff',
              color: '#1000a9',
              boxShadow: '0 0 40px rgba(192,193,255,0.35)',
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = '#8083ff', e.currentTarget.style.color = '#fff')}
            onMouseLeave={e => (e.currentTarget.style.background = '#c0c1ff', e.currentTarget.style.color = '#1000a9')}
          >
            Explore Listings <ArrowRight className="w-4 h-4" />
          </button>

          <div className="hero-info" style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span style={{ color: '#c0c1ff', fontWeight: 700, fontSize: '15px' }}>Prices set by sellers</span>
            <span style={{ color: '#9da3b4', fontSize: '11px' }}>Chat directly on WhatsApp</span>
          </div>
        </div>
      </div>

      {/* ===== RIGHT: LIVE PRODUCT DEALS SHOWCASE ===== */}
      <div className="hero-showcase relative z-10 flex-shrink-0 flex items-center justify-center">

        {/* Pulsing glow rings */}
        <div style={{
          position: 'absolute', width: '340px', height: '340px', borderRadius: '50%',
          border: '1px solid rgba(192,193,255,0.25)',
          boxShadow: '0 0 60px rgba(192,193,255,0.15), inset 0 0 60px rgba(192,193,255,0.06)',
          animation: 'ringPulse 4s ease-in-out infinite',
        }} />
        <div style={{
          position: 'absolute', width: '480px', height: '480px', borderRadius: '50%',
          border: '1px dashed rgba(192,193,255,0.18)',
          animation: 'ringPulse 4s ease-in-out infinite 2s, spinSlow 40s linear infinite',
        }} />

        {/* Live Deals pill */}
        <div style={{
          position: 'absolute', top: '5px', right: '-5px',
          display: 'flex', alignItems: 'center', gap: '6px',
          background: 'rgba(20,22,28,0.92)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(192,193,255,0.3)',
          borderRadius: '999px', padding: '6px 14px',
          color: '#c0c1ff', fontSize: '11px', fontWeight: 800, letterSpacing: '0.08em',
          textTransform: 'uppercase',
          boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
          animation: 'floatBadge 4s ease-in-out infinite',
        }}>
          <span style={{
            width: '7px', height: '7px', borderRadius: '50%', background: '#34d399',
            animation: 'dotPulse 1.6s ease-in-out infinite',
          }} />
          Live Deals
        </div>

        {/* Main product card */}
        <div style={{
          position: 'absolute', right: '-5px', top: '70px',
          width: '220px',
          background: 'rgba(20,22,28,0.95)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(192,193,255,0.28)',
          borderRadius: '22px',
          padding: '14px',
          boxShadow: '0 30px 80px rgba(0,0,0,0.6), 0 0 40px rgba(192,193,255,0.12)',
          animation: 'floatY 5s ease-in-out infinite',
        }}>
          {/* Hot Deal badge */}
          <div style={{
            position: 'absolute', top: '-10px', left: '12px',
            background: 'linear-gradient(120deg, #ffb783, #ff7a59)',
            borderRadius: '999px', padding: '3px 12px',
            color: '#3a1000', fontSize: '10px', fontWeight: 900, letterSpacing: '0.06em',
            textTransform: 'uppercase',
            boxShadow: '0 6px 20px rgba(255,122,89,0.4)',
          }}>
            <Zap className="w-3 h-3 inline mr-1" style={{ verticalAlign: '-2px' }} />
            Hot Deal
          </div>

          <div style={{
            height: '150px', borderRadius: '16px',
            background: 'linear-gradient(160deg, #15181d 0%, #101318 100%)',
            border: '1px solid rgba(255,255,255,0.06)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            overflow: 'hidden',
          }}>
            {main ? (
              <img src={main.image} alt={main.name} style={{ maxWidth: '90%', maxHeight: '130px', objectFit: 'contain' }} />
            ) : (
              <Smartphone className="w-14 h-14 text-[#c0c1ff]/40" />
            )}
          </div>

          <div style={{ paddingTop: '12px' }}>
            <p style={{ color: '#fff', fontSize: '13px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {main ? main.name : 'LuxeMobile Featured Deal'}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '8px' }}>
              <span style={{
                fontSize: '18px', fontWeight: 900,
                background: 'linear-gradient(120deg, #c0c1ff, #8f93ff, #c0c1ff)',
                backgroundSize: '200% 100%',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                animation: 'priceShimmer 3s linear infinite',
              }}>
                {main ? `Rs.${main.price.toLocaleString()}` : 'Rs. Best Price'}
              </span>
              {main?.originalPrice && (
                <span style={{ color: '#9da3b4', fontSize: '11px', textDecoration: 'line-through' }}>
                  Rs.{Number(main.originalPrice).toLocaleString()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Small deal card — top left */}
        <div style={{
          position: 'absolute', left: '-5px', top: '150px',
          width: '150px',
          background: 'rgba(20,22,28,0.92)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(255,183,131,0.25)',
          borderRadius: '18px', padding: '10px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
          animation: 'floatY2 6s ease-in-out infinite 1s',
        }}>
          <div style={{
            position: 'absolute', top: '-9px', right: '10px',
            background: 'rgba(255,183,131,0.15)', border: '1px solid rgba(255,183,131,0.4)',
            borderRadius: '999px', padding: '2px 9px',
            color: '#ffb783', fontSize: '9px', fontWeight: 900,
          }}>
            -15%
          </div>
          <div style={{
            height: '90px', borderRadius: '12px',
            background: 'linear-gradient(160deg, #15181d 0%, #101318 100%)',
            border: '1px solid rgba(255,255,255,0.06)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
          }}>
            {smallA ? (
              <img src={smallA.image} alt={smallA.name} style={{ maxWidth: '85%', maxHeight: '80px', objectFit: 'contain' }} />
            ) : (
              <Watch className="w-9 h-9 text-[#ffb783]/40" />
            )}
          </div>
          <p style={{ marginTop: '8px', color: '#fff', fontSize: '11px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {smallA ? smallA.name : 'Smart Deals'}
          </p>
          <p style={{ color: '#ffb783', fontSize: '12px', fontWeight: 800, marginTop: '3px' }}>
            {smallA ? `Rs.${smallA.price.toLocaleString()}` : 'Rs. Starting'}
          </p>
        </div>

        {/* Small deal card — bottom left */}
        <div style={{
          position: 'absolute', left: '10px', bottom: '70px',
          width: '150px',
          background: 'rgba(20,22,28,0.92)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(128,131,255,0.28)',
          borderRadius: '18px', padding: '10px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
          animation: 'floatY2 5.5s ease-in-out infinite 2.2s',
        }}>
          <div style={{
            position: 'absolute', top: '-9px', right: '10px',
            background: 'rgba(192,193,255,0.15)', border: '1px solid rgba(192,193,255,0.4)',
            borderRadius: '999px', padding: '2px 9px',
            color: '#c0c1ff', fontSize: '9px', fontWeight: 900,
          }}>
            New
          </div>
          <div style={{
            height: '90px', borderRadius: '12px',
            background: 'linear-gradient(160deg, #15181d 0%, #101318 100%)',
            border: '1px solid rgba(255,255,255,0.06)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
          }}>
            {smallB ? (
              <img src={smallB.image} alt={smallB.name} style={{ maxWidth: '85%', maxHeight: '80px', objectFit: 'contain' }} />
            ) : (
              <Headphones className="w-9 h-9 text-[#c0c1ff]/40" />
            )}
          </div>
          <p style={{ marginTop: '8px', color: '#fff', fontSize: '11px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {smallB ? smallB.name : 'Fresh Listings'}
          </p>
          <p style={{ color: '#c0c1ff', fontSize: '12px', fontWeight: 800, marginTop: '3px' }}>
            {smallB ? `Rs.${smallB.price.toLocaleString()}` : 'Rs. Best Value'}
          </p>
        </div>

        {/* Floating sparkle particles */}
        {[
          { top: '180px', left: '-20px', color: '#c0c1ff', size: '10px', delay: '0s' },
          { top: '420px', right: '0px', color: '#34d399', size: '8px', delay: '0.8s' },
          { top: '90px', left: '40px', color: '#ffb783', size: '9px', delay: '1.6s' },
          { top: '520px', left: '90px', color: '#c0c1ff', size: '7px', delay: '2.4s' },
        ].map((pt, i) => (
          <span key={i} style={{
            position: 'absolute', top: pt.top, left: pt.left, right: pt.right,
            width: pt.size, height: pt.size, borderRadius: '50%',
            background: pt.color,
            boxShadow: `0 0 12px ${pt.color}`,
            opacity: 0.7,
            animation: `floatSoft 4.5s ease-in-out infinite ${pt.delay}`,
          }} />
        ))}
      </div>

      <style>{`
        .hero-anim { animation: fadeInLeft 1s cubic-bezier(0.22,1,0.36,1) forwards; }
        .hero-anim .hero-badge { animation: fadeUp 0.7s ease both; }
        .hero-anim .hero-line1 { animation: riseBlur 0.9s cubic-bezier(0.22,1,0.36,1) 0.1s both; }
        .hero-anim .hero-line2 { animation: gradientFlow 2.5s ease 0.3s both; }
        .hero-anim .hero-sub { animation: fadeUp 0.8s ease 0.55s both; }
        .hero-anim .hero-chip { animation: popIn 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.75s both; }
        .hero-anim .hero-cta { animation: popIn 0.6s cubic-bezier(0.34,1.56,0.64,1) 1s both; }
        .hero-anim .hero-info { animation: fadeUp 0.8s ease 1.1s both; }
        @keyframes floatBadge {
          0%, 100% { transform: translateY(0); box-shadow: 0 8px 32px rgba(0,0,0,0.5), 0 0 0 rgba(192,193,255,0); }
          50% { transform: translateY(-8px); box-shadow: 0 12px 40px rgba(0,0,0,0.5), 0 0 26px rgba(192,193,255,0.4); }
        }
        @keyframes floatY {
          0%, 100% { transform: translateY(0) scale(1); }
          50% { transform: translateY(-14px) scale(1.03); }
        }
        @keyframes floatY2 {
          0%, 100% { transform: translateY(0) scale(1); }
          50% { transform: translateY(-10px) scale(1.03); }
        }
        @keyframes floatSoft {
          0%, 100% { transform: translateY(0); opacity: 0.7; }
          50% { transform: translateY(-14px); opacity: 0.35; }
        }
        @keyframes ringPulse {
          0%, 100% { transform: scale(1); opacity: 0.5; }
          50% { transform: scale(1.1); opacity: 0.15; }
        }
        @keyframes dotPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.35; transform: scale(0.75); }
        }
        @keyframes priceShimmer {
          0% { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        @keyframes spinSlow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes fadeInLeft {
          from { opacity: 0; transform: translateX(-30px); }          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes riseBlur {
          from { opacity: 0; transform: translateY(18px); filter: blur(8px); }
          to { opacity: 1; transform: translateY(0); filter: blur(0); }
        }
        @keyframes gradientFlow {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes popIn {
          from { opacity: 0; transform: scale(0.7) translateY(10px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .hero-showcase { width: 300px; height: 580px; }
        @media (max-width: 767px) {
          .hero-showcase { width: 260px; height: 480px; transform: scale(0.85); transform-origin: top center; }
        }
      `}</style>
    </section>
  );
};
