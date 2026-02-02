import React, { useState } from 'react';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Home from './pages/Home';
import About from './pages/About';
import Events from './pages/Events';
import Contact from './pages/Contact';

export default function App() {
  const [currentPage, setCurrentPage] = useState('home');

  const navigate = (page) => {
    setCurrentPage(page);
    window.scrollTo(0, 0);
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-800 font-sans selection:bg-emerald-900 selection:text-white">
      <Navbar currentPage={currentPage} navigate={navigate} />
      
      <main className="pt-20">
        {currentPage === 'home' && <Home navigate={navigate} />}
        {currentPage === 'about' && <About />}
        {currentPage === 'events' && <Events />}
        {currentPage === 'contact' && <Contact />}
      </main>

      <Footer navigate={navigate} />
    </div>
  );
}
