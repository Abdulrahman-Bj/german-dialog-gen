import { useState, useEffect } from 'react'
import { Play, Square, Volume2, Download, Gauge, Speaker } from 'lucide-react'

function App() {
  const [dialogInput, setDialogInput] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [audioUrl, setAudioUrl] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0)
  const [availableVoices, setAvailableVoices] = useState([])
  const [selectedVoiceA, setSelectedVoiceA] = useState(null)
  const [selectedVoiceB, setSelectedVoiceB] = useState(null)
  const [testVoiceText, setTestVoiceText] = useState('Hallo, das ist ein Test.')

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
      // Include all German voices and also try other voices that might support German
      const germanVoices = voices.filter(voice => 
        voice.lang.startsWith('de') || 
        voice.lang === 'de-DE' || 
        voice.lang === 'de-AT' || 
        voice.lang === 'de-CH'
      )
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

  const testVoice = (voice) => {
    if (!voice) return
    const utterance = new SpeechSynthesisUtterance(testVoiceText)
    utterance.voice = voice
    utterance.lang = voice.lang
    utterance.rate = playbackSpeed
    window.speechSynthesis.speak(utterance)
  }

  const playDialog = async () => {
    if (!dialogInput.trim()) return
    
    setIsGenerating(true)
    setIsPlaying(true)
    
    try {
      const parsedDialog = parseDialog(dialogInput)
      
      for (const line of parsedDialog) {
        const utterance = new SpeechSynthesisUtterance(line.text)
        utterance.lang = 'de-DE'
        utterance.voice = line.speaker === 'Person A' ? selectedVoiceA : selectedVoiceB
        utterance.rate = playbackSpeed
        
        if (line.speaker === 'Person A') {
          utterance.pitch = 1.15
        } else {
          utterance.pitch = 0.85
        }
        
        await new Promise((resolve) => {
          utterance.onend = resolve
          window.speechSynthesis.speak(utterance)
        })
        
        await new Promise(resolve => setTimeout(resolve, 600))
      }
      
      setIsGenerating(false)
      setIsPlaying(false)
      
    } catch (error) {
      console.error('Error playing dialog:', error)
      setIsGenerating(false)
      setIsPlaying(false)
      alert('Error playing dialog. Please try again.')
    }
  }

  const recordAndDownloadDialog = async () => {
    if (!dialogInput.trim()) return
    
    setIsGenerating(true)
    
    try {
      const parsedDialog = parseDialog(dialogInput)
      
      // Create audio context for recording
      const audioContext = new (window.AudioContext || window.webkitAudioContext)()
      const mediaStreamDestination = audioContext.createMediaStreamDestination()
      const mediaRecorder = new MediaRecorder(mediaStreamDestination.stream)
      const audioChunks = []
      
      mediaRecorder.ondataavailable = (event) => {
        audioChunks.push(event.data)
      }
      
      const recordingPromise = new Promise((resolve) => {
        mediaRecorder.onstop = () => {
          const audioBlob = new Blob(audioChunks, { type: 'audio/webm' })
          const url = URL.createObjectURL(audioBlob)
          const a = document.createElement('a')
          a.href = url
          a.download = 'german-dialog.webm'
          a.click()
          URL.revokeObjectURL(url)
          resolve()
        }
      })
      
      mediaRecorder.start()
      
      // Play dialog while recording
      for (const line of parsedDialog) {
        const utterance = new SpeechSynthesisUtterance(line.text)
        utterance.lang = 'de-DE'
        utterance.voice = line.speaker === 'Person A' ? selectedVoiceA : selectedVoiceB
        utterance.rate = playbackSpeed
        
        if (line.speaker === 'Person A') {
          utterance.pitch = 1.15
        } else {
          utterance.pitch = 0.85
        }
        
        await new Promise((resolve) => {
          utterance.onend = resolve
          window.speechSynthesis.speak(utterance)
        })
        
        await new Promise(resolve => setTimeout(resolve, 600))
      }
      
      // Small delay to ensure final audio is captured
      await new Promise(resolve => setTimeout(resolve, 500))
      
      mediaRecorder.stop()
      await recordingPromise
      
      setIsGenerating(false)
      alert('Audio downloaded successfully!')
      
    } catch (error) {
      console.error('Error recording dialog:', error)
      setIsGenerating(false)
      alert('Error recording dialog. Please try again.')
    }
  }

  const stopPlayback = () => {
    window.speechSynthesis.cancel()
    setIsGenerating(false)
    setIsPlaying(false)
  }

  const downloadAudio = () => {
    if (!audioUrl) return
    const a = document.createElement('a')
    a.href = audioUrl
    a.download = 'german-dialog.wav'
    a.click()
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
              <div className="flex gap-2">
                <select
                  value={selectedVoiceA?.name || ''}
                  onChange={(e) => {
                    const voice = availableVoices.find(v => v.name === e.target.value)
                    setSelectedVoiceA(voice)
                  }}
                  className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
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
                <button
                  onClick={() => testVoice(selectedVoiceA)}
                  className="px-3 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition-colors"
                  title="Test voice"
                >
                  <Speaker className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">Higher pitch, slightly faster</p>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Person B Voice
              </label>
              <div className="flex gap-2">
                <select
                  value={selectedVoiceB?.name || ''}
                  onChange={(e) => {
                    const voice = availableVoices.find(v => v.name === e.target.value)
                    setSelectedVoiceB(voice)
                  }}
                  className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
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
                <button
                  onClick={() => testVoice(selectedVoiceB)}
                  className="px-3 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition-colors"
                  title="Test voice"
                >
                  <Speaker className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">Lower pitch, slightly slower</p>
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Voice Test Text
            </label>
            <input
              type="text"
              value={testVoiceText}
              onChange={(e) => setTestVoiceText(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder="Enter text to test voices..."
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Playback Speed: {playbackSpeed.toFixed(1)}x
            </label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={playbackSpeed}
                onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
                className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <Gauge className="w-5 h-5 text-gray-500" />
            </div>
            <p className="text-xs text-gray-500 mt-1">0.5x (slow) to 2.0x (fast)</p>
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
              onClick={recordAndDownloadDialog}
              disabled={isGenerating || !dialogInput.trim() || !selectedVoiceA || !selectedVoiceB}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              {isGenerating ? 'Recording & Downloading...' : 'Download Audio'}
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
