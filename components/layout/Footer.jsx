import React from 'react';
import { Instagram, Facebook, Mail, Heart } from 'lucide-react';
import SocialButton from '../ui/SocialButton';

export default function Footer({ navigate }) {
  return (
    <footer className="bg-stone-900 text-stone-400 py-12 md:py-16">
      <div className="container mx-auto px-4">
        {/* Contenu du footer (similaire au code original) */}
        <div className="grid md:grid-cols-4 gap-12 mb-12 border-b border-stone-800 pb-12">
            <div className="col-span-1 md:col-span-2">
                <h3 className="text-white font-serif font-bold text-xl mb-4">AEM Nice-PACA</h3>
                <p className="max-w-sm mb-6">L'association de référence pour les étudiants marocains.</p>
                <div className="flex gap-4">
                    <SocialButton icon={<Instagram size={20} />} />
                    <SocialButton icon={<Facebook size={20} />} />
                    <SocialButton icon={<Mail size={20} />} />
                </div>
            </div>
            {/* Liens de navigation */}
            <div>
                <h4 className="text-white font-bold mb-6">Navigation</h4>
                <ul className="space-y-4">
                    <li><button onClick={() => navigate('home')} className="hover:text-yellow-500">Accueil</button></li>
                    <li><button onClick={() => navigate('about')} className="hover:text-yellow-500">À Propos</button></li>
                    <li><button onClick={() => navigate('events')} className="hover:text-yellow-500">Événements</button></li>
                    <li><button onClick={() => navigate('contact')} className="hover:text-yellow-500">Contact</button></li>
                </ul>
            </div>
        </div>
        <div className="text-center text-sm">
            <p>&copy; {new Date().getFullYear()} AEM Nice-PACA. Fait avec <Heart size={12} className="inline text-red-600" /> à Nice.</p>
        </div>
      </div>
    </footer>
  );
}
