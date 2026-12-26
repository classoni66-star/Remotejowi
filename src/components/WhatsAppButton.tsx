'use client';
import { MessageCircle } from 'lucide-react';
import { useState } from 'react';

export default function WhatsAppButton() {
  const [hover, setHover] = useState(false);
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '256708032236';
  const text = encodeURIComponent("Hi Remotejowi team! I'm using the app and want to share feedback / ask a question.");
  const url = `https://wa.me/${number}?text=${text}`;

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {hover && (
        <div className="absolute bottom-16 right-0 card px-3 py-2 text-sm whitespace-nowrap animate-fade-in">
          We're listening — help us improve Remotejowi
        </div>
      )}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        aria-label="Chat with us on WhatsApp"
        className="relative w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white grid place-items-center shadow-lg shadow-emerald-500/30 transition-all hover:scale-105 active:scale-95"
      >
        <span className="absolute inset-0 rounded-full bg-emerald-500 animate-pulse-ring opacity-40" />
        <MessageCircle className="w-6 h-6 relative" />
      </a>
    </div>
  );
}
