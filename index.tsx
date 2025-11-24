import React, { useState, useEffect, useRef, FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { io } from 'socket.io-client';

// --- Types ---
interface LanternData {
  id: string;
  message: string;
  x: number; // percentage 0-100
  speed: number; // seconds to float up
  size: number; // scale factor
  wobbleSpeed: number;
  colorVar: number; // slight hue shift
}

const isDev = import.meta.env.DEV;
const url = isDev ? `http://${window.location.hostname}:3000` : window.location.origin;
const socket = io(url);

// --- CSS Styles ---
const cssStyles = `
  @keyframes floatUp {
    0% { transform: translateY(110vh) scale(1); }
    100% { transform: translateY(-20vh) scale(1); }
  }

  @keyframes wobble {
    0% { transform: rotate(-3deg) translateX(-10px); }
    100% { transform: rotate(3deg) translateX(10px); }
  }

  @keyframes twinkle {
    0%, 100% { opacity: 0.3; }
    50% { opacity: 1; }
  }

  @keyframes flamePulse {
    0% { opacity: 0.6; transform: scale(0.9); }
    100% { opacity: 0.95; transform: scale(1.1); }
  }

  @keyframes slideUpFade {
    0% { transform: translateY(0) scale(1); opacity: 1; }
    100% { transform: translateY(-100px) scale(0.8); opacity: 0; }
  }

  body {
    margin: 0;
    font-family: 'Poppins', sans-serif;
    background-color: #050510;
    color: white;
  }

  /* --- Shared Layouts --- */
  .app-container {
    position: relative;
    width: 100%;
    height: 100vh;
    overflow: hidden;
    background: linear-gradient(to bottom, #020111 0%, #0a0a2e 100%);
  }

  /* --- Display Page Specifics --- */
  .moon {
    position: absolute;
    top: 40px;
    right: 60px;
    width: 80px;
    height: 80px;
    border-radius: 50%;
    background: radial-gradient(circle at 30% 30%, #ffffff, #fdfd96);
    box-shadow: 0 0 40px 10px rgba(255, 255, 200, 0.3);
    opacity: 0.9;
  }

  .star {
    position: absolute;
    background: white;
    border-radius: 50%;
    animation: twinkle 3s infinite ease-in-out;
  }

  .lantern-wrapper {
    position: absolute;
    width: 180px;
    height: 252px;
    will-change: transform;
    pointer-events: none;
  }

  .lantern-wobble {
    width: 100%;
    height: 100%;
    transform-origin: 50% -100px;
  }

  .lantern-container {
    position: relative;
    width: 100%;
    height: 100%;
  }

  .lantern-svg {
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .lantern-flame {
    transform-origin: 50px 80px;
    animation: flamePulse 2s ease-in-out infinite alternate;
  }

  .lantern-text {
    position: absolute;
    top: 38%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 66%;
    height: 54%;
    text-align: center;
    font-family: 'Caveat', cursive; 
    font-weight: 700;
    color: #1a0500;
    text-shadow: 0px 1px 0px rgba(255, 255, 255, 0.1); 
    line-height: 0.9;
    overflow-wrap: break-word;
    word-break: normal;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    z-index: 10;
    overflow: hidden;
  }

  /* --- Create Page Specifics --- */
  .create-page {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    padding: 20px;
    box-sizing: border-box;
    background: radial-gradient(circle at center, #1a1a3a 0%, #050510 100%);
  }

  .create-card {
    width: 100%;
    max-width: 400px;
    background: rgba(255, 255, 255, 0.05);
    backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 24px;
    padding: 30px 24px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    gap: 20px;
    position: relative;
    overflow: hidden;
  }

  .create-header {
    text-align: center;
  }

  .create-header h1 {
    font-family: 'Dancing Script', cursive;
    font-size: 3rem;
    margin: 0;
    background: linear-gradient(to right, #ffaa00, #ffdd00);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    text-shadow: 0 2px 10px rgba(255, 170, 0, 0.3);
  }

  .create-header p {
    color: #aaa;
    margin: 5px 0 0;
    font-size: 0.95rem;
  }

  .input-area {
    position: relative;
  }

  textarea.create-input {
    width: 100%;
    background: rgba(0, 0, 0, 0.3);
    border: 1px solid rgba(255, 255, 255, 0.15);
    border-radius: 16px;
    padding: 16px;
    color: #fff;
    font-family: 'Caveat', cursive;
    font-size: 1.6rem;
    line-height: 1.2;
    resize: none;
    outline: none;
    box-sizing: border-box;
    transition: border-color 0.3s, background 0.3s;
    min-height: 120px;
  }

  textarea.create-input:focus {
    border-color: #ffaa00;
    background: rgba(0, 0, 0, 0.5);
  }

  textarea.create-input::placeholder {
    color: rgba(255, 255, 255, 0.3);
  }

  .char-count {
    text-align: right;
    font-size: 0.75rem;
    color: #666;
    margin-top: 4px;
  }

  .btn-send {
    width: 100%;
    background: linear-gradient(135deg, #ffaa00 0%, #ff5500 100%);
    border: none;
    padding: 18px;
    border-radius: 50px;
    color: white;
    font-family: 'Poppins', sans-serif;
    font-size: 1.1rem;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 4px 20px rgba(255, 100, 0, 0.3);
    transition: transform 0.2s, box-shadow 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
  }

  .btn-send:disabled {
    background: #444;
    box-shadow: none;
    cursor: not-allowed;
    opacity: 0.7;
  }

  .btn-send:not(:disabled):active {
    transform: scale(0.98);
  }

  .success-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0,0,0,0.8);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border-radius: 24px;
    z-index: 10;
    animation: fadeIn 0.3s ease;
  }

  .sending-lantern {
    width: 100px;
    height: 140px;
    animation: slideUpFade 1.5s ease-in-out forwards;
  }

  .success-text {
    color: #ffaa00;
    font-family: 'Dancing Script', cursive;
    font-size: 2rem;
    margin-top: 20px;
    opacity: 0;
    animation: fadeIn 0.5s ease 0.5s forwards;
  }

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  
  .footer-link {
    margin-top: 20px;
    font-size: 0.8rem;
    color: #555;
    text-decoration: none;
  }
  
  .join-link {
    position: absolute;
    bottom: 20px;
    right: 20px;
    color: rgba(255,255,255,0.2);
    font-size: 0.8rem;
    text-decoration: none;
    z-index: 50;
  }
  
  .join-link:hover {
    color: rgba(255,255,255,0.6);
  }
`;

// --- Constants ---
const ANIMATION_DURATION_MIN = 25;
const ANIMATION_DURATION_MAX = 45;

// --- Components ---

const LanternSVG = ({ colorVar, message, className }: { colorVar: number, message?: string, className?: string }) => {
  const hue = 30 + colorVar * 12; 
  
  const getFontSize = (msg: string) => {
    const len = msg.length;
    const maxWordLen = Math.max(...msg.split(' ').map(w => w.length));
    
    // If there's a very long single word, force smaller text
    if (maxWordLen > 12) return '1.25rem';
    if (maxWordLen > 9) return '1.8rem';

    if (len <= 4) return '3.8rem';
    if (len <= 10) return '3.0rem';
    if (len <= 20) return '2.4rem';
    if (len <= 35) return '1.6rem';
    return '1.25rem';
  };

  const fontSize = message ? getFontSize(message) : '0';

  return (
    <div className={`lantern-container ${className || ''}`}>
      <svg viewBox="0 0 100 140" className="lantern-svg" style={{ filter: 'drop-shadow(0 0 15px rgba(255, 140, 0, 0.4))' }}>
        <defs>
          <linearGradient id={`grad-${hue}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" style={{ stopColor: `hsl(${hue}, 85%, 45%)`, stopOpacity: 0.9 }} />
            <stop offset="20%" style={{ stopColor: `hsl(${hue}, 90%, 60%)`, stopOpacity: 0.95 }} />
            <stop offset="50%" style={{ stopColor: `hsl(${hue + 5}, 95%, 65%)`, stopOpacity: 0.98 }} />
            <stop offset="80%" style={{ stopColor: `hsl(${hue}, 90%, 60%)`, stopOpacity: 0.95 }} />
            <stop offset="100%" style={{ stopColor: `hsl(${hue}, 85%, 45%)`, stopOpacity: 0.9 }} />
          </linearGradient>
          <radialGradient id={`glow-${hue}`} cx="50%" cy="65%" r="45%">
            <stop offset="0%" style={{ stopColor: '#fff', stopOpacity: 0.9 }} />
            <stop offset="40%" style={{ stopColor: `hsl(${hue + 10}, 100%, 70%)`, stopOpacity: 0.6 }} />
            <stop offset="100%" style={{ stopColor: `hsl(${hue}, 100%, 50%)`, stopOpacity: 0 }} />
          </radialGradient>
        </defs>
        <path 
          d="M 22,100 Q 10,60 20,20 Q 50,5 80,20 Q 90,60 78,100 Q 50,108 22,100" 
          fill={`url(#grad-${hue})`} 
          stroke={`hsl(${hue}, 80%, 35%)`}
          strokeWidth="0.5"
        />
        <ellipse 
          className="lantern-flame"
          cx="50" cy="80" rx="25" ry="20" 
          fill={`url(#glow-${hue})`} 
          style={{ animationDuration: `${1.5 + Math.abs(colorVar)}s` }}
        />
        <path d="M 20,20 Q 50,5 80,20" fill="none" stroke={`hsl(${hue}, 80%, 20%)`} strokeWidth="0.5" opacity="0.3"/>
        <path d="M 22,100 Q 50,108 78,100" fill="none" stroke={`hsl(${hue}, 80%, 20%)`} strokeWidth="0.5" opacity="0.3"/>
      </svg>
      {message && (
        <div className="lantern-text" style={{ fontSize: fontSize }}>
          {message}
        </div>
      )}
    </div>
  );
};

const Lantern = ({ data, onComplete }: { data: LanternData; onComplete: (id: string) => void }) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => onComplete(data.id), data.speed * 1000);
    return () => clearTimeout(timer);
  }, [data.id, data.speed, onComplete]);

  return (
    <div
      className="lantern-wrapper"
      style={{
        left: `${data.x}%`,
        bottom: '-300px',
        transform: mounted 
          ? `translateY(-140vh) scale(${data.size})` 
          : `translateY(0) scale(${data.size})`,
        transition: `transform ${data.speed}s linear`,
        zIndex: Math.floor(data.size * 100),
      }}
    >
      <div 
        className="lantern-wobble"
        style={{ animation: `wobble ${data.wobbleSpeed}s ease-in-out infinite alternate` }}
      >
        <LanternSVG colorVar={data.colorVar} message={data.message} />
      </div>
    </div>
  );
};

// --- Page: Create Lantern (Mobile) ---
const CreatePage = () => {
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSend = () => {
    if (!message.trim()) return;
    
    socket.emit('NEW_WISH', { message });
    // Socket.io manages the connection. For a simple 'fire and forget', this is fine.

    setSent(true);
    setTimeout(() => {
      setSent(false);
      setMessage('');
    }, 2500);
  };

  return (
    <div className="create-page">
      <div className="create-card">
        <div className="create-header">
          <h1>Light a Lantern</h1>
          <p>Send your wish into the digital sky</p>
        </div>

        <div className="input-area">
          <textarea
            className="create-input"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type your wish here..."
            maxLength={50}
          />
          <div className="char-count">{message.length}/50</div>
        </div>

        <button 
          className="btn-send" 
          onClick={handleSend}
          disabled={!message || sent}
        >
          {sent ? 'Sent!' : 'Release Lantern 🏮'}
        </button>

        {sent && (
          <div className="success-overlay">
            <div className="sending-lantern">
              <LanternSVG colorVar={0} message="" />
            </div>
            <div className="success-text">Wish Released...</div>
          </div>
        )}
      </div>
    </div>
  );
};

// --- Page: Display Sky (Big Screen) ---
const DisplayPage = () => {
  const [lanterns, setLanterns] = useState<LanternData[]>([]);
  const [stars, setStars] = useState<{x: number, y: number, opacity: number, size: number, delay: number}[]>([]);
  const lastSideRef = useRef<'left' | 'right'>('right');

  useEffect(() => {
    const newStars = Array.from({ length: 100 }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      opacity: Math.random() * 0.5 + 0.3,
      size: Math.random() * 2 + 1,
      delay: Math.random() * 5
    }));
    setStars(newStars);

    // Setup Socket Listener
    const onConnect = () => console.log('Connected to lantern server');
    const onNewWish = (data: { message: string }) => {
      if (data && data.message) {
        addLantern(data.message);
      }
    };

    socket.on('connect', onConnect);
    socket.on('NEW_WISH', onNewWish);

    return () => {
      socket.off('connect', onConnect);
      socket.off('NEW_WISH', onNewWish);
    };
  }, []);

  const addLantern = (message: string) => {
    const currentSide = lastSideRef.current === 'left' ? 'right' : 'left';
    lastSideRef.current = currentSide;
    
    const min = currentSide === 'left' ? 5 : 55;
    const range = 40;
    const xPos = Math.random() * range + min;

    const newLantern: LanternData = {
      id: Date.now().toString() + Math.random().toString(),
      message,
      x: xPos,
      speed: Math.random() * (ANIMATION_DURATION_MAX - ANIMATION_DURATION_MIN) + ANIMATION_DURATION_MIN,
      size: Math.random() * 0.3 + 0.85,
      wobbleSpeed: Math.random() * 2 + 3, 
      colorVar: Math.random() * 2 - 1,
    };
    setLanterns(prev => [...prev, newLantern]);
  };

  const removeLantern = (id: string) => {
    setLanterns(prev => prev.filter(l => l.id !== id));
  };

  return (
    <div className="app-container">
      <div className="moon"></div>
      {stars.map((star, i) => (
        <div 
          key={i} 
          className="star"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            opacity: star.opacity,
            animationDelay: `${star.delay}s`
          }}
        />
      ))}
      {lanterns.map(lantern => (
        <Lantern key={lantern.id} data={lantern} onComplete={removeLantern} />
      ))}
      
      <a href="#create" className="join-link" target="_blank">
        Join from your phone: /#create
      </a>
    </div>
  );
};

// --- Main Router App ---
const App = () => {
  const [route, setRoute] = useState(window.location.hash);

  useEffect(() => {
    const handleHashChange = () => setRoute(window.location.hash);
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  return (
    <>
      <style>{cssStyles}</style>
      {route === '#create' ? <CreatePage /> : <DisplayPage />}
    </>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
