import React from 'react';
import { Instagram, Facebook, Mail } from 'lucide-react';
import SocialButton from '../ui/SocialButton';
import Logo from '../ui/Logo';
import Newsletter from '../ui/Newsletter';
import { useLanguage } from '../../src/contexts/LanguageContext';

export default function Footer({ navigate }) {
  const { t } = useLanguage();
  return (
    <footer className="bg-stone-900 text-stone-400">
      <div className="h-12 bg-emerald-900 text-dore"><div className="h-full zellige zellige-band" /></div>
      <div className="container mx-auto px-4 md:px-8 py-12 md:py-16">
        <div className="grid md:grid-cols-4 gap-10 mb-10 border-b border-stone-800 pb-10">
          <div className="col-span-1 md:col-span-2">
            <Logo onDark className="h-16 mb-5" />
            <p className="max-w-sm mb-6 text-sm leading-relaxed">{t('footer.aboutDesc')}</p>
            <div className="flex gap-4">
              <SocialButton
                icon={<Instagram size={20} />}
                href="https://www.instagram.com/aem_paca?igsh=MXN1cXJxNHRoajNqaQ=="
                label="Instagram @aem_paca"
              />
              <SocialButton
                icon={<Facebook size={20} />}
                href="https://www.facebook.com/groups/amepaca"
                label="Groupe Facebook AEM Nice-PACA"
              />
              <SocialButton
                icon={<Mail size={20} />}
                href="mailto:aem.nice.contact@gmail.com"
                label="Envoyer un email"
              />
            </div>

            {/* Newsletter — discreet collapsible */}
            <Newsletter />
          </div>

          <div>
            <h4 className="text-white font-bold mb-6">{t('footer.quickLinks')}</h4>
            <ul className="space-y-3 text-sm">
              <li><button onClick={() => navigate('home')} className="hover:text-yellow-500 transition-colors press">{t('nav.home')}</button></li>
              <li><button onClick={() => navigate('about')} className="hover:text-yellow-500 transition-colors press">{t('nav.about')}</button></li>
              <li><button onClick={() => navigate('events')} className="hover:text-yellow-500 transition-colors press">{t('nav.events')}</button></li>
              <li><button onClick={() => navigate('arrival')} className="hover:text-yellow-500 transition-colors press">{t('nav.arrival')}</button></li>
              <li><button onClick={() => navigate('contact')} className="hover:text-yellow-500 transition-colors press">{t('nav.contact')}</button></li>
              <li>
                <button onClick={() => navigate('legal')} className="hover:text-yellow-500 transition-colors inline-flex items-center gap-1 press">
                  {t('footer.legalLink')}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-6">{t('footer.legalTitle')}</h4>
            <ul className="space-y-2 text-xs leading-relaxed">
              <li><span className="text-stone-500">{t('footer.siren')} :</span> 103 637 872</li>
              <li><span className="text-stone-500">{t('footer.siret')} :</span> 103 637 872 00013</li>
              <li><span className="text-stone-500">{t('footer.rna')} :</span> W062020853</li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-xs">
          <p>&copy; {new Date().getFullYear()} Association des Étudiants Marocains Nice-PACA. {t('footer.rights')}</p>
          <p className="flex items-center gap-1">
            Fait par{' '}
            <a
              href="https://mmsa.app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-yellow-500 hover:text-yellow-400 transition-colors underline decoration-yellow-500/30 hover:decoration-yellow-400 underline-offset-2 font-semibold"
            >
              Mamdouh Mehdi
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
