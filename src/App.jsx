import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { Html5QrcodeScanner, Html5Qrcode } from 'html5-qrcode';
import { 
  Package, 
  QrCode, 
  Search, 
  SlidersHorizontal,
  Menu,
  ArrowLeft,
  X,
  Camera,
  Lock,
  User,
  Key,
  Home,
  ShoppingCart,
  PlusCircle,
  LogOut,
  Bot,
  Send,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

const USUARIOS_PERMITIDOS = ['vicente', 'damian'];

export default function App() {
  const [usuarioActivo, setUsuarioActivo] = useState(null);
  const [inputUsuario, setInputUsuario] = useState('');
  const [inputPassword, setInputPassword] = useState('');
  const [errorLogin, setErrorLogin] = useState('');
  const [claveLocal, setClaveLocal] = useState('12344');

  const [horaInicioSesion, setHoraInicioSesion] = useState(null);

  const [tab, setTab] = useState('home');
  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [orden, setOrden] = useState('nombre_asc');
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('todas');
  
  // Estados para menús animados
  const [mostrarMenuFiltros, setMostrarMenuFiltros] = useState(false);
  const [menuUsuarioAbierto, setMenuUsuarioAbierto] = useState(false);
  const [chatIAAbierto, setChatIAAbierto] = useState(false);

  const [escaneado, setEscaneado] = useState(null);
  const [loading, setLoading] = useState(false);
  const [camaraActiva, setCamaraActiva] = useState(false);
  const [productoDetalle, setProductoDetalle] = useState(null);

  // Modal Ajuste Individual
  const [mostrarModalAjuste, setMostrarModalAjuste] = useState(false);
  const [sectorAjuste, setSectorAjuste] = useState('bodega');
  const [pasoAjuste, setPasoAjuste] = useState(1);

  // Venta del Día
  const [vistaActivaHome, setVistaActivaHome] = useState(null); 
  const [carritoVenta, setCarritoVenta] = useState([]);
  const [busquedaVenta, setBusquedaVenta] = useState('');

  // Ingreso Mercadería
  const [busquedaIngreso, setBusquedaIngreso] = useState('');
  const [prodIngresoSeleccionado, setProdIngresoSeleccionado] = useState(null);
  const [cantidadIngreso, setCantidadIngreso] = useState(1);
  const [sectorIngreso, setSectorIngreso] = useState('bodega');
  const [gondolaIngreso, setGondolaIngreso] = useState('001/001/001');

  // IA Conversacional
  const [mensajeIA, setMensajeIA] = useState('');
  const [historialIA, setHistorialIA] = useState([
    { remitente: 'ia', texto: '¡Hola! Escribe "vendí 2 aceite" o "saca 1 arroz" para armar tu recuento del día.' }
  ]);

  // Carga inicial y persistencia de sesión
  useEffect(() => {
    const sesionGuardada = localStorage.getItem('usuario_almacen');
    const horaGuardada = localStorage.getItem('hora_inicio_sesion');
    
    if (sesionGuardada) {
      setUsuarioActivo(sesionGuardada);
      if (horaGuardada) setHoraInicioSesion(horaGuardada);
    }
    fetchClaveLocal();
  }, []);

  const fetchClaveLocal = async () => {
    const { data } = await supabase.from('configuracion').select('valor').eq('clave', 'clave_local').single();
    if (data?.valor) setClaveLocal(data.valor);
  };

  const fetchProductos = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('productos').select('*, ubicaciones(codigo_qr, zona, estante, nivel)');
    if (!error) {
      setProductos(data || []);
    } else {
      console.error('Error cargando inventario:', error);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (usuarioActivo) fetchProductos();
  }, [usuarioActivo]);

  // Auth y Sesión
  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorLogin('');
    const userClean = inputUsuario.trim().toLowerCase();

    if (!USUARIOS_PERMITIDOS.includes(userClean) || inputPassword !== claveLocal) {
      setErrorLogin('Credenciales incorrectas o usuario no autorizado.');
      return;
    }

    const nombreFormateado = userClean.charAt(0).toUpperCase() + userClean.slice(1);
    const horaActual = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setUsuarioActivo(nombreFormateado);
    setHoraInicioSesion(horaActual);
    localStorage.setItem('usuario_almacen', nombreFormateado);
    localStorage.setItem('hora_inicio_sesion', horaActual);

    await supabase.from('historial_sesiones').insert([{ tipo: 'inicio', usuario: nombreFormateado }]);
  };

  // Confirmación al cerrar sesión
  const handleLogout = async () => {
    if (!window.confirm("¿Estás seguro que deseas cerrar la sesión?")) {
      setMenuUsuarioAbierto(false);
      return;
    }

    if (usuarioActivo) {
      await supabase.from('historial_sesiones').insert([{ tipo: 'cierre', usuario: usuarioActivo }]);
    }
    localStorage.removeItem('usuario_almacen');
    localStorage.removeItem('hora_inicio_sesion');
    setUsuarioActivo(null);
    setHoraInicioSesion(null);
    setInputUsuario('');
    setInputPassword('');
    setTab('home');
    setVistaActivaHome(null);
    setMenuUsuarioAbierto(false);
  };

  // Manejo de Cámara seguro
  useEffect(() => {
    let scanner = null;
    if (tab === 'escaner' && camaraActiva) {
      scanner = new Html5QrcodeScanner("reader", { fps: 10, qrbox: { width: 250, height: 250 } }, false);
      scanner.render(
        (decodedText) => {
          setEscaneado(decodedText);
          setCamaraActiva(false);
          if (scanner) scanner.clear().catch(() => {});
          const prodEncontrado = productos.find(p => p.sku === decodedText);
          if (prodEncontrado) setProductoDetalle(prodEncontrado);
        },
        (error) => {}
      );
    }
    return () => {
      if (scanner) scanner.clear().catch(() => {});
    };
  }, [tab, camaraActiva, productos]);

  const cambiarTab = (nuevaTab) => {
    setTab(nuevaTab);
    setCamaraActiva(false);
    setProductoDetalle(null);
    setVistaActivaHome(null);
    setMenuUsuarioAbierto(false);
  };

  // Utilidades
  const categoriasUnicas = ['todas', ...new Set(productos.map(p => p.categoria).filter(Boolean))];
  const esPesable = (prod) => {
    const unidad = (prod?.unidad_medida || '').toLowerCase();
    const nombre = (prod?.nombre || '').toLowerCase();
    return unidad.includes('kg') || nombre.includes('kg') || nombre.includes('kilo') || nombre.includes('pan') || nombre.includes('queso');
  };
  const formatStock = (val, prod) => {
    const num = Number(val || 0);
    return esPesable(prod) ? `${num.toFixed(2)} kg` : `${Math.round(num)}`;
  };

  // Lógica del Carrito y Recuento
  const agregarAlCarrito = (prod, cantidadExtra = null) => {
    setCarritoVenta(prev => {
      const existe = prev.find(item => item.id === prod.id);
      const paso = cantidadExtra !== null ? Number(cantidadExtra) : (esPesable(prod) ? 0.5 : 1);
      if (existe) {
        return prev.map(item => item.id === prod.id ? { ...item, cantidad: Number((item.cantidad + paso).toFixed(3)) } : item);
      }
      return [...prev, { ...prod, cantidad: paso }];
    });
  };

  const cambiarCantidadCarrito = (id, delta) => {
    setCarritoVenta(prev => prev.map(item => {
      if (item.id === id) {
        const nuevaCant = Math.max(0, Number((item.cantidad + delta).toFixed(3)));
        return { ...item, cantidad: nuevaCant };
      }
      return item;
    }).filter(item => item.cantidad > 0)); 
  };

  // Venta Masiva
  const confirmarVentaDelDia = async () => {
    if (carritoVenta.length === 0) return;
    if (!window.confirm("¿Confirmar el recuento definitivo y descontar el stock de la base de datos?")) return;

    setLoading(true);
    const promesasActualizacion = carritoVenta.map(async (item) => {
      const productoActual = productos.find(p => p.id === item.id);
      const stockSalaActual = Number(productoActual?.stock_sala ?? item.stock_sala ?? 0);
      const nuevoStockSala = Math.max(0, Number((stockSalaActual - item.cantidad).toFixed(3)));
      return supabase.from('productos').update({ stock_sala: nuevoStockSala }).eq('id', item.id);
    });

    const resultados = await Promise.all(promesasActualizacion);
    const errorOcurrido = resultados.some(res => res.error);

    setLoading(false);
    if (!errorOcurrido) {
      alert("¡Recuento exitoso! Stock actualizado correctamente.");
      setCarritoVenta([]);
      setVistaActivaHome(null);
      fetchProductos(); 
    } else {
      alert("Hubo un error de conexión con algunos productos. Revisa tu internet.");
    }
  };

  // Ingreso Mercadería
  const confirmarIngresoMercaderia = async (e) => {
    e.preventDefault();
    if (!prodIngresoSeleccionado || !cantidadIngreso) return;

    const cant = Number(cantidadIngreso);
    if (isNaN(cant) || cant <= 0) return alert("Ingresa una cantidad válida.");

    const campo = sectorIngreso === 'sala' ? 'stock_sala' : 'stock_actual';
    const valorActual = Number(prodIngresoSeleccionado[campo] || 0);
    const nuevoValor = Number((valorActual + cant).toFixed(3));

    setLoading(true);
    const { error } = await supabase.from('productos').update({ [campo]: nuevoValor }).eq('id', prodIngresoSeleccionado.id);
    setLoading(false);

    if (!error) {
      alert(`¡Ingreso de ${cant} registrado en ${sectorIngreso.toUpperCase()} con éxito!`);
      setVistaActivaHome(null);
      setProdIngresoSeleccionado(null);
      setCantidadIngreso(1);
      setBusquedaIngreso('');
      fetchProductos(); 
    } else {
      alert("Error al guardar en el servidor. Verifica tu conexión.");
    }
  };

  // Asistente IA 
  const enviarComandoIA = async (e) => {
    e.preventDefault();
    if (!mensajeIA.trim()) return;

    const texto = mensajeIA.trim();
    const textoLower = texto.toLowerCase();
    const nuevoHistorial = [...historialIA, { remitente: 'usuario', texto }];
    setHistorialIA(nuevoHistorial);
    setMensajeIA('');

    let respuestaIA = "No entendí la acción. Usa verbos como 'vendi', 'saca' o 'reporte'.";
    const palabrasVenta = ['vende', 'vendí', 'vendi', 'vendio', 'saca', 'sácate', 'salida', 'descuenta', 'anota'];
    const esComandoVenta = palabrasVenta.some(p => textoLower.includes(p));

    if (esComandoVenta) {
      const matchNum = texto.match(/\d+(\.\d+)?/);
      const cantidad = matchNum ? parseFloat(matchNum[0]) : 1;

      let textoProducto = textoLower;
      palabrasVenta.forEach(p => { textoProducto = textoProducto.replace(p, ''); });
      if (matchNum) textoProducto = textoProducto.replace(matchNum[0], '');
      
      const tokens = textoProducto.split(' ').map(t => t.trim()).filter(t => t.length > 2 && !['del','con','por','un','una','dos','kilo','litro'].includes(t));

      let productoElegido = null;
      let puntajeMaximo = 0;

      productos.forEach(p => {
        const nombreProd = p.nombre.toLowerCase();
        let puntaje = 0;
        tokens.forEach(token => {
          if (nombreProd.includes(token)) puntaje += 1;
        });
        if (puntaje > puntajeMaximo) {
          puntajeMaximo = puntaje;
          productoElegido = p;
        }
      });

      if (productoElegido) {
        agregarAlCarrito(productoElegido, cantidad);
        respuestaIA = `✅ IA: Se agregaron ${cantidad} un. de ${productoElegido.nombre} al recuento de hoy.`;
      } else {
        respuestaIA = `⚠️ IA: No reconocí el producto. Intenta con un nombre más específico (ej: "aceite vegetal").`;
      }
    } else if (textoLower.includes('reporte') || textoLower.includes('falta') || textoLower.includes('critico') || textoLower.includes('crítico')) {
      const criticos = productos.filter(p => (Number(p.stock_actual) + Number(p.stock_sala)) <= Number(p.stock_minimo || 2));
      if (criticos.length > 0) {
        respuestaIA = `📊 Productos en riesgo:\n- ` + criticos.map(p => `${p.nombre} (Quedan: ${Number(p.stock_actual)+Number(p.stock_sala)})`).join('\n- ');
      } else {
        respuestaIA = "📊 Reporte: El inventario está impecable y bien abastecido.";
      }
    }

    setHistorialIA(prev => [...prev, { remitente: 'ia', texto: respuestaIA }]);
  };

  // Filtros y Ordenamiento
  const productosFiltrados = productos
    .filter(p => {
      const busq = busqueda.toLowerCase();
      const coincide = p.nombre?.toLowerCase().includes(busq) || p.categoria?.toLowerCase().includes(busq) || p.sku?.toLowerCase().includes(busq);
      const coincideCat = categoriaSeleccionada === 'todas' || p.categoria === categoriaSeleccionada;
      return coincide && coincideCat;
    })
    .sort((a, b) => {
      const totalA = Number(a.stock_actual || 0) + Number(a.stock_sala || 0);
      const totalB = Number(b.stock_actual || 0) + Number(b.stock_sala || 0);
      if (orden === 'nombre_asc') return a.nombre.localeCompare(b.nombre);
      if (orden === 'nombre_desc') return b.nombre.localeCompare(a.nombre);
      if (orden === 'cant_desc') return totalB - totalA;
      if (orden === 'cant_asc') return totalA - totalB;
      return 0;
    });

  // PANTALLA DE ACCESO
  if (!usuarioActivo) {
    return (
      <div style={{ width: '100vw', minHeight: '100vh', background: '#032b80', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', fontFamily: 'system-ui, -apple-system, sans-serif', boxSizing: 'border-box' }}>
        <div style={{ background: '#fff', width: '100%', maxWidth: '380px', borderRadius: '20px', padding: '28px 24px', boxShadow: '0 10px 25px rgba(0,0,0,0.3)', textAlign: 'center' }}>
          <div style={{ width: '60px', height: '60px', background: '#e0f2fe', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px auto' }}>
            <Lock size={28} color="#032b80" />
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 900, color: '#032b80', margin: '0 0 2px 0', letterSpacing: '1px' }}>VICENTE BETA</h1>
          <p style={{ margin: '0 0 24px 0', fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>Acceso Seguro al Sistema</p>

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ textAlign: 'left' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '6px' }}>USUARIO</label>
              <div style={{ display: 'flex', alignItems: 'center', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 12px' }}>
                <User size={18} color="#94a3b8" style={{ marginRight: '8px' }} />
                <input type="text" placeholder="Ej: Vicente" value={inputUsuario} onChange={(e) => setInputUsuario(e.target.value)} style={{ border: 'none', outline: 'none', background: 'transparent', width: '100%', fontSize: '0.95rem', fontWeight: 600, color: '#0f172a' }} required />
              </div>
            </div>

            <div style={{ textAlign: 'left' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '6px' }}>CONTRASEÑA LOCAL</label>
              <div style={{ display: 'flex', alignItems: 'center', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 12px' }}>
                <Key size={18} color="#94a3b8" style={{ marginRight: '8px' }} />
                <input type="password" placeholder="PIN de acceso" value={inputPassword} onChange={(e) => setInputPassword(e.target.value)} style={{ border: 'none', outline: 'none', background: 'transparent', width: '100%', fontSize: '0.95rem', color: '#0f172a' }} required />
              </div>
            </div>

            {errorLogin && <p style={{ color: '#dc2626', fontSize: '0.8rem', fontWeight: 700, margin: '4px 0 0 0', textAlign: 'left' }}>{errorLogin}</p>}

            <button type="submit" style={{ width: '100%', marginTop: '10px', padding: '14px', background: '#032b80', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: 800, fontSize: '1rem', cursor: 'pointer', boxShadow: '0 4px 10px rgba(3,43,128,0.3)' }}>Ingresar al Almacén</button>
          </form>
        </div>
      </div>
    );
  }

  // PANTALLA PRINCIPAL INTERFAZ
  return (
    <div style={{ width: '100%', minHeight: '100vh', fontFamily: 'system-ui, -apple-system, sans-serif', background: '#f1f5f9', paddingBottom: '85px', color: '#1e293b', boxSizing: 'border-box' }}>
      
      {/* HEADER DINÁMICO */}
      <header style={{ background: '#032b80', color: '#fff', padding: '16px', position: 'sticky', top: 0, zIndex: 30, boxShadow: '0 2px 8px rgba(0,0,0,0.2)', width: '100%', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        
        {/* Lado Izquierdo: Botón Volver o Título Principal */}
        {productoDetalle || vistaActivaHome ? (
          <button onClick={() => { setProductoDetalle(null); setVistaActivaHome(null); }} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.9rem', fontWeight: 600 }}>
            <ArrowLeft size={20} /> Volver
          </button>
        ) : (
          <h1 style={{ fontSize: '1.25rem', fontWeight: 900, margin: 0, letterSpacing: '1px' }}>VICENTE BETA</h1>
        )}

        {/* Título Central (Solo visible en Vistas Activas) */}
        {(productoDetalle || vistaActivaHome) && (
           <h1 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, letterSpacing: '0.5px', position: 'absolute', left: '50%', transform: 'translateX(-50%)' }}>
             {vistaActivaHome === 'venta' ? 'VENTA DEL DÍA' : vistaActivaHome === 'ingreso' ? 'INGRESAR MERC.' : 'DETALLE'}
           </h1>
        )}

        {/* Lado Derecho: Menú Hamburguesa Animado */}
        <div style={{ position: 'relative' }}>
          <button 
            onClick={() => setMenuUsuarioAbierto(!menuUsuarioAbierto)} 
            style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center' }}
          >
            {menuUsuarioAbierto ? <X size={26} /> : <Menu size={26} />}
          </button>

          {/* Menú Desplegable Flotante */}
          <div style={{
            position: 'absolute', right: 0, top: '45px', background: '#fff', color: '#0f172a',
            borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.15)', width: '230px',
            maxHeight: menuUsuarioAbierto ? '300px' : '0px', opacity: menuUsuarioAbierto ? 1 : 0,
            overflow: 'hidden', transition: 'max-height 0.3s ease, opacity 0.3s ease, border 0.3s', zIndex: 50,
            border: menuUsuarioAbierto ? '1px solid #cbd5e1' : '1px solid transparent'
          }}>
            <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
                <div style={{ width: '40px', height: '40px', background: '#e0f2fe', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <User size={20} color="#0284c7" />
                </div>
                <div>
                  <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700, display: 'block' }}>USUARIO</span>
                  <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>{usuarioActivo}</span>
                </div>
              </div>

              <div>
                <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700, display: 'block' }}>HORA DE INICIO</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>{horaInicioSesion} hrs</span>
              </div>

              <button onClick={handleLogout} style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', padding: '12px', fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', width: '100%', marginTop: '4px' }}>
                <LogOut size={18} /> Cerrar Sesión
              </button>

            </div>
          </div>
        </div>
      </header>

      {/* FONDO OSCURO PARA CERRAR EL MENÚ HAMBURGUESA AL TOCAR AFUERA */}
      {menuUsuarioAbierto && (
        <div 
          onClick={() => setMenuUsuarioAbierto(false)} 
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 20 }} 
        />
      )}

      {/* CONTENIDO SCROLLABLE */}
      <main style={{ padding: '16px', width: '100%', margin: '0 auto', minHeight: 'calc(100vh - 145px)', boxSizing: 'border-box' }}>
        
        {/* VISTA: HOME (DASHBOARD) */}
        {tab === 'home' && !productoDetalle && !vistaActivaHome && (
          <div style={{ maxWidth: '440px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button onClick={() => setVistaActivaHome('venta')} style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '16px 12px', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', boxShadow: '0 2px 6px rgba(0,0,0,0.04)', position: 'relative' }}>
                <ShoppingCart size={24} color="#0284c7" />
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a' }}>Venta del Día</span>
                {carritoVenta.length > 0 && (
                  <span style={{ position: 'absolute', top: '8px', right: '8px', background: '#0284c7', color: '#fff', fontSize: '0.7rem', fontWeight: 800, padding: '2px 6px', borderRadius: '10px' }}>
                    {carritoVenta.reduce((acc, item) => acc + item.cantidad, 0)}
                  </span>
                )}
              </button>

              <button onClick={() => setVistaActivaHome('ingreso')} style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '16px 12px', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
                <PlusCircle size={24} color="#16a34a" />
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a' }}>Ingresar Mercadería</span>
              </button>
            </div>

            {/* ASISTENTE IA PRO (Acordeón Plegable con Chat más grande) */}
            <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #cbd5e1', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
              
              <div 
                onClick={() => setChatIAAbierto(!chatIAAbierto)}
                style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', background: chatIAAbierto ? '#f8fafc' : '#fff', borderBottom: chatIAAbierto ? '1px solid #e2e8f0' : 'none', transition: 'background 0.2s ease' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#032b80' }}>
                  <Bot size={20} />
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>Asistente de Chat</h3>
                </div>
                <div style={{ color: '#64748b' }}>
                  {chatIAAbierto ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </div>
              </div>

              {/* Contenido del Chat Animado */}
              <div 
                style={{ 
                  maxHeight: chatIAAbierto ? '500px' : '0px', 
                  opacity: chatIAAbierto ? 1 : 0, 
                  transition: 'max-height 0.3s ease-in-out, opacity 0.3s ease-in-out',
                  overflow: 'hidden' 
                }}
              >
                <div style={{ padding: '16px' }}>
                  {/* Altura del chat aumentada a 240px */}
                  <div style={{ background: '#f8fafc', borderRadius: '8px', padding: '10px', height: '240px', overflowY: 'auto', marginBottom: '10px', display: 'flex', flexDirection: 'column', gap: '6px', border: '1px solid #e2e8f0' }}>
                    {historialIA.map((msg, idx) => (
                      <div key={idx} style={{ fontSize: '0.85rem', padding: '8px 12px', borderRadius: '8px', background: msg.remitente === 'usuario' ? '#e0f2fe' : '#fff', alignSelf: msg.remitente === 'usuario' ? 'flex-end' : 'flex-start', border: '1px solid #cbd5e1', maxWidth: '85%', whiteSpace: 'pre-line' }}>
                        {msg.texto}
                      </div>
                    ))}
                  </div>
                  <form onSubmit={enviarComandoIA} style={{ display: 'flex', gap: '6px' }}>
                    <input type="text" placeholder='Ej: "saca 2 fideos"' value={mensajeIA} onChange={(e) => setMensajeIA(e.target.value)} style={{ flex: 1, padding: '11px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '0.9rem', outline: 'none', color: '#0f172a' }} />
                    <button type="submit" style={{ background: '#032b80', color: '#fff', border: 'none', borderRadius: '8px', padding: '0 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Send size={18} /></button>
                  </form>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* VISTA: VENTA DEL DÍA */}
        {tab === 'home' && vistaActivaHome === 'venta' && (
          <div style={{ background: '#fff', borderRadius: '16px', padding: '20px', border: '1px solid #cbd5e1', boxShadow: '0 4px 12px rgba(0,0,0,0.06)', maxWidth: '440px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '0 0 16px 0', textAlign: 'center' }}>🛒 Recuento Venta del Día</h2>
            <div style={{ marginBottom: '16px' }}>
              <input type="text" placeholder="Buscar manual..." value={busquedaVenta} onChange={(e) => setBusquedaVenta(e.target.value)} style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box', color: '#0f172a' }} />
              {busquedaVenta && (
                <div style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: '10px', maxHeight: '180px', overflowY: 'auto', marginTop: '6px', zIndex: 10, position: 'relative' }}>
                  {productos.filter(p => p.nombre.toLowerCase().includes(busquedaVenta.toLowerCase())).map(p => (
                    <div key={p.id} onClick={() => { agregarAlCarrito(p); setBusquedaVenta(''); }} style={{ padding: '10px 14px', borderBottom: '1px solid #f1f5f9', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, display: 'flex', justifyContent: 'space-between' }}>
                      <span>{p.nombre}</span><span style={{ color: '#0284c7', fontWeight: 800 }}>+ Añadir</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {carritoVenta.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: '0.9rem', margin: '30px 0' }}>El recuento está vacío. Habla con el Asistente IA para llenarlo.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
                {carritoVenta.map(item => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', padding: '12px 14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                    <div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a' }}>{item.nombre}</div>
                      <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Cant: <strong>{formatStock(item.cantidad, item)}</strong></div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button onClick={() => cambiarCantidadCarrito(item.id, esPesable(item) ? -0.5 : -1)} style={{ width: '34px', height: '34px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '1.1rem', fontWeight: 'bold', cursor: 'pointer' }}>-</button>
                      <button onClick={() => cambiarCantidadCarrito(item.id, esPesable(item) ? 0.5 : 1)} style={{ width: '34px', height: '34px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '1.1rem', fontWeight: 'bold', cursor: 'pointer' }}>+</button>
                    </div>
                  </div>
                ))}
                <button onClick={confirmarVentaDelDia} disabled={loading} style={{ width: '100%', marginTop: '14px', padding: '14px', background: '#032b80', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: 800, fontSize: '1rem', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
                  {loading ? 'Procesando...' : 'Confirmar Recuento Final'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* VISTA: INGRESAR MERCADERÍA */}
        {tab === 'home' && vistaActivaHome === 'ingreso' && (
          <div style={{ background: '#fff', borderRadius: '16px', padding: '20px', border: '1px solid #cbd5e1', boxShadow: '0 4px 12px rgba(0,0,0,0.06)', maxWidth: '440px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '0 0 16px 0', textAlign: 'center' }}>📦 Ingreso de Mercadería</h2>
            <form onSubmit={confirmarIngresoMercaderia} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '6px' }}>BUSCAR PRODUCTO</label>
                <input type="text" placeholder="Escribe el nombre del producto..." value={busquedaIngreso} onChange={(e) => setBusquedaIngreso(e.target.value)} style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box', color: '#0f172a' }} />
                {prodIngresoSeleccionado && <div style={{ background: '#e0f2fe', padding: '8px 12px', borderRadius: '8px', fontSize: '0.85rem', color: '#0369a1', marginTop: '6px', fontWeight: 700 }}>Seleccionado: {prodIngresoSeleccionado.nombre}</div>}
                {busquedaIngreso && !prodIngresoSeleccionado && (
                  <div style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: '10px', maxHeight: '150px', overflowY: 'auto', marginTop: '6px' }}>
                    {productos.filter(p => p.nombre.toLowerCase().includes(busquedaIngreso.toLowerCase())).map(p => (
                      <div key={p.id} onClick={() => { setProdIngresoSeleccionado(p); setBusquedaIngreso(p.nombre); }} style={{ padding: '10px 14px', borderBottom: '1px solid #f1f5f9', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>{p.nombre}</div>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '6px' }}>SECTOR</label>
                  <select value={sectorIngreso} onChange={(e) => setSectorIngreso(e.target.value)} style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.95rem', background: '#f8fafc', outline: 'none', color: '#0f172a' }}>
                    <option value="bodega">Bodega</option>
                    <option value="sala">Sala</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '6px' }}>GÓNDOLA</label>
                  <input type="text" value={gondolaIngreso} onChange={(e) => setGondolaIngreso(e.target.value)} placeholder="Ej: 001" style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box', color: '#0f172a' }} required />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '6px' }}>CANTIDAD</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <button type="button" onClick={() => setCantidadIngreso(Math.max(1, cantidadIngreso - 1))} style={{ width: '44px', height: '44px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '10px', fontSize: '1.4rem', fontWeight: 'bold' }}>-</button>
                  <input type="number" step="any" value={cantidadIngreso} onChange={(e) => setCantidadIngreso(e.target.value)} style={{ width: '100%', padding: '11px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '1.2rem', fontWeight: 800, textAlign: 'center', outline: 'none', boxSizing: 'border-box', color: '#0f172a' }} required />
                  <button type="button" onClick={() => setCantidadIngreso(Number(cantidadIngreso) + 1)} style={{ width: '44px', height: '44px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '10px', fontSize: '1.4rem', fontWeight: 'bold' }}>+</button>
                </div>
              </div>
              <button type="submit" disabled={loading} style={{ width: '100%', marginTop: '10px', padding: '14px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: 800, fontSize: '1rem', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
                {loading ? 'Guardando red...' : 'Ingresar a Inventario'}
              </button>
            </form>
          </div>
        )}

        {/* VISTA: DETALLE DE PRODUCTO */}
        {productoDetalle && (
          <div style={{ background: '#fff', borderRadius: '16px', padding: '20px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f172a', margin: '0 0 4px 0', textAlign: 'center' }}>{productoDetalle.nombre}</h2>
            <p style={{ margin: '0 0 20px 0', fontSize: '0.85rem', color: '#64748b', textAlign: 'center' }}>{productoDetalle.categoria || 'Sin categoría'} {esPesable(productoDetalle) && '• (Kg)'}</p>
            <div style={{ background: '#cbd5e1', borderRadius: '12px', padding: '16px 8px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', textAlign: 'center', gap: '4px', marginBottom: '24px' }}>
              <div><div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#0f172a' }}>{formatStock(productoDetalle.stock_sala, productoDetalle)}</div><div style={{ fontSize: '0.75rem', color: '#334155', fontWeight: 700, borderTop: '2px solid #94a3b8', paddingTop: '4px', margin: '4px 8px 0 8px' }}>Sala</div></div>
              <div><div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#0f172a' }}>{formatStock(Number(productoDetalle.stock_actual || 0) + Number(productoDetalle.stock_sala || 0), productoDetalle)}</div><div style={{ fontSize: '0.75rem', color: '#334155', fontWeight: 700, borderTop: '2px solid #94a3b8', paddingTop: '4px', margin: '4px 8px 0 8px' }}>Existencia</div></div>
              <div><div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#0f172a' }}>{formatStock(productoDetalle.stock_actual, productoDetalle)}</div><div style={{ fontSize: '0.75rem', color: '#334155', fontWeight: 700, borderTop: '2px solid #94a3b8', paddingTop: '4px', margin: '4px 8px 0 8px' }}>Bodega</div></div>
            </div>
            <button onClick={() => { setPasoAjuste(esPesable(productoDetalle) ? 0.5 : 1); setMostrarModalAjuste(true); }} style={{ width: '100%', padding: '14px', background: '#032b80', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: 800, fontSize: '0.95rem', cursor: 'pointer' }}>Ajustar / Descontar</button>
          </div>
        )}

        {/* VISTA: ALMACÉN (CATÁLOGO COMPLETO Y FILTROS ANIMADOS) */}
        {tab === 'inventario' && !productoDetalle && (
          <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              <button onClick={() => setMostrarMenuFiltros(!mostrarMenuFiltros)} style={{ background: mostrarMenuFiltros || categoriaSeleccionada !== 'todas' ? '#032b80' : '#fff', border: '1px solid #cbd5e1', color: mostrarMenuFiltros || categoriaSeleccionada !== 'todas' ? '#fff' : '#64748b', borderRadius: '10px', padding: '10px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s' }}><SlidersHorizontal size={20} /></button>
              <div style={{ display: 'flex', alignItems: 'center', background: '#ffffff', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', flex: 1 }}>
                <Search size={18} color="#64748b" style={{ marginRight: '10px', flexShrink: 0 }} />
                <input type="text" placeholder="Buscar en bodega..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.95rem', background: 'transparent', color: '#0f172a' }} />
                {busqueda && <X size={16} color="#94a3b8" style={{ cursor: 'pointer' }} onClick={() => setBusqueda('')} />}
              </div>
            </div>

            {/* Contenedor Animado de Filtros */}
            <div style={{ 
              maxHeight: mostrarMenuFiltros ? '400px' : '0px', 
              opacity: mostrarMenuFiltros ? 1 : 0, 
              overflow: 'hidden', 
              transition: 'max-height 0.3s ease-in-out, opacity 0.3s ease-in-out' 
            }}>
              <div style={{ background: '#fff', borderRadius: '12px', padding: '16px', border: '1px solid #cbd5e1', marginBottom: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
                <div style={{ marginBottom: '14px' }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748b', display: 'block', marginBottom: '6px' }}>ORDENAR POR:</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <button onClick={() => setOrden(orden === 'nombre_asc' ? 'nombre_desc' : 'nombre_asc')} style={{ padding: '8px', borderRadius: '6px', fontSize: '0.75rem', border: '1px solid #cbd5e1', background: orden.includes('nombre') ? '#032b80' : '#f8fafc', color: orden.includes('nombre') ? '#fff' : '#475569', fontWeight: 700, cursor: 'pointer' }}>Nombre ({orden === 'nombre_asc' ? 'A-Z' : 'Z-A'})</button>
                    <button onClick={() => setOrden(orden === 'cant_desc' ? 'cant_asc' : 'cant_desc')} style={{ padding: '8px', borderRadius: '6px', fontSize: '0.75rem', border: '1px solid #cbd5e1', background: orden.includes('cant') ? '#032b80' : '#f8fafc', color: orden.includes('cant') ? '#fff' : '#475569', fontWeight: 700, cursor: 'pointer' }}>Cantidad ({orden === 'cant_desc' ? '+ a -' : '- a +'})</button>
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748b', display: 'block', marginBottom: '6px' }}>CATEGORÍA:</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {categoriasUnicas.map(cat => (
                      <button key={cat} onClick={() => { setCategoriaSeleccionada(cat); setMostrarMenuFiltros(false); }} style={{ padding: '6px 12px', borderRadius: '20px', fontSize: '0.75rem', border: '1px solid #cbd5e1', background: categoriaSeleccionada === cat ? '#0284c7' : '#f1f5f9', color: categoriaSeleccionada === cat ? '#fff' : '#334155', fontWeight: 600, cursor: 'pointer', textTransform: 'capitalize' }}>
                        {cat === 'todas' ? 'Todas' : cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {loading ? <p style={{ textAlign: 'center', color: '#64748b', marginTop: '30px' }}>Cargando...</p> : productosFiltrados.length === 0 ? <p style={{ textAlign: 'center', color: '#94a3b8', marginTop: '30px' }}>No hay resultados.</p> : (
              productosFiltrados.map((p) => {
                const total = Number(p.stock_actual || 0) + Number(p.stock_sala || 0);
                return (
                  <div key={p.id} style={{ background: '#fff', borderRadius: '12px', padding: '14px 16px', marginBottom: '10px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                    <div>
                      <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0, color: '#0f172a' }}>{p.nombre}</h3>
                      <p style={{ margin: '2px 0 0 0', fontSize: '0.75rem', color: '#64748b' }}>Total: <strong style={{ color: '#0284c7', fontSize: '0.85rem' }}>{formatStock(total, p)} {esPesable(p) ? '' : 'un.'}</strong></p>
                    </div>
                    <button onClick={() => setProductoDetalle(p)} style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Menu size={20} color="#0f172a" /></button>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* VISTA: ESCÁNER QR */}
        {tab === 'escaner' && !productoDetalle && (
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 4px 0', color: '#0f172a' }}>Escáner de Bodega</h2>
            <p style={{ margin: '0 0 16px 0', fontSize: '0.85rem', color: '#64748b' }}>Escanea códigos QR de repisa o barra.</p>
            <div style={{ background: '#fff', borderRadius: '16px', padding: '20px', border: '1px solid #cbd5e1', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
              <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '12px', minHeight: '180px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '16px', marginBottom: '16px' }}>
                {camaraActiva ? <div id="reader" style={{ width: '100%', borderRadius: '8px', overflow: 'hidden' }}></div> : (
                  <><Camera size={44} color="#94a3b8" style={{ marginBottom: '10px' }} /><p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b', textAlign: 'center', fontWeight: 500 }}>{escaneado ? `Último: ${escaneado}` : 'Cámara inactiva'}</p></>
                )}
              </div>
              <button onClick={() => setCamaraActiva(!camaraActiva)} style={{ width: '100%', padding: '12px', background: camaraActiva ? '#dc2626' : '#032b80', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                <Camera size={18} /> {camaraActiva ? 'Apagar' : 'Encender Cámara'}
              </button>
            </div>
          </div>
        )}

      </main>

      {/* MENÚ INFERIOR */}
      <nav style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: '#fff', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-around', padding: '10px 0', zIndex: 20 }}>
        <button onClick={() => cambiarTab('inventario')} style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', color: (tab === 'inventario' && !productoDetalle) ? '#032b80' : '#64748b', cursor: 'pointer', flex: 1 }}>
          <Package size={22} /><span style={{ fontSize: '0.70rem', marginTop: '2px', fontWeight: 600 }}>Almacén</span>
        </button>
        <button onClick={() => cambiarTab('home')} style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', color: (tab === 'home' && !productoDetalle && !vistaActivaHome) ? '#032b80' : '#64748b', cursor: 'pointer', flex: 1 }}>
          <Home size={22} /><span style={{ fontSize: '0.70rem', marginTop: '2px', fontWeight: 600 }}>Hogar</span>
        </button>
        <button onClick={() => cambiarTab('escaner')} style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', color: (tab === 'escaner' && !productoDetalle) ? '#032b80' : '#64748b', cursor: 'pointer', flex: 1 }}>
          <QrCode size={22} /><span style={{ fontSize: '0.70rem', marginTop: '2px', fontWeight: 600 }}>Escáner</span>
        </button>
      </nav>

    </div>
  );
}