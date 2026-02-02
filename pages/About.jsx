import React from 'react';
import { Users, Award, Target, Heart } from 'lucide-react';

export default function About() {
  const timeline = [
    { year: '2015', event: 'Fondation de l\'association par 5 étudiants passionnés' },
    { year: '2017', event: 'Premier grand événement culturel avec 200+ participants' },
    { year: '2019', event: 'Partenariats avec universités locales établis' },
    { year: '2023', event: 'Expansion régionale à toute la PACA' },
  ];

  return (
    <div className="pt-10 min-h-screen animate-fade-in">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-emerald-900 mb-6 animate-slide-down">Notre Histoire & Mission</h1>

          {/* Placeholder Image Hero */}
          <div className="w-full h-64 md:h-80 bg-gradient-to-br from-emerald-100 via-red-50 to-yellow-50 rounded-2xl mb-12 overflow-hidden relative border-2 border-stone-200 shadow-xl">
            <div className="absolute inset-0 bg-emerald-900/10 flex items-center justify-center backdrop-blur-[1px]">
              <span className="text-emerald-900/40 font-serif text-4xl md:text-6xl font-bold text-center px-4">AEM NICE PACA</span>
            </div>
          </div>

          <div className="space-y-8 text-lg text-stone-700 leading-relaxed mb-16">
            <p className="animate-slide-up">
              Fondée par un groupe d'étudiants passionnés, l'<strong>Association des Étudiants Marocains de Nice-PACA</strong> est née d'une volonté simple : créer un foyer loin de chez soi.
            </p>
            <p className="animate-slide-up" style={{ animationDelay: '0.1s' }}>
              Notre mission est double : faciliter l'intégration des étudiants marocains dans le tissu académique et social niçois, tout en faisant rayonner notre riche patrimoine culturel auprès de la communauté locale.
            </p>

            {/* Vision & Values Grid */}
            <div className="grid md:grid-cols-2 gap-6 mt-12 stagger-children">
              <div className="glass-card p-8 rounded-xl border-l-4 border-emerald-600">
                <Target className="text-emerald-900 mb-4" size={32} />
                <h3 className="text-xl font-bold text-emerald-900 mb-3">Vision</h3>
                <p className="text-sm">Devenir la référence d'entraide étudiante dans le sud de la France et un pont culturel entre le Maroc et la France.</p>
              </div>
              <div className="glass-card p-8 rounded-xl border-l-4 border-red-600">
                <Heart className="text-red-900 mb-4" size={32} />
                <h3 className="text-xl font-bold text-red-900 mb-3">Valeurs</h3>
                <p className="text-sm">Solidarité, Excellence, Respect et Convivialité sont les maîtres mots qui guident chacune de nos actions.</p>
              </div>
            </div>
          </div>

          {/* Timeline Section */}
          <div className="mb-16">
            <h2 className="text-3xl font-serif font-bold text-stone-800 mb-8 text-center">Notre Parcours</h2>
            <div className="space-y-6">
              {timeline.map((item, idx) => (
                <div key={idx} className="flex gap-6 items-start animate-slide-up" style={{ animationDelay: `${idx * 0.1}s` }}>
                  <div className="flex-shrink-0">
                    <div className="w-16 h-16 rounded-full bg-gradient-moroccan flex items-center justify-center text-white font-bold shadow-lg">
                      {item.year}
                    </div>
                  </div>
                  <div className="flex-1 bg-stone-50 p-6 rounded-xl border border-stone-200 mt-2">
                    <p className="text-stone-700">{item.event}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Stats Section */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-16">
            <div className="text-center p-6 bg-emerald-50 rounded-xl border border-emerald-200">
              <Users className="mx-auto mb-3 text-emerald-900" size={32} />
              <div className="text-3xl font-bold text-emerald-900">500+</div>
              <div className="text-sm text-stone-600 mt-1">Membres</div>
            </div>
            <div className="text-center p-6 bg-red-50 rounded-xl border border-red-200">
              <Award className="mx-auto mb-3 text-red-900" size={32} />
              <div className="text-3xl font-bold text-red-900">50+</div>
              <div className="text-sm text-stone-600 mt-1">Événements/an</div>
            </div>
            <div className="text-center p-6 bg-yellow-50 rounded-xl border border-yellow-200">
              <Heart className="mx-auto mb-3 text-yellow-700" size={32} />
              <div className="text-3xl font-bold text-yellow-700">9</div>
              <div className="text-sm text-stone-600 mt-1">Ans d'expérience</div>
            </div>
            <div className="text-center p-6 bg-emerald-50 rounded-xl border border-emerald-200">
              <Target className="mx-auto mb-3 text-emerald-900" size={32} />
              <div className="text-3xl font-bold text-emerald-900">100%</div>
              <div className="text-sm text-stone-600 mt-1">Dévoués</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
