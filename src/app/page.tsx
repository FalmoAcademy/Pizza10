'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface Ingredient {
  emoji: string
  name: string
  color: string
}

interface OrderItem {
  ingredient: string
  quantity: number
}

interface PlacedIngredient {
  emoji: string
  x: number
  y: number
  id: string
}

export default function PizzaGame() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([
    { emoji: '🍅', name: 'tomate', color: 'bg-red-400' },
    { emoji: '🧀', name: 'queso', color: 'bg-yellow-300' },
    { emoji: '🍄', name: 'champiñón', color: 'bg-orange-300' },
    { emoji: '🌶️', name: 'chile', color: 'bg-red-500' },
    { emoji: '🫑', name: 'pimiento', color: 'bg-green-400' },
    { emoji: '🥓', name: 'tocino', color: 'bg-pink-400' },
    { emoji: '🍗', name: 'pollo', color: 'bg-orange-400' },
    { emoji: '🌿', name: 'albahaca', color: 'bg-green-500' },
    { emoji: '🧄', name: 'ajo', color: 'bg-gray-300' },
    { emoji: '🍤', name: 'camarón', color: 'bg-pink-300' }
  ])

  const [currentOrder, setCurrentOrder] = useState<OrderItem[]>([])
  const [placedIngredients, setPlacedIngredients] = useState<PlacedIngredient[]>([])
  const [ingredientCount, setIngredientCount] = useState(0)
  const [isSuccess, setIsSuccess] = useState(false)
  const [isError, setIsError] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [isDragging, setIsDragging] = useState(false)
  const [dragIngredient, setDragIngredient] = useState<string | null>(null)
  const [showInstructions, setShowInstructions] = useState(false)
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy')
  const [showCelebration, setShowCelebration] = useState(false)
  const [celebrationParticles, setCelebrationParticles] = useState<Array<{id: string, emoji: string, x: number, y: number}>>([])

  const pizzaRef = useRef<HTMLDivElement>(null)
  const audioContextRef = useRef<AudioContext | null>(null)

  const maxIngredients = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 10

  // Inicializar contexto de audio
  const initAudio = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)()
    }
  }

  // Reproducir sonido
  const playSound = (frequency: number, duration: number) => {
    if (!audioContextRef.current) return
    
    const oscillator = audioContextRef.current.createOscillator()
    const gainNode = audioContextRef.current.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(audioContextRef.current.destination)
    
    oscillator.type = 'sine'
    oscillator.frequency.value = frequency
    
    gainNode.gain.setValueAtTime(0.3, audioContextRef.current.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContextRef.current.currentTime + duration)
    
    oscillator.start(audioContextRef.current.currentTime)
    oscillator.stop(audioContextRef.current.currentTime + duration)
  }

  // Síntesis de voz
  const speak = (text: string) => {
    if (!voiceEnabled) return
    
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'es-ES'
    utterance.rate = 0.9
    utterance.pitch = 1.2
    utterance.volume = 0.8
    window.speechSynthesis.speak(utterance)
  }

  // Generar pedido aleatorio
  const generateOrder = () => {
    const shuffled = [...ingredients].sort(() => 0.5 - Math.random())
    let numTypes: number
    
    switch (difficulty) {
      case 'easy':
        numTypes = 2 // Solo 2 tipos de ingredientes
        break
      case 'medium':
        numTypes = Math.floor(Math.random() * 2) + 3 // 3-4 tipos
        break
      case 'hard':
        numTypes = Math.floor(Math.random() * 3) + 3 // 3-5 tipos
        break
      default:
        numTypes = 3
    }
    
    const selected = shuffled.slice(0, numTypes)
    
    let remaining = maxIngredients
    const order: OrderItem[] = []
    
    // Mínimo 1 de cada tipo
    selected.forEach(ingredient => {
      order.push({ ingredient: ingredient.emoji, quantity: 1 })
      remaining--
    })
    
    // Distribuir el resto
    while (remaining > 0) {
      const randomIndex = Math.floor(Math.random() * order.length)
      const maxPerIngredient = difficulty === 'easy' ? 3 : difficulty === 'medium' ? 4 : 5
      if (order[randomIndex].quantity < maxPerIngredient) {
        order[randomIndex].quantity++
        remaining--
      }
    }
    
    setCurrentOrder(order)
  }

  // Generar ingredientes en la charola
  const generateTrayIngredients = () => {
    const trayIngredients: string[] = []
    
    // Añadir ingredientes del pedido
    currentOrder.forEach(item => {
      for (let i = 0; i < item.quantity; i++) {
        trayIngredients.push(item.ingredient)
      }
    })
    
    // Añadir extras
    while (trayIngredients.length < maxIngredients + 8) {
      const random = ingredients[Math.floor(Math.random() * ingredients.length)]
      trayIngredients.push(random.emoji)
    }
    
    return trayIngredients.sort(() => 0.5 - Math.random())
  }

  const trayIngredients = generateTrayIngredients()

  // Verificar si un ingrediente es válido
  const isValidIngredient = (emoji: string) => {
    const orderItem = currentOrder.find(item => item.ingredient === emoji)
    if (!orderItem) return false
    
    const placedCount = placedIngredients.filter(p => p.emoji === emoji).length
    return placedCount < orderItem.quantity
  }

  // Colocar ingrediente en la pizza
  const placeIngredient = (emoji: string, x: number, y: number) => {
    if (!isValidIngredient(emoji) || ingredientCount >= maxIngredients) {
      setIsError(true)
      playSound(220, 0.3)
      speak('¡Ups! Ese no va aquí')
      setTimeout(() => setIsError(false), 1000)
      return
    }

    const newIngredient: PlacedIngredient = {
      emoji,
      x,
      y,
      id: Math.random().toString(36).substr(2, 9)
    }

    setPlacedIngredients(prev => [...prev, newIngredient])
    setIngredientCount(prev => prev + 1)
    
    playSound(523.25, 0.1)
    speak(ingredientCount + 1)

    // Verificar si se completó
    if (ingredientCount + 1 === maxIngredients) {
      const isComplete = currentOrder.every(item => {
        const placedCount = placedIngredients.filter(p => p.emoji === item.ingredient).length
        const newPlacedCount = placedCount + (emoji === item.ingredient ? 1 : 0)
        return newPlacedCount === item.quantity
      })

      if (isComplete) {
        setIsSuccess(true)
        playSuccessSound()
        createCelebration()
        speak('¡Felicidades! ¡Completaste la pizza!')
      }
    }
  }

  const playSuccessSound = () => {
    setTimeout(() => playSound(523.25, 0.2), 0)
    setTimeout(() => playSound(659.25, 0.2), 200)
    setTimeout(() => playSound(783.99, 0.3), 400)
  }

  // Crear celebración con partículas
  const createCelebration = () => {
    const particles = []
    const emojis = ['🎉', '⭐', '✨', '🌟', '💫', '🎊', '🎈', '🎁']
    
    for (let i = 0; i < 20; i++) {
      particles.push({
        id: Math.random().toString(36).substr(2, 9),
        emoji: emojis[Math.floor(Math.random() * emojis.length)],
        x: Math.random() * 100,
        y: Math.random() * 100
      })
    }
    
    setCelebrationParticles(particles)
    setShowCelebration(true)
    
    setTimeout(() => {
      setShowCelebration(false)
      setCelebrationParticles([])
    }, 3000)
  }

  // Manejar drag and drop
  const handleDragStart = (e: React.DragEvent, emoji: string) => {
    initAudio()
    setIsDragging(true)
    setDragIngredient(emoji)
    
    // Establecer el emoji como datos de transferencia
    e.dataTransfer.setData('text/plain', emoji)
    
    // Crear una imagen personalizada para el arrastre (opcional)
    const dragImage = document.createElement('div')
    dragImage.textContent = emoji
    dragImage.style.position = 'absolute'
    dragImage.style.fontSize = '2rem'
    dragImage.style.pointerEvents = 'none'
    dragImage.style.zIndex = '1000'
    dragImage.style.opacity = '0.8'
    document.body.appendChild(dragImage)
    
    // Establecer la imagen de arrastre personalizada
    e.dataTransfer.setDragImage(dragImage, 25, 25)
    
    // Eliminar la imagen después de un corto tiempo
    setTimeout(() => {
      document.body.removeChild(dragImage)
    }, 0)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    if (!dragIngredient || !pizzaRef.current) return

    const rect = pizzaRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    placeIngredient(dragIngredient, x, y)
    setIsDragging(false)
    setDragIngredient(null)
  }

  // Manejar toque en dispositivos móviles
  const handleTouchStart = (e: React.TouchEvent, emoji: string) => {
    initAudio()
    setIsDragging(true)
    setDragIngredient(emoji)
  }

  const handlePizzaTouch = (e: React.TouchEvent) => {
    if (!isDragging || !dragIngredient || !pizzaRef.current) return

    const touch = e.touches[0]
    const rect = pizzaRef.current.getBoundingClientRect()
    const x = touch.clientX - rect.left
    const y = touch.clientY - rect.top

    placeIngredient(dragIngredient, x, y)
    setIsDragging(false)
    setDragIngredient(null)
  }

  // Reiniciar juego
  const resetGame = () => {
    setPlacedIngredients([])
    setIngredientCount(0)
    setIsSuccess(false)
    setIsError(false)
    setShowCelebration(false)
    setCelebrationParticles([])
    generateOrder()
    speak('¡Nuevo pedido! Prepara la pizza')
  }

  // Toggle voz
  const toggleVoice = () => {
    setVoiceEnabled(!voiceEnabled)
    speak(voiceEnabled ? 'Voz desactivada' : 'Voz activada')
  }

  // Cambiar dificultad y reiniciar juego
  const changeDifficulty = (newDifficulty: 'easy' | 'medium' | 'hard') => {
    setDifficulty(newDifficulty)
    setPlacedIngredients([])
    setIngredientCount(0)
    setIsSuccess(false)
    setIsError(false)
    setShowCelebration(false)
    setCelebrationParticles([])
    generateOrder()
    
    const difficultyMessages = {
      easy: 'Fácil',
      medium: 'Medio',
      hard: 'Difícil'
    }
    speak(`Dificultad ${difficultyMessages[newDifficulty]}`)
  }

  // Mostrar instrucciones
  const showGameInstructions = () => {
    setShowInstructions(true)
    speak('¡Hola! Arrastra los ingredientes a la pizza. Sigue el pedido y cuenta hasta diez')
  }

  // Inicializar juego
  useEffect(() => {
    generateOrder()
    setTimeout(() => {
      speak('¡Hola! Bienvenido al juego de la pizza')
    }, 1000)
  }, [])

  // Renderizar contador visual con puntos
  const renderVisualCounter = () => {
    return (
      <div className="flex gap-1">
        {Array.from({ length: maxIngredients }).map((_, i) => (
          <div
            key={i}
            className={`w-6 h-6 rounded-full border-2 transition-all duration-300 ${
              i < ingredientCount 
                ? 'bg-yellow-400 border-yellow-500 counter-dot animate-bounce' 
                : 'bg-gray-200 border-gray-300'
            }`}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-100 to-yellow-100 p-4">
      {/* Logo de la escuela */}
      <div className="fixed top-4 left-4 z-50">
        <img 
          src="/logo-escuela.png" 
          alt="Logo de la escuela" 
          className="h-12 md:h-16 object-contain drop-shadow-lg"
        />
      </div>

      {/* Botones de control */}
      <div className="fixed top-4 right-4 flex flex-col gap-2 z-50">
        <Button
          size="sm"
          variant="outline"
          className="w-12 h-12 rounded-full bg-white shadow-lg"
          onClick={showGameInstructions}
        >
          ❓
        </Button>
        <Button
          size="sm"
          variant="outline"
          className={`w-12 h-12 rounded-full shadow-lg ${
            voiceEnabled ? 'bg-blue-500 text-white' : 'bg-gray-300'
          }`}
          onClick={toggleVoice}
        >
          {voiceEnabled ? '🔊' : '🔇'}
        </Button>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Título */}
        <div className="text-center mb-6">
          <h1 className="text-4xl md:text-5xl font-bold text-orange-600 mb-2 font-pacifico">
            🍕 ¡A Cocinar la Pizza!
          </h1>
          <div className="text-lg text-orange-700 flex items-center justify-center gap-2 mb-4 font-fredoka">
            <span>Arrastra y cuenta hasta el {maxIngredients}</span>
          </div>
          
          {/* Selector de dificultad */}
          <div className="flex justify-center gap-2 mb-4">
            <Button
              variant={difficulty === 'easy' ? 'default' : 'outline'}
              size="sm"
              onClick={() => changeDifficulty('easy')}
              className={`rounded-full ${
                difficulty === 'easy' 
                  ? 'bg-green-500 hover:bg-green-600 text-white' 
                  : 'bg-white text-green-600 border-green-500'
              }`}
            >
              🌟 Fácil
            </Button>
            <Button
              variant={difficulty === 'medium' ? 'default' : 'outline'}
              size="sm"
              onClick={() => changeDifficulty('medium')}
              className={`rounded-full ${
                difficulty === 'medium' 
                  ? 'bg-yellow-500 hover:bg-yellow-600 text-white' 
                  : 'bg-white text-yellow-600 border-yellow-500'
              }`}
            >
              🌟🌟 Medio
            </Button>
            <Button
              variant={difficulty === 'hard' ? 'default' : 'outline'}
              size="sm"
              onClick={() => changeDifficulty('hard')}
              className={`rounded-full ${
                difficulty === 'hard' 
                  ? 'bg-red-500 hover:bg-red-600 text-white' 
                  : 'bg-white text-red-600 border-red-500'
              }`}
            >
              🌟🌟🌟 Difícil
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Columna izquierda - Pizza */}
          <div className="flex flex-col items-center">
            {/* Contador visual */}
            <Card className="w-full max-w-sm mb-4">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-semibold text-gray-700">Ingredientes:</span>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-orange-600">
                      {ingredientCount}
                    </span>
                    <span className="text-gray-500">/</span>
                    <span className="text-gray-500">{maxIngredients}</span>
                  </div>
                </div>
                <div className="mt-2 flex justify-center">
                  {renderVisualCounter()}
                </div>
              </CardContent>
            </Card>

            {/* Área de la pizza */}
            <div className="relative">
              <div
                ref={pizzaRef}
                className={`w-64 h-64 md:w-80 md:h-80 bg-yellow-200 rounded-full border-8 border-yellow-600 relative overflow-hidden shadow-2xl transition-all duration-500 ${
                  isSuccess ? 'animate-glow scale-105' : ''
                }`}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onTouchMove={handlePizzaTouch}
              >
                {/* Base de la pizza */}
                <div className="absolute inset-4 bg-yellow-300 rounded-full" />
                <div className="absolute inset-6 bg-red-400 rounded-full opacity-70" />
                
                {/* Ingredientes colocados */}
                {placedIngredients.map((ingredient) => (
                  <div
                    key={ingredient.id}
                    className="absolute text-3xl md:text-4xl cursor-pointer transition-all hover:scale-110 ingredient-drop"
                    style={{
                      left: ingredient.x - 20,
                      top: ingredient.y - 20,
                    }}
                  >
                    {ingredient.emoji}
                  </div>
                ))}

                {/* Efectos de éxito */}
                {isSuccess && (
                  <div className="absolute inset-0 flex items-center justify-center bg-yellow-300 bg-opacity-90 rounded-full animate-pulse celebrate">
                    <div className="text-6xl animate-bounce">🎉</div>
                  </div>
                )}

                {/* Efectos de error */}
                {isError && (
                  <div className="absolute inset-0 flex items-center justify-center bg-red-300 bg-opacity-70 rounded-full animate-shake">
                    <div className="text-4xl">❌</div>
                  </div>
                )}
              </div>

              {/* Mensajes */}
              {isSuccess && (
                <div className="absolute -bottom-16 left-1/2 transform -translate-x-1/2 bg-yellow-400 px-6 py-3 rounded-full shadow-lg animate-bounce">
                  <span className="text-2xl font-bold text-white">¡Pizza Lista! 🎉</span>
                </div>
              )}
            </div>

            {/* Botón de reinicio */}
            <Button
              className="mt-20 bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-8 rounded-full text-lg shadow-lg"
              onClick={resetGame}
            >
              🔄 Nueva Pizza
            </Button>
          </div>

          {/* Columna derecha - Pedido e ingredientes */}
          <div className="space-y-6">
            {/* Pedido */}
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4">
                <h2 className="text-2xl font-bold text-blue-700 mb-4 text-center flex items-center justify-center gap-2">
                  📋 Pedido
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  {currentOrder.map((item, index) => {
                    const placedCount = placedIngredients.filter(p => p.emoji === item.ingredient).length
                    const isComplete = placedCount === item.quantity
                    
                    return (
                      <div
                        key={index}
                        className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                          isComplete 
                            ? 'bg-green-100 border-2 border-green-300' 
                            : 'bg-white border-2 border-blue-200'
                        }`}
                      >
                        <span className="text-3xl">{item.ingredient}</span>
                        <div className="flex-1">
                          <div className="flex gap-1 mb-1">
                            {Array.from({ length: item.quantity }).map((_, i) => (
                              <div
                                key={i}
                                className={`w-4 h-4 rounded-full ${
                                  i < placedCount 
                                    ? 'bg-green-500' 
                                    : 'bg-gray-300'
                                }`}
                              />
                            ))}
                          </div>
                          <div className="text-sm text-gray-600">
                            {placedCount}/{item.quantity}
                          </div>
                        </div>
                        {isComplete && <span className="text-green-500 text-xl">✓</span>}
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Charola de ingredientes */}
            <Card className="bg-green-50 border-green-200">
              <CardContent className="p-4">
                <h2 className="text-2xl font-bold text-green-700 mb-4 text-center flex items-center justify-center gap-2">
                  🥗 Ingredientes
                </h2>
                <div className="grid grid-cols-5 gap-3 max-h-64 overflow-y-auto p-2">
                  {trayIngredients.map((ingredient, index) => (
                    <div
                      key={index}
                      draggable
                      onDragStart={(e) => handleDragStart(e, ingredient)}
                      onTouchStart={(e) => handleTouchStart(e, ingredient)}
                      className={`w-12 h-12 md:w-14 md:h-14 bg-white rounded-full flex items-center justify-center text-2xl md:text-3xl cursor-grab hover:scale-110 transition-all duration-200 shadow-md border-2 border-gray-200 pizza-ingredient ${
                        isDragging && dragIngredient === ingredient 
                          ? 'opacity-50 scale-95' 
                          : ''
                      }`}
                    >
                      {ingredient}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Modal de instrucciones */}
      {showInstructions && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-md w-full">
            <CardContent className="p-6">
              <h3 className="text-2xl font-bold text-orange-600 mb-4 text-center font-pacifico">
                ¿Cómo jugar?
              </h3>
              <div className="space-y-4 text-gray-700">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">1️⃣</span>
                  <p>Mira el pedido para saber qué ingredientes necesita la pizza</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-2xl">2️⃣</span>
                  <p>Arrastra los ingredientes de la charola verde a la pizza</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-2xl">3️⃣</span>
                  <p>Cuenta hasta 10 mientras colocas los ingredientes</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-2xl">4️⃣</span>
                  <p>¡Completa el pedido correctamente para ganar!</p>
                </div>
              </div>
              <Button
                className="w-full mt-6 bg-orange-500 hover:bg-orange-600"
                onClick={() => setShowInstructions(false)}
              >
                ¡Entendido!
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Partículas de celebración */}
      {showCelebration && (
        <div className="fixed inset-0 pointer-events-none z-50">
          {celebrationParticles.map((particle) => (
            <div
              key={particle.id}
              className="absolute text-4xl animate-confetti"
              style={{
                left: `${particle.x}%`,
                top: `${particle.y}%`,
                animationDelay: `${Math.random() * 0.5}s`
              }}
            >
              {particle.emoji}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}