import { useState, useEffect } from 'react'
import { Mic, Play, Square, Volume2 } from 'lucide-react'

function App() {
  const [dialogInput, setDialogInput] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [availableVoices, setAvailableVoices] = useState([])
  const [selectedVoiceA, setSelectedVoiceA] = useState(null)
  const [selectedVoiceB, setSelectedVoiceB] = useState(null)

  const parseDialog = (text) => {
    const lines = text.split('\n').filter(line => line.trim())
    const parsed = []
    
    for (const line of lines) {
      const match = line.match(/^(Person [AB]):\s*(.+)$/)
      if (match) {
        parsed.push({
          speaker: match[1],
          text: match[2]
        })
      }
    }
    
    return parsed
  }

  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices()
      const germanVoices = voices.filter(voice => voice.lang.startsWith('de'))
      setAvailableVoices(germanVoices)
      
      if (germanVoices.length >= 2) {
        setSelectedVoiceA(germanVoices[0])
        setSelectedVoiceB(germanVoices[1])
      } else if (germanVoices.length === 1) {
        setSelectedVoiceA(germanVoices[0])
        setSelectedVoiceB(germanVoices[0])
      }
    }
    
    loadVoices()
    window.speechSynthesis.onvoiceschanged = loadVoices
  }, [])

  const playDialog = async () => {
    if (!dialogInput.trim()) return
    
    setIsGenerating(true)
    
    try {
      const parsedDialog = parseDialog(dialogInput)
      
      for (const line of parsedDialog) {
        const utterance = new SpeechSynthesisUtterance(line.text)
        utterance.lang = 'de-DE'
        utterance.voice = line.speaker === 'Person A' ? selectedVoiceA : selectedVoiceB
        
        // Different voice settings for each person
        if (line.speaker === 'Person A') {
          utterance.rate = 0.95
          utterance.pitch = 1.15
          utterance.volume = 1.0
        } else {
          utterance.rate = 0.9
          utterance.pitch = 0.85
          utterance.volume = 0.95
        }
        
        await new Promise((resolve) => {
          utterance.onend = resolve
          window.speechSynthesis.speak(utterance)
        })
        
        // Add 600ms pause between speakers
        await new Promise(resolve => setTimeout(resolve, 600))
      }
      
      setIsGenerating(false)
      
    } catch (error) {
      console.error('Error playing dialog:', error)
      setIsGenerating(false)
      alert('Error playing dialog. Please try again.')
    }
  }

  const stopPlayback = () => {
    window.speechSynthesis.cancel()
    setIsGenerating(false)
  }

  const loadExample = () => {
    setDialogInput(`Person A: Raten Sie mal! Was sagt der Mann?
Person B: Ich rate: Er sagt "Du bist schön und hübsch! Deine Haare sind schön, deine Augen sind schön und dein Tattoo ist schön!"
Person A: Richtig! Das war die Antwort. Das macht Spaß!
Person B: Sag mal, was sind deine Hobbys? Was machst du gern in der Freizeit?
Person A: Meine Hobbys sind Fußball spielen, Rad fahren und fotografieren. Ich liebe die Natur! Oft gehe ich im Park spazieren oder schwimmen. Und was machst du gern?
Person B: Ich surfe gern im Internet, treffe Freunde und lese Bücher. Ich koche auch gern Pizza und trinke Kaffee.
Person A: Wie oft trinkst du Kaffee am Tag?`)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center justify-center gap-3">
            <Volume2 className="w-10 h-10 text-indigo-600" />
            German Dialog TTS
          </h1>
          <p className="text-gray-600">Convert German dialogs between two people into audio</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Person A Voice
              </label>
              <select
                value={selectedVoiceA?.name || ''}
                onChange={(e) => {
                  const voice = availableVoices.find(v => v.name === e.target.value)
                  setSelectedVoiceA(voice)
                }}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                disabled={availableVoices.length === 0}
              >
                {availableVoices.length === 0 ? (
                  <option>Loading voices...</option>
                ) : (
                  availableVoices.map(voice => (
                    <option key={voice.name} value={voice.name}>
                      {voice.name} ({voice.lang})
                    </option>
                  ))
                )}
              </select>
              <p className="text-xs text-gray-500 mt-1">Higher pitch, slightly faster</p>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Person B Voice
              </label>
              <select
                value={selectedVoiceB?.name || ''}
                onChange={(e) => {
                  const voice = availableVoices.find(v => v.name === e.target.value)
                  setSelectedVoiceB(voice)
                }}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                disabled={availableVoices.length === 0}
              >
                {availableVoices.length === 0 ? (
                  <option>Loading voices...</option>
                ) : (
                  availableVoices.map(voice => (
                    <option key={voice.name} value={voice.name}>
                      {voice.name} ({voice.lang})
                    </option>
                  ))
                )}
              </select>
              <p className="text-xs text-gray-500 mt-1">Lower pitch, slightly slower</p>
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Dialog Input (Format: "Person A: [text]" or "Person B: [text]")
            </label>
            <textarea
              value={dialogInput}
              onChange={(e) => setDialogInput(e.target.value)}
              placeholder="Enter your dialog here..."
              className="w-full h-64 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none font-mono text-sm"
            />
          </div>

          <div className="flex gap-3 flex-wrap">
            <button
              onClick={loadExample}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
            >
              Load Example
            </button>
            <button
              onClick={playDialog}
              disabled={isGenerating || !dialogInput.trim() || !selectedVoiceA || !selectedVoiceB}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Play className="w-4 h-4" />
              {isGenerating ? 'Playing...' : 'Play Dialog'}
            </button>
            <button
              onClick={stopPlayback}
              disabled={!isGenerating}
              className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Square className="w-4 h-4" />
              Stop
            </button>
          </div>
        </div>

        <div className="mt-6 text-center text-sm text-gray-500">
          <p>100% Free - Uses browser built-in Web Speech API with German voices</p>
        </div>
      </div>
    </div>
  )
}

export default App
