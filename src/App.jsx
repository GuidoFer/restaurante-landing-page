import React, { useState, useEffect } from 'react';
import { ShoppingCart, Clock, Phone, MapPin, Minus, Plus, Trash2, X, ExternalLink, RefreshCw } from 'lucide-react';

function App() {
  const [cart, setCart] = useState([]);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('efectivo');
  const [isOpen, setIsOpen] = useState(true);
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);

  // Configuración del restaurante
  const restaurantConfig = {
    name: 'Don Sabor',
    tagline: 'Comida casera de calidad',
    address: 'Av. Álamos, Zona Villa Adela',
    phone: '60605127',
    whatsapp: '59160605127',
    schedule: 'Lun-Dom: 11:00 - 21:00',
    openHour: 0,  // Cambiar a 11 en producción
    closeHour: 24, // Cambiar a 21 en producción
    mapUrl: 'https://maps.google.com/?q=-16.5207,-68.1193',
    sheetId: '1mQH8ggEIPxOkUuPAplHeI1hpnY6XCUrBJVd-t3fQD-I'
  };

  // Función para leer Google Sheets
  const fetchMenuFromSheet = async () => {
    try {
      setLoading(true);
      
      // URLs para leer las hojas en formato CSV
      const platosUrl = `https://docs.google.com/spreadsheets/d/${restaurantConfig.sheetId}/gviz/tq?tqx=out:csv&sheet=Platos`;
      const opcionesUrl = `https://docs.google.com/spreadsheets/d/${restaurantConfig.sheetId}/gviz/tq?tqx=out:csv&sheet=Opciones`;

      // Fetch Platos
      const platosResponse = await fetch(platosUrl);
      const platosText = await platosResponse.text();
      const platosData = parseCSV(platosText);

      // Fetch Opciones
      const opcionesResponse = await fetch(opcionesUrl);
      const opcionesText = await opcionesResponse.text();
      const opcionesData = parseCSV(opcionesText);

      // Construir menú
      const menuItems = platosData.slice(1).map(row => {
        const id = parseInt(row[0]);
        const nombre = row[1]?.replace(/"/g, '');
        const precio = parseInt(row[2]);
        const disponible = row[3]?.toUpperCase().includes('SI');

        // Determinar opciones según el plato
        let options = null;
        
        if (nombre.toLowerCase().includes('pollo broaster')) {
          options = buildOptions(opcionesData, ['guarnicion', 'presa']);
          // Configurar presa para elegir 2
          if (options.presa) {
            options.presa.max = 2;
            options.presa.note = 'Elige 2 presas. Si no hay disponibilidad, se reemplaza por otra.';
          }
        } else if (nombre.toLowerCase().includes('salchiarroz')) {
          options = null; // Sin opciones
        } else {
          options = buildOptions(opcionesData, ['guarnicion']);
        }

        return {
          id,
          name: nombre,
          price: precio,
          available: disponible,
          image: getEmojiForDish(nombre),
          description: getDescriptionForDish(nombre),
          options
        };
      });

      setMenu(menuItems);
      setLastUpdate(new Date());
      setLoading(false);
    } catch (error) {
      console.error('Error al cargar el menú:', error);
      // Usar menú por defecto si falla
      setMenu(getDefaultMenu());
      setLoading(false);
    }
  };

  // Parsear CSV
  const parseCSV = (text) => {
    const lines = text.split('\n');
    return lines.map(line => {
      const values = [];
      let current = '';
      let inQuotes = false;
      
      for (let char of line) {
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          values.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      values.push(current.trim());
      return values;
    });
  };

  // Construir opciones desde la hoja de Opciones
  const buildOptions = (opcionesData, categorias) => {
    const options = {};
    
    categorias.forEach(categoria => {
      const choices = opcionesData
        .slice(1)
        .filter(row => row[0]?.toLowerCase() === categoria.toLowerCase())
        .map(row => ({
          name: row[1]?.replace(/"/g, ''),
          available: row[2]?.toUpperCase().includes('SI')
        }));

      // Lógica especial para Mixto: Solo disponible si Arroz Y Fideo están disponibles
      if (categoria === 'guarnicion') {
        const arroz = choices.find(c => c.name.toLowerCase().includes('arroz'));
        const fideo = choices.find(c => c.name.toLowerCase().includes('fideo'));
        const mixto = choices.find(c => c.name.toLowerCase().includes('mixto'));
        
        if (mixto && arroz && fideo) {
          // Mixto solo disponible si AMBOS arroz y fideo están disponibles
          mixto.available = arroz.available && fideo.available;
        }
      }

      if (choices.length > 0) {
        options[categoria] = {
          label: categoria === 'guarnicion' ? 'Guarnición' : 'Presa de pollo',
          choices: choices,
          required: true,
          multiple: categoria === 'presa'
        };
      }
    });

    return Object.keys(options).length > 0 ? options : null;
  };

  // Emojis por plato
  const getEmojiForDish = (nombre) => {
    const lower = nombre.toLowerCase();
    if (lower.includes('pollo')) return '🍗';
    if (lower.includes('milanesa')) return '🍖';
    if (lower.includes('silpancho')) return '🍽️';
    if (lower.includes('chuleta')) return '🥩';
    if (lower.includes('salchi')) return '🌭';
    return '🍴';
  };

  // Descripciones por plato
  const getDescriptionForDish = (nombre) => {
    const lower = nombre.toLowerCase();
    if (lower.includes('pollo broaster')) return 'Pollo crujiente estilo broaster';
    if (lower.includes('milanesa')) return 'Milanesa jugosa con guarnición';
    if (lower.includes('silpancho')) return 'Plato típico paceño';
    if (lower.includes('chuleta')) return 'Chuleta de res a la plancha';
    if (lower.includes('salchi')) return 'Salchichas con arroz';
    return 'Delicioso plato casero';
  };

  // Menú por defecto (fallback)
  const getDefaultMenu = () => [
    { 
      id: 1, 
      name: 'Pollo Broaster', 
      price: 13, 
      available: true,
      image: '🍗', 
      description: 'Pollo crujiente estilo broaster',
      options: {
        guarnicion: {
          label: 'Guarnición',
          choices: [
            { name: 'Arroz', available: true },
            { name: 'Fideo', available: true },
            { name: 'Mixto', available: true }
          ],
          required: true,
          multiple: false
        },
        presa: {
          label: 'Presa de pollo',
          choices: [
            { name: 'Ala', available: true },
            { name: 'Pierna', available: true },
            { name: 'Entrepierna', available: true },
            { name: 'Pecho', available: true }
          ],
          required: true,
          multiple: true,
          max: 2,
          note: 'Elige 2 presas. Si no hay disponibilidad, se reemplaza por otra.'
        }
      }
    },
    { 
      id: 2, 
      name: 'Milanesa de Pollo', 
      price: 12, 
      available: true,
      image: '🍖', 
      description: 'Milanesa jugosa con guarnición',
      options: {
        guarnicion: {
          label: 'Guarnición',
          choices: [
            { name: 'Arroz', available: true },
            { name: 'Fideo', available: true },
            { name: 'Mixto', available: true }
          ],
          required: true,
          multiple: false
        }
      }
    },
    { 
      id: 3, 
      name: 'Silpancho', 
      price: 12,
      available: true,
      image: '🍽️', 
      description: 'Plato típico paceño',
      options: {
        guarnicion: {
          label: 'Guarnición',
          choices: [
            { name: 'Arroz', available: true },
            { name: 'Fideo', available: true },
            { name: 'Mixto', available: true }
          ],
          required: true,
          multiple: false
        }
      }
    },
    { 
      id: 4, 
      name: 'Chuleta de Res', 
      price: 15,
      available: true,
      image: '🥩', 
      description: 'Chuleta de res a la plancha',
      options: {
        guarnicion: {
          label: 'Guarnición',
          choices: [
            { name: 'Arroz', available: true },
            { name: 'Fideo', available: true },
            { name: 'Mixto', available: true }
          ],
          required: true,
          multiple: false
        }
      }
    },
    { 
      id: 5, 
      name: 'Salchiarroz', 
      price: 12,
      available: true,
      image: '🌭', 
      description: 'Salchichas con arroz',
      options: null
    }
  ];

  // Cargar menú al iniciar y cada 5 minutos
  useEffect(() => {
    fetchMenuFromSheet();
    const interval = setInterval(fetchMenuFromSheet, 5 * 60 * 1000); // 5 minutos
    return () => clearInterval(interval);
  }, []);

  // Verificar horario
  useEffect(() => {
    const checkSchedule = () => {
      const now = new Date();
      const hour = now.getHours();
      setIsOpen(hour >= restaurantConfig.openHour && hour < restaurantConfig.closeHour);
    };
    checkSchedule();
    const interval = setInterval(checkSchedule, 60000);
    return () => clearInterval(interval);
  }, []);

  // Generar número de pedido único
  const generateOrderNumber = () => {
    const now = new Date();
    const year = String(now.getFullYear()).slice(2);
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const random = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
    return `${year}${month}${day}-${hours}${minutes}-${random}`;
  };

  const handleAddClick = (item) => {
    if (!item.available) {
      alert('⚠️ Lo sentimos, este plato no está disponible en este momento.');
      return;
    }
    
    if (item.options) {
      setSelectedItem({...item, selectedOptions: {}, quantity: 1});
      setShowOptionsModal(true);
    } else {
      addToCart({...item, selectedOptions: null, quantity: 1});
    }
  };

  const handleOptionChange = (optionKey, value) => {
    const option = selectedItem.options[optionKey];
    const choice = option.choices.find(c => c.name === value);
    
    if (!choice.available) {
      alert(`⚠️ Lo sentimos, ${value} no está disponible en este momento.\nPor favor elige otra opción.`);
      return;
    }
    
    setSelectedItem(prev => {
      let newSelected = {...prev.selectedOptions};
      
      if (option.multiple) {
        const current = newSelected[optionKey] || [];
        if (current.includes(value)) {
          newSelected[optionKey] = current.filter(v => v !== value);
        } else {
          if (option.max && current.length >= option.max) {
            alert(`Solo puedes elegir ${option.max} opciones`);
            return prev;
          }
          newSelected[optionKey] = [...current, value];
        }
      } else {
        newSelected[optionKey] = value;
      }
      
      return {...prev, selectedOptions: newSelected};
    });
  };

  const validateOptions = () => {
    if (!selectedItem.options) return true;
    
    for (const [key, option] of Object.entries(selectedItem.options)) {
      if (option.required) {
        const selected = selectedItem.selectedOptions[key];
        if (!selected || (Array.isArray(selected) && selected.length === 0)) {
          alert(`Por favor selecciona ${option.label}`);
          return false;
        }
        if (option.multiple && option.max && selected.length !== option.max) {
          alert(`Debes elegir exactamente ${option.max} opciones en ${option.label}`);
          return false;
        }
      }
    }
    return true;
  };

  const confirmAddToCart = () => {
    if (!validateOptions()) return;
    
    addToCart(selectedItem);
    setShowOptionsModal(false);
    setSelectedItem(null);
  };

  const addToCart = (item) => {
    const existing = cart.find(i => 
      i.id === item.id && 
      JSON.stringify(i.selectedOptions) === JSON.stringify(item.selectedOptions)
    );
    
    if (existing) {
      setCart(cart.map(i => 
        i.id === item.id && JSON.stringify(i.selectedOptions) === JSON.stringify(item.selectedOptions)
          ? {...i, quantity: i.quantity + item.quantity}
          : i
      ));
    } else {
      setCart([...cart, item]);
    }
  };

  const updateQuantity = (index, delta) => {
    setCart(cart.map((item, i) => {
      if (i === index) {
        const newQty = item.quantity + delta;
        return newQty > 0 ? {...item, quantity: newQty} : item;
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const removeFromCart = (index) => {
    setCart(cart.filter((_, i) => i !== index));
  };

  const clearCart = () => {
    if (window.confirm('¿Seguro que quieres vaciar todo el carrito?')) {
      setCart([]);
    }
  };

  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const formatOptionsForDisplay = (item) => {
    if (!item.selectedOptions) return null;
    const parts = [];
    for (const [key, value] of Object.entries(item.selectedOptions)) {
      const option = item.options[key];
      if (Array.isArray(value)) {
        parts.push(`${option.label}: ${value.join(', ')}`);
      } else {
        parts.push(`${option.label}: ${value}`);
      }
    }
    return parts.join(' | ');
  };

  const handleSubmitOrder = () => {
    if (!customerName || !customerPhone) {
      alert('Por favor completa tu nombre y celular');
      return;
    }

    if (cart.length === 0) {
      alert('Tu carrito está vacío');
      return;
    }

    const orderNumber = generateOrderNumber();
    
    let orderDetailsText = '';
    cart.forEach(item => {
      orderDetailsText += `• ${item.quantity}x ${item.name} - Bs.${item.price * item.quantity}\n`;
      if (item.selectedOptions) {
        for (const [key, value] of Object.entries(item.selectedOptions)) {
          const option = item.options[key];
          if (Array.isArray(value)) {
            orderDetailsText += `  └ ${option.label}: ${value.join(', ')}\n`;
          } else {
            orderDetailsText += `  └ ${option.label}: ${value}\n`;
          }
        }
      }
      orderDetailsText += '\n';
    });

    const pickupTime = new Date(Date.now() + 20 * 60000);
    const timeStr = pickupTime.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });

    const paymentText = paymentMethod === 'qr' ? 'Pago con QR' : 'Pago en efectivo al recoger';

    let fullMessage = `🔔 *NUEVO PEDIDO #${orderNumber}*\n\n`;
    fullMessage += `👤 Cliente: ${customerName}\n`;
    fullMessage += `📱 Celular: ${customerPhone}\n\n`;
    fullMessage += `📋 *Pedido:*\n${orderDetailsText}`;

    if (customerNotes.trim()) {
      fullMessage += `✏️ *Nota:* ${customerNotes}\n\n`;
    }

    fullMessage += `💰 *Total: Bs.${total}*\n`;
    fullMessage += `💳 ${paymentText}\n\n`;
    fullMessage += `⏰ Hora estimada de recojo: ${timeStr}`;

    const encodedMessage = encodeURIComponent(fullMessage);

    window.open(`https://wa.me/${restaurantConfig.whatsapp}?text=${encodedMessage}`, '_blank');

    alert(`✅ ¡Pedido enviado!\n\nNúmero de pedido: #${orderNumber}\n\nTu pedido estará listo aproximadamente a las ${timeStr}\n\nRecibirás confirmación por WhatsApp.`);

    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerNotes('');
    setShowCheckout(false);
  };

  // Modal de opciones
  if (showOptionsModal && selectedItem) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
          <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
            <h3 className="text-xl font-bold text-gray-800">{selectedItem.name}</h3>
            <button onClick={() => setShowOptionsModal(false)} className="text-gray-500 hover:text-gray-700">
              <X size={24} />
            </button>
          </div>
          
          <div className="p-6 space-y-6">
            {Object.entries(selectedItem.options).map(([key, option]) => (
              <div key={key}>
                <label className="block text-sm font-bold mb-3 text-gray-800">
                  {option.label} {option.required && <span className="text-red-500">*</span>}
                  {option.multiple && option.max && <span className="text-gray-600 text-xs ml-2">(elige {option.max})</span>}
                </label>
                
                <div className="space-y-2">
                  {option.choices.map(choice => (
                    <label 
                      key={choice.name} 
                      className={`flex items-center p-3 border-2 rounded-lg cursor-pointer transition-colors ${
                        choice.available 
                          ? 'hover:bg-gray-50' 
                          : 'bg-gray-100 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <input
                        type={option.multiple ? "checkbox" : "radio"}
                        name={key}
                        value={choice.name}
                        disabled={!choice.available}
                        checked={
                          option.multiple
                            ? (selectedItem.selectedOptions[key] || []).includes(choice.name)
                            : selectedItem.selectedOptions[key] === choice.name
                        }
                        onChange={() => handleOptionChange(key, choice.name)}
                        className="mr-3"
                      />
                      <span className="font-medium flex-1">{choice.name}</span>
                      {!choice.available && <span className="text-xs text-red-600 font-semibold">No disponible</span>}
                    </label>
                  ))}
                </div>
                
                {option.note && (
                  <p className="text-xs text-gray-600 mt-2 bg-blue-50 p-2 rounded">
                    ℹ️ {option.note}
                  </p>
                )}
              </div>
            ))}

            <div>
              <label className="block text-sm font-bold mb-2 text-gray-800">Cantidad</label>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSelectedItem(prev => ({...prev, quantity: Math.max(1, prev.quantity - 1)}))}
                  className="bg-gray-200 hover:bg-gray-300 rounded-lg p-2"
                >
                  <Minus size={20} />
                </button>
                <span className="text-xl font-bold w-12 text-center">{selectedItem.quantity}</span>
                <button
                  onClick={() => setSelectedItem(prev => ({...prev, quantity: prev.quantity + 1}))}
                  className="bg-gray-200 hover:bg-gray-300 rounded-lg p-2"
                >
                  <Plus size={20} />
                </button>
              </div>
            </div>

            <button
              onClick={confirmAddToCart}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 rounded-lg font-bold text-lg hover:from-green-600 hover:to-emerald-700 transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              ✓ Agregar al carrito - Bs.{selectedItem.price * selectedItem.quantity}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Página de checkout
  if (showCheckout) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50">
        <div className="max-w-2xl mx-auto p-4">
          <div className="bg-white rounded-lg shadow-lg p-6 mb-4">
            <button 
              onClick={() => setShowCheckout(false)}
              className="text-orange-600 mb-4 flex items-center gap-2 hover:text-orange-700"
            >
              ← Volver al menú
            </button>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Confirmar Pedido</h2>

            <div className="space-y-3 mb-6">
              {cart.map((item, index) => (
                <div key={index} className="p-3 bg-gray-50 rounded">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="font-semibold">{item.quantity}x {item.name}</p>
                      {item.selectedOptions && (
                        <p className="text-sm text-gray-600 mt-1">{formatOptionsForDisplay(item)}</p>
                      )}
                    </div>
                    <p className="font-bold text-orange-600 ml-3">Bs.{item.price * item.quantity}</p>
                  </div>
                </div>
              ))}
              <div className="border-t pt-3 flex justify-between items-center">
                <p className="text-xl font-bold">Total:</p>
                <p className="text-2xl font-bold text-orange-600">Bs.{total}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700">Tu Nombre: *</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ej: Juan Pérez"
                  className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700">Tu Celular: *</label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Ej: 78912345"
                  className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700">Notas adicionales: (opcional)</label>
                <textarea
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Ej: Bien cocido, para llevar en 30 minutos..."
                  rows="3"
                  className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-orange-500 focus:outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700">Forma de pago:</label>
                <div className="space-y-2">
                  <label className="flex items-center p-3 border-2 border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="radio"
                      name="payment"
                      value="efectivo"
                      checked={paymentMethod === 'efectivo'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="mr-3"
                    />
                    <span>💵 Pagar en efectivo al recoger</span>
                  </label>
                  <label className="flex items-center p-3 border-2 border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="radio"
                      name="payment"
                      value="qr"
                      checked={paymentMethod === 'qr'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="mr-3"
                    />
                    <span>📱 Pagar con QR (Te enviaremos el código)</span>
                  </label>
                </div>
              </div>

              <button
                onClick={handleSubmitOrder}
                className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white py-4 rounded-lg font-bold text-lg hover:from-orange-600 hover:to-red-600 transition-all shadow-lg"
              >
                ✓ Confirmar Pedido
              </button>

              <p className="text-center text-sm text-gray-600">
                ⏰ Tu pedido estará listo en aproximadamente 20 minutos
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Pantalla de carga
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="animate-spin mx-auto mb-4" size={48} color="#ea580c" />
          <p className="text-gray-600 text-lg">Cargando menú...</p>
        </div>
      </div>
    );
  }

  // Página principal
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-600 to-red-600 text-white shadow-xl">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="text-center">
            <div className="flex items-center justify-center gap-3 mb-2">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-4xl">
                🍽️
              </div>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-2">{restaurantConfig.name}</h1>
            <p className="text-orange-100 text-lg">{restaurantConfig.tagline}</p>
            
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              {isOpen ? (
                <span className="inline-flex items-center gap-2 bg-green-500 text-white px-4 py-2 rounded-full font-semibold">
                  ✅ Abierto ahora
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-full font-semibold">
                  ⚠️ Cerrado - Abrimos a las {restaurantConfig.openHour}:00
                </span>
              )}
              {lastUpdate && (
                <button
                  onClick={fetchMenuFromSheet}
                  className="inline-flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full font-semibold hover:bg-white/30 transition-colors"
                  title="Actualizar menú"
                >
                  <RefreshCw size={16} />
                  <span className="text-xs">Actualizado {lastUpdate.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}</span>
                </button>
              )}
            </div>
          </div>
          
          <div className="mt-6 flex flex-wrap justify-center gap-4 text-sm">
            <div className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full">
              <Clock size={16} />
              <span>{restaurantConfig.schedule}</span>
            </div>
            <div className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full">
              <MapPin size={16} />
              <span>{restaurantConfig.address}</span>
            </div>
            <a 
              href={`tel:+${restaurantConfig.whatsapp}`}
              className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full hover:bg-white/30 transition-colors"
            >
              <Phone size={16} />
              <span>{restaurantConfig.phone}</span>
            </a>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href={restaurantConfig.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 bg-white text-orange-600 px-5 py-2 rounded-full font-semibold hover:bg-orange-50 transition-colors"
            >
              <MapPin size={18} />
              Ver ubicación
              <ExternalLink size={14} />
            </a>
            <a
              href={`tel:+${restaurantConfig.whatsapp}`}
              className="flex items-center gap-2 bg-white text-orange-600 px-5 py-2 rounded-full font-semibold hover:bg-orange-50 transition-colors"
            >
              <Phone size={18} />
              Llamar ahora
            </a>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-6 text-center">📋 Nuestro Menú</h2>
        
        {/* Menu Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {menu.map(item => (
            <div key={item.id} className={`bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow ${!item.available ? 'opacity-75' : ''}`}>
              <div className="bg-gradient-to-br from-orange-100 to-red-100 p-8 flex items-center justify-center relative">
                <span className="text-7xl">{item.image}</span>
                {!item.available && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <span className="bg-red-600 text-white px-4 py-2 rounded-full font-bold text-sm">
                      🔴 AGOTADO
                    </span>
                  </div>
                )}
              </div>
              <div className="p-5">
                <h3 className="text-xl font-bold text-gray-800 mb-1">{item.name}</h3>
                <p className="text-gray-600 text-sm mb-3">{item.description}</p>
                <div className="flex justify-between items-center">
                  <span className="text-2xl font-bold text-orange-600">Bs.{item.price}</span>
                  <button
                    onClick={() => handleAddClick(item)}
                    disabled={!isOpen || !item.available}
                    className={`${
                      isOpen && item.available
                        ? 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 transform hover:scale-105' 
                        : 'bg-gray-400 cursor-not-allowed'
                    } text-white px-5 py-2 rounded-lg font-semibold transition-all shadow-md hover:shadow-lg`}
                  >
                    {item.available ? 'Agregar' : 'No disponible'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Floating Cart Button */}
      {cart.length > 0 && (
        <div className="fixed bottom-6 right-6 z-50">
          <button
            onClick={() => setShowCheckout(true)}
            className="bg-gradient-to-r from-orange-600 to-red-600 text-white px-6 py-4 rounded-full shadow-2xl hover:shadow-3xl transition-all flex items-center gap-3 font-bold text-lg"
          >
            <ShoppingCart size={24} />
            <span>Ver Pedido ({cartCount})</span>
            <span className="bg-white text-orange-600 px-3 py-1 rounded-full">Bs.{total}</span>
          </button>
        </div>
      )}

      {/* Mini Cart Preview */}
      {cart.length > 0 && (
        <div className="fixed bottom-28 right-6 bg-white rounded-lg shadow-xl p-4 max-w-xs z-40">
          <h3 className="font-bold text-gray-800 mb-3 flex items-center justify-between">
            <span>Tu pedido:</span>
            <button
              onClick={clearCart}
              className="text-red-500 text-sm hover:text-red-600"
            >
              Limpiar
            </button>
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {cart.map((item, index) => (
              <div key={index} className="flex items-center justify-between text-sm bg-gray-50 p-2 rounded">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span>{item.image}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{item.name}</p>
                    {item.selectedOptions && (
                      <p className="text-xs text-gray-600 truncate">{formatOptionsForDisplay(item)}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-2">
                  <button
                    onClick={() => updateQuantity(index, -1)}
                    className="bg-gray-200 hover:bg-gray-300 rounded p-1"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="font-bold w-6 text-center">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(index, 1)}
                    className="bg-gray-200 hover:bg-gray-300 rounded p-1"
                  >
                    <Plus size={14} />
                  </button>
                  <button
                    onClick={() => removeFromCart(index)}
                    className="text-red-500 hover:text-red-600 ml-1"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="bg-gray-800 text-white py-8 mt-12">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-4">
            <p className="text-gray-400 text-sm mb-2">
              ⚡ Pedidos rápidos sin esperas | 📱 Sistema de pedidos online
            </p>
            <div className="flex flex-wrap justify-center gap-4 text-sm">
              <a href={restaurantConfig.mapUrl} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-white flex items-center gap-1">
                <MapPin size={14} />
                {restaurantConfig.address}
              </a>
              <a href={`tel:+${restaurantConfig.whatsapp}`} className="text-gray-400 hover:text-white flex items-center gap-1">
                <Phone size={14} />
                {restaurantConfig.phone}
              </a>
            </div>
          </div>
          <div className="border-t border-gray-700 pt-4 text-center">
            <p className="text-gray-500 text-xs mb-2">
              Powered by <span className="text-orange-400 font-semibold">Tu Pedido Bolivia</span>
            </p>
            <p className="text-gray-600 text-xs">
              💼 ¿Quieres este sistema para tu restaurante? 
              <a href="https://wa.me/591XXXXXXXX" className="text-orange-400 hover:text-orange-300 ml-1">
                Contáctanos por WhatsApp
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;