
import React from 'react';
import { MessageCircle } from 'lucide-react';

export default function WhatsAppFloat() {
  const phone = '256708032236';
  const text = encodeURIComponent(
    "Hi Remotejowi team! Here is my feedback to help improve the app:"
  );

  return (
    <a
      href={`https://wa.me{phone}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Let's hear from you on WhatsApp"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-500 active:scale-95"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">Let's hear from you</span>
    </a>
  );
}
