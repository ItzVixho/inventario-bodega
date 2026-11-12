import React, { useState, useEffect } from 'react';
import { db } from './firebase';
import { collection, addDoc, onSnapshot, query, orderBy, deleteDoc, doc } from 'firebase/firestore';
import emailjs from '@emailjs/browser';
import { jsPDF } from 'jspdf';
import { 
  Calendar, Clock, User, Home, Sparkles, ChevronRight, 
  CheckCircle2, Phone, Lock, Trash2, Palette, MessageCircle, Mail
} from 'lucide-react';

const getNext7Days = () => {
  const days = [];
  const date = new Date();
  const weekDays = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
  for (let i = 0; i < 7; i++) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const dayNum = String(date.getDate()).padStart(2, '0');
    
    days.push({
      id: `${year}-${month}-${dayNum}`,
      displayWeek: weekDays[date.getDay()],
      displayDay: date.getDate(),
      fullDate: date.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })
    });
    date.setDate(date.getDate() + 1);
  }
  return days;
};

const availableTimes = ['10:00', '11:00', '12:00', '15:00', '16:00', '17:00', '18:00'];

// Estética Corporativa VMC Digital Web
const theme = {
  bg: '#F4F6F9', cardBg: '#FFFFFF', primary: '#1E3A8A', primaryDark: '#1E40AF', 
  secondary: '#9CA3AF', textDark: '#1F2937', textLight: '#6B7280', border: '#E5E7EB',
  error: '#DC2626', whatsapp: '#25D366'
};

const styles = {
  container: { fontFamily: '"Montserrat", sans-serif', backgroundColor: theme.bg, color: theme.textDark, minHeight: '100vh', display: 'flex', flexDirection: 'column', width: '100%', maxWidth: '450px', margin: '0 auto', position: 'relative', overflowX: 'hidden', boxShadow: '0 0 20px rgba(0,0,0,0.05)' },
  header: { backgroundColor: theme.primary, padding: '25px 20px', textAlign: 'center', borderBottomLeftRadius: '25px', borderBottomRightRadius: '25px', marginBottom: '20px', color: '#fff', boxShadow: '0 4px 15px rgba(30,58,138,0.2)' },
  content: { padding: '0 20px', flex: 1, paddingBottom: '90px', width: '100%', boxSizing: 'border-box' },
  accordionCard: { backgroundColor: theme.cardBg, borderRadius: '12px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' },
  navBar: { position: 'fixed', bottom: 0, width: '100%', maxWidth: '450px', backgroundColor: theme.cardBg, display: 'flex', justifyContent: 'space-around', padding: '15px 0', borderTop: `1px solid ${theme.border}`, zIndex: 1000 },
  dateScroll: { display: 'flex', overflowX: 'auto', gap: '10px', paddingBottom: '10px', scrollbarWidth: 'none' },
  timeGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' },
  categoryCard: { backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, borderRadius: '16px', padding: '20px', display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '15px', cursor: 'pointer', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }
};

export default function App() {
  const [currentTab, setCurrentTab] = useState('home');
  const [activeCategory, setActiveCategory] = useState(null); 
  const [selectedService, setSelectedService] = useState(null);
  
  const upcomingDays = getNext7Days();
  const [bookingDate, setBookingDate] = useState(upcomingDays[0].id);
  const [bookingTime, setBookingTime] = useState('');
  const [clientData, setClientData] = useState({ name: '', phone: '', email: '' });
  
  const [showSuccess, setShowSuccess] = useState(false);
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [loginData, setLoginData] = useState({ user: '', pass: '' });
  const [loginError, setLoginError] = useState('');
  
  const [appointments, setAppointments] = useState([]);

  const services = [
    { id: 1, category: 'Pestañas', name: 'Extensiones Clásicas', description: 'Técnica 1 a 1 para un look natural.', price: 20000 },
    { id: 2, category: 'Pestañas', name: 'Volumen Ruso', description: 'Abanicos para mayor densidad.', price: 25000 },
    { id: 3, category: 'Uñas', name: 'Esmaltado Permanente', description: 'Esmaltado en gel con diseño.', price: 12000 }
  ];

  // Sincronización con Firebase en tiempo real
  useEffect(() => {
    const q = query(collection(db, 'appointments_demo'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const appts = [];
      snapshot.forEach((doc) => {
        appts.push({ id: doc.id, ...doc.data() });
      });
      setAppointments(appts);
    });
    return () => unsubscribe();
  }, []);

  const generatePDF = (reservationData) => {
    const doc = new jsPDF();
    doc.setTextColor(30, 58, 138);
    doc.setFontSize(22);
    doc.text('VMC Digital Web', 105, 20, { align: 'center' });
    
    doc.setTextColor(100);
    doc.setFontSize(12);
    doc.text('Comprobante de Reserva Oficial', 105, 30, { align: 'center' });
    
    doc.setTextColor(40);
    doc.setFontSize(14);
    doc.text(`Cliente: ${reservationData.clientName}`, 20, 50);
    doc.text(`Servicio: ${reservationData.serviceName}`, 20, 60);
    doc.text(`Fecha: ${reservationData.dateStr}`, 20, 70);
    doc.text(`Hora: ${reservationData.time}`, 20, 80);
    doc.text(`Valor Referencial: $${reservationData.price.toLocaleString('es-CL')}`, 20, 90);
    
    doc.setFontSize(10);
    doc.setTextColor(150);
    doc.text('Este es un documento autogenerado por el sistema de VMC Digital Web.', 105, 280, { align: 'center' });
    
    doc.save(`Reserva_${reservationData.clientName.replace(/\s/g, '_')}.pdf`);
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!bookingTime || !clientData.name || !clientData.phone || !clientData.email) {
      setFormError('Por favor, completa todos los datos y selecciona una hora.');
      return;
    }
    
    setIsLoading(true);
    const dateObjSelected = upcomingDays.find(d => d.id === bookingDate);
    const reservationData = {
      clientName: clientData.name.trim(),
      phone: clientData.phone.trim(),
      email: clientData.email.trim(),
      serviceName: selectedService.name,
      price: selectedService.price,
      dateStr: dateObjSelected.fullDate,
      time: bookingTime,
      timestamp: Date.now()
    };

    try {
      // 1. Guardar en Firebase (Usamos colección demo para no mezclar)
      await addDoc(collection(db, 'appointments_demo'), reservationData);

      // 2. Enviar Correo con EmailJS
      const templateParams = {
        to_name: reservationData.clientName,
        to_email: reservationData.email,
        service_name: reservationData.serviceName,
        date: reservationData.dateStr,
        time: reservationData.time,
        price: reservationData.price.toLocaleString('es-CL')
      };

      await emailjs.send(
        'service_tbshmcw', // Tu Service ID
        'template_718oq3d', // Tu Template ID
        templateParams,
        'fci0b8Fvn9w0kxPdv' // Tu Public Key
      );

      // 3. Generar PDF Automático
      generatePDF(reservationData);

      setShowSuccess(true);
      setFormError('');
    } catch (error) {
      console.error("Error al procesar reserva: ", error);
      setFormError('Hubo un error al procesar tu reserva. Intenta de nuevo.');
    }
    setIsLoading(false);
  };

  const resetBooking = () => {
    setShowSuccess(false);
    setSelectedService(null);
    setCurrentTab('home');
    setBookingTime('');
    setClientData({ name: '', phone: '', email: '' });
  };

  const handleDeleteAppointment = async (id, clientName) => {
    if (window.confirm(`¿Eliminar la reserva de prueba de ${clientName}?`)) {
      await deleteDoc(doc(db, 'appointments_demo', id));
    }
  };

  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (loginData.user === 'demo' && loginData.pass === '1234') { 
      setIsAdminLoggedIn(true); 
      setLoginError(''); 
    } else {
      setLoginError('Usa usuario: demo / clave: 1234');
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700&display=swap');
        body { margin: 0; background-color: #EAECEF; -webkit-tap-highlight-color: transparent; }
        .fade-in { animation: fadeIn 0.4s ease; }
        .smooth-enter { animation: softFadeSlide 0.4s cubic-bezier(0.2, 0.8, 0.2, 1); }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes softFadeSlide { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        .btn-main { background-color: ${theme.primary}; color: white; border: none; padding: 14px 30px; border-radius: 30px; font-family: 'Montserrat', sans-serif; font-size: 1rem; font-weight: 600; cursor: pointer; width: 100%; transition: background 0.3s; }
        .btn-main:hover { background-color: ${theme.primaryDark}; }
        .btn-main:disabled { background-color: ${theme.secondary}; cursor: not-allowed; }
        .form-input { width: 100%; padding: 14px; border-radius: 12px; border: 1px solid ${theme.border}; background-color: ${theme.bg}; color: ${theme.textDark}; font-size: 0.95rem; box-sizing: border-box; outline: none; transition: border 0.3s; }
        .form-input:focus { border: 1px solid ${theme.primary}; }
        .hide-scrollbar::-webkit-scrollbar { display: none; }
      `}</style>

      <div style={styles.container}>
        <header style={styles.header}>
          <h1 style={{ fontSize: '1.4rem', margin: 0, fontWeight: 700 }}>VMC Digital Web</h1>
          <p style={{ fontSize: '0.85rem', margin: '5px 0 0 0', opacity: 0.9 }}>Demo Oficial de Agendamiento</p>
        </header>

        <main style={styles.content}>
          {currentTab === 'home' && !activeCategory && (
            <div className="smooth-enter">
              <h2 style={{ fontSize: '1.2rem', textAlign: 'center', marginBottom: '20px', fontWeight: 600 }}>Prueba nuestro sistema interactivo</h2>
              <div style={styles.categoryCard} onClick={() => setActiveCategory('Pestañas')}>
                <Sparkles size={26} color={theme.primary} />
                <div style={{ flex: 1 }}><strong>Pestañas</strong><p style={{ margin: 0, fontSize: '0.8rem', color: theme.textLight }}>Demo Extensiones</p></div>
                <ChevronRight size={20} color={theme.textLight} />
              </div>
              <div style={styles.categoryCard} onClick={() => setActiveCategory('Uñas')}>
                <Palette size={26} color={theme.primary} />
                <div style={{ flex: 1 }}><strong>Uñas</strong><p style={{ margin: 0, fontSize: '0.8rem', color: theme.textLight }}>Demo Manicura</p></div>
                <ChevronRight size={20} color={theme.textLight} />
              </div>
            </div>
          )}

          {currentTab === 'home' && activeCategory && (
            <div className="smooth-enter">
              <button style={{ background: 'none', border: 'none', color: theme.textLight, marginBottom: '15px', cursor: 'pointer', display: 'flex', alignItems: 'center', fontWeight: 500 }} onClick={() => setActiveCategory(null)}>
                <ChevronRight size={18} style={{ transform: 'rotate(180deg)' }} /> Volver a categorías
              </button>
              <h2 style={{ fontSize: '1.2rem', marginBottom: '15px', fontWeight: 600 }}>Servicios de {activeCategory}</h2>
              {services.filter(s => s.category === activeCategory).map(service => (
                <div key={service.id} style={{ ...styles.accordionCard, padding: '20px', marginBottom: '12px', border: `1px solid ${theme.border}` }}>
                  <h3 style={{ margin: '0 0 8px 0', fontSize: '1.05rem', color: theme.primaryDark }}>{service.name}</h3>
                  <p style={{ fontSize: '0.85rem', color: theme.textLight, margin: '0 0 15px 0', lineHeight: 1.4 }}>{service.description}</p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '1.1rem', color: theme.textDark }}>${service.price.toLocaleString('es-CL')}</strong>
                    <button style={{ backgroundColor: theme.primary, color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }} onClick={() => { setSelectedService(service); setCurrentTab('book'); }}>Agendar Prueba</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {currentTab === 'book' && !showSuccess && (
            <div className="smooth-enter">
              <button style={{ background: 'none', border: 'none', color: theme.textLight, marginBottom: '15px', cursor: 'pointer', display: 'flex', alignItems: 'center' }} onClick={() => setCurrentTab('home')}>
                <ChevronRight size={18} style={{ transform: 'rotate(180deg)' }} /> Volver
              </button>
              <div style={{ ...styles.accordionCard, padding: '20px', border: `1px solid ${theme.border}` }}>
                <h3 style={{ margin: '0 0 15px 0', color: theme.primaryDark }}>{selectedService?.name}</h3>
                <form onSubmit={handleBookingSubmit}>
                  <label style={{ fontSize: '0.9rem', fontWeight: 600, color: theme.textDark }}>Paso 1: Elige tu Día</label>
                  <div style={{ ...styles.dateScroll, marginTop: '10px' }} className="hide-scrollbar">
                    {upcomingDays.map(day => (
                      <div key={day.id} onClick={() => setBookingDate(day.id)} style={{ minWidth: '65px', padding: '12px 5px', textAlign: 'center', borderRadius: '12px', cursor: 'pointer', backgroundColor: bookingDate === day.id ? theme.primary : theme.bg, color: bookingDate === day.id ? '#fff' : theme.textDark, border: `1px solid ${bookingDate === day.id ? theme.primary : theme.border}`, transition: 'all 0.2s' }}>
                        <span style={{ fontSize: '0.7rem', display: 'block', fontWeight: 500 }}>{day.displayWeek}</span>
                        <span style={{ fontSize: '1.2rem', fontWeight: 700, marginTop: '2px', display: 'block' }}>{day.displayDay}</span>
                      </div>
                    ))}
                  </div>

                  <label style={{ fontSize: '0.9rem', fontWeight: 600, color: theme.textDark, display: 'block', marginTop: '20px', marginBottom: '10px' }}>Paso 2: Elige la Hora</label>
                  <div style={styles.timeGrid}>
                    {availableTimes.map(time => (
                      <div key={time} onClick={() => setBookingTime(time)} style={{ padding: '10px', textAlign: 'center', borderRadius: '10px', cursor: 'pointer', backgroundColor: bookingTime === time ? theme.primary : theme.bg, color: bookingTime === time ? '#fff' : theme.textDark, border: `1px solid ${bookingTime === time ? theme.primary : theme.border}`, fontSize: '0.9rem', fontWeight: 500, transition: 'all 0.2s' }}>
                        {time}
                      </div>
                    ))}
                  </div>

                  <label style={{ fontSize: '0.9rem', fontWeight: 600, color: theme.textDark, display: 'block', marginTop: '25px', marginBottom: '10px' }}>Paso 3: Tus Datos de Prueba</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <input type="text" placeholder="Nombre completo" className="form-input" required value={clientData.name} onChange={e => setClientData({...clientData, name: e.target.value})} />
                    <input type="tel" placeholder="WhatsApp (+56 9...)" className="form-input" required value={clientData.phone} onChange={e => setClientData({...clientData, phone: e.target.value})} />
                    <input type="email" placeholder="Correo electrónico (Recibirás la prueba aquí)" className="form-input" required value={clientData.email} onChange={e => setClientData({...clientData, email: e.target.value})} />
                  </div>

                  {formError && <p style={{ color: theme.error, fontSize: '0.85rem', marginTop: '10px' }}>{formError}</p>}
                  
                  <div style={{ marginTop: '25px' }}>
                    <button type="submit" className="btn-main" disabled={isLoading}>
                      {isLoading ? 'Procesando Demo...' : 'Confirmar Reserva de Prueba'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {currentTab === 'book' && showSuccess && (
            <div style={{ textAlign: 'center', padding: '40px 10px' }} className="fade-in">
              <CheckCircle2 size={60} color={theme.primary} style={{ margin: '0 auto 15px' }} />
              <h2 style={{ color: theme.textDark, marginBottom: '10px' }}>¡Demo Exitosa!</h2>
              <p style={{ color: theme.textLight, fontSize: '0.95rem', marginBottom: '25px', lineHeight: 1.5 }}>
                Hemos guardado la reserva en la base de datos (Firebase), enviado un correo de prueba a <strong>{clientData.email}</strong> y descargado tu comprobante PDF automático.
              </p>
              <button className="btn-main" onClick={resetBooking}>Volver al Inicio</button>
            </div>
          )}

          {currentTab === 'admin' && !isAdminLoggedIn && (
            <div className="fade-in">
              <h2 style={{ fontSize: '1.2rem', marginBottom: '15px', fontWeight: 600 }}>Panel Admin VMC</h2>
              <div style={{ ...styles.accordionCard, padding: '25px', border: `1px solid ${theme.border}` }}>
                <p style={{ fontSize: '0.9rem', color: theme.textLight, marginBottom: '20px' }}>Acceso exclusivo. Usa <strong>demo</strong> / <strong>1234</strong> para probar el panel.</p>
                <form onSubmit={handleAdminLogin}>
                  <input type="text" placeholder="Usuario" className="form-input" style={{ marginBottom: '15px' }} value={loginData.user} onChange={e => setLoginData({...loginData, user: e.target.value})} />
                  <input type="password" placeholder="Contraseña" className="form-input" style={{ marginBottom: '20px' }} value={loginData.pass} onChange={e => setLoginData({...loginData, pass: e.target.value})} />
                  {loginError && <p style={{ color: theme.error, fontSize: '0.85rem', marginBottom: '10px' }}>{loginError}</p>}
                  <button type="submit" className="btn-main">Ingresar al Panel</button>
                </form>
              </div>
            </div>
          )}

          {currentTab === 'admin' && isAdminLoggedIn && (
            <div className="fade-in">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '1.2rem', margin: 0, fontWeight: 600 }}>Panel de Control (Demo)</h2>
                <button onClick={() => setIsAdminLoggedIn(false)} style={{ background: 'none', border: 'none', color: theme.primary, cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>Cerrar Sesión</button>
              </div>
              
              {appointments.length === 0 ? (
                <p style={{ textAlign: 'center', color: theme.textLight, padding: '20px' }}>No hay reservas de prueba activas.</p>
              ) : (
                appointments.map(appt => (
                  <div key={appt.id} style={{ ...styles.accordionCard, padding: '20px', marginBottom: '15px', borderLeft: `5px solid ${theme.primary}`, border: `1px solid ${theme.border}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong style={{ fontSize: '1.05rem', color: theme.textDark }}>{appt.clientName}</strong>
                      <span style={{ fontSize: '0.85rem', color: theme.textLight }}>{new Date(appt.timestamp).toLocaleDateString()}</span>
                    </div>
                    <p style={{ margin: '8px 0', fontSize: '0.95rem', color: theme.primaryDark, fontWeight: 500 }}>{appt.serviceName} - ⏰ {appt.time}</p>
                    <p style={{ margin: '0 0 15px 0', fontSize: '0.85rem', color: theme.textLight }}>📅 {appt.dateStr} | ✉️ {appt.email}</p>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <a href={`https://wa.me/${appt.phone.replace(/\D/g,'')}`} target="_blank" rel="noreferrer" style={{ flex: 1, backgroundColor: theme.whatsapp, color: '#fff', padding: '10px', textAlign: 'center', borderRadius: '8px', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 600, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }}>
                        <MessageCircle size={16} /> WhatsApp
                      </a>
                      <button onClick={() => handleDeleteAppointment(appt.id, appt.clientName)} style={{ backgroundColor: '#FEE2E2', border: `1px solid ${theme.error}`, color: theme.error, padding: '10px 15px', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s' }}><Trash2 size={18} /></button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </main>

        <nav style={styles.navBar}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', color: currentTab !== 'admin' ? theme.primary : theme.textLight, transition: 'color 0.3s' }} onClick={() => setCurrentTab('home')}>
            <Home size={22} /><span style={{ fontSize: '0.75rem', marginTop: '4px', fontWeight: 500 }}>Inicio Demo</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', color: currentTab === 'admin' ? theme.primary : theme.textLight, transition: 'color 0.3s' }} onClick={() => setCurrentTab('admin')}>
            <Lock size={22} /><span style={{ fontSize: '0.75rem', marginTop: '4px', fontWeight: 500 }}>Panel Admin</span>
          </div>
        </nav>
      </div>
    </>
  );
}