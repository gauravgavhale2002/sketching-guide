import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowDownToLine, ArrowLeft, ArrowRight, Brush, ChevronDown, CircleHelp,
  Cloud, Eraser, Heart, ImagePlus, Layers2, LockKeyhole, Menu, PaintBucket, Palette, Plus,
  Redo2, Sparkles, Undo2, X,
} from 'lucide-react'
import { authenticate, clearToken, deleteArtwork, getArtwork, getMe, getToken, saveArtwork, type Artwork, type Stroke, type User } from './lib/api'

type Screen = 'home' | 'studio' | 'gallery'
type AuthMode = 'login' | 'register'

const palette = ['#2d3349', '#ec6f78', '#f4ad52', '#7ba8a0', '#8e82c7', '#5c91c8', '#f3d87c', '#fffdf8']

function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const [user, setUser] = useState<User | null>(null)
  const [authMode, setAuthMode] = useState<AuthMode | null>(null)
  const [artworks, setArtworks] = useState<Artwork[]>([])
  const [activeArtwork, setActiveArtwork] = useState<Artwork | null>(null)
  const [toast, setToast] = useState('')

  const refresh = useCallback(async () => {
    if (!getToken()) return
    try {
      const [profile, items] = await Promise.all([getMe(), getArtwork()])
      setUser(profile)
      setArtworks(items)
    } catch (error) {
      clearToken()
      setUser(null)
      setToast(error instanceof Error ? error.message : 'Could not load your account.')
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3500)
    return () => window.clearTimeout(timer)
  }, [toast])

  function startNew() {
    setActiveArtwork(null)
    setScreen('studio')
  }

  async function handleSave(document: { version: number; templateId?: string | null; strokes: Stroke[] }, title: string) {
    if (!user) {
      setAuthMode('login')
      setToast('Sign in to save your artwork to your private gallery.')
      return
    }
    try {
      const saved = await saveArtwork({
        title: title.trim() || 'Untitled creation',
        canvasWidth: 1200,
        canvasHeight: 760,
        document,
      }, activeArtwork?.id)
      setActiveArtwork(saved)
      setToast('Saved to your private gallery.')
      await refresh()
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not save artwork.')
    }
  }

  function openArtwork(artwork: Artwork) {
    setActiveArtwork(artwork)
    setScreen('studio')
  }

  async function removeArtwork(id: string) {
    try {
      await deleteArtwork(id)
      setArtworks((current) => current.filter((item) => item.id !== id))
      setToast('Artwork deleted.')
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not delete artwork.')
    }
  }

  function signOut() {
    clearToken()
    setUser(null)
    setArtworks([])
    setScreen('home')
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setScreen('home')} aria-label="CreateVerse home">
          <span className="brand-mark"><Sparkles size={17} /></span>
          <span>Create<span className="brand-accent">Verse</span></span>
        </button>
        <nav className="main-nav" aria-label="Main navigation">
          <button className={screen === 'home' ? 'nav-link active' : 'nav-link'} onClick={() => setScreen('home')}>Explore</button>
          <button className={screen === 'studio' ? 'nav-link active' : 'nav-link'} onClick={startNew}>Studio</button>
          <button className={screen === 'gallery' ? 'nav-link active' : 'nav-link'} onClick={() => setScreen('gallery')}>My art</button>
        </nav>
        <div className="top-actions">
          <button className="icon-button help-button" aria-label="Help"><CircleHelp size={19} /></button>
          {user ? (
            <button className="profile-chip" onClick={signOut} title="Sign out">
              <span className="avatar">{user.displayName.slice(0, 1).toUpperCase()}</span>
              <span className="profile-name">{user.displayName}</span><ChevronDown size={14} />
            </button>
          ) : (
            <>
              <button className="text-button sign-in" onClick={() => setAuthMode('login')}>Sign in</button>
              <button className="button button-dark top-join" onClick={() => setAuthMode('register')}>Join free <ArrowRight size={15} /></button>
            </>
          )}
          <button className="icon-button mobile-menu" aria-label="Open menu"><Menu size={21} /></button>
        </div>
      </header>

      <main>
        {screen === 'home' && <Home onStart={startNew} onGallery={() => setScreen('gallery')} onAuth={() => setAuthMode('register')} user={user} artworks={artworks} />}
        {screen === 'studio' && <Studio key={activeArtwork?.id ?? 'new'} artwork={activeArtwork} onSave={handleSave} onBack={() => setScreen('home')} onToast={setToast} />}
        {screen === 'gallery' && <Gallery artworks={artworks} user={user} onOpen={openArtwork} onDelete={removeArtwork} onCreate={startNew} onAuth={() => setAuthMode('login')} />}
      </main>
      <footer className="site-footer">
        <span className="footer-brand"><span className="brand-mark small"><Sparkles size={13} /></span> CreateVerse</span>
        <span>A little more color in your world.</span>
        <span><LockKeyhole size={13} /> Your creations are private</span>
      </footer>
      {toast && <div className="toast" role="status">{toast}</div>}
      {authMode && <AuthDialog mode={authMode} onMode={setAuthMode} onClose={() => setAuthMode(null)} onSuccess={(profile) => {
        setUser(profile)
        setAuthMode(null)
        setToast(`Welcome${profile.displayName ? `, ${profile.displayName}` : ''}!`)
        void refresh()
      }} />}
    </div>
  )
}

function drawGardenTemplate(context: CanvasRenderingContext2D) {
  context.fillStyle = '#fffefa'
  context.fillRect(0, 0, 1200, 760)
  context.strokeStyle = '#53576a'
  context.lineWidth = 8
  context.lineCap = 'round'
  context.lineJoin = 'round'

  context.beginPath()
  context.arc(970, 155, 58, 0, Math.PI * 2)
  context.stroke()
  for (let ray = 0; ray < 8; ray++) {
    const angle = ray * Math.PI / 4
    context.beginPath()
    context.moveTo(970 + Math.cos(angle) * 73, 155 + Math.sin(angle) * 73)
    context.lineTo(970 + Math.cos(angle) * 96, 155 + Math.sin(angle) * 96)
    context.stroke()
  }

  context.beginPath()
  context.moveTo(190, 228)
  context.bezierCurveTo(142, 228, 140, 164, 196, 159)
  context.bezierCurveTo(216, 112, 290, 119, 307, 161)
  context.bezierCurveTo(362, 156, 378, 220, 332, 232)
  context.closePath()
  context.stroke()

  drawFlower(context, 390, 385, 5)
  drawFlower(context, 760, 500, 4)

  context.beginPath()
  context.moveTo(390, 490)
  context.bezierCurveTo(385, 550, 402, 612, 390, 700)
  context.moveTo(760, 592)
  context.bezierCurveTo(745, 640, 760, 670, 750, 710)
  context.stroke()

  context.beginPath()
  context.ellipse(340, 570, 45, 20, -0.55, 0, Math.PI * 2)
  context.ellipse(432, 625, 42, 19, 0.55, 0, Math.PI * 2)
  context.ellipse(715, 653, 42, 18, -0.45, 0, Math.PI * 2)
  context.stroke()

  context.beginPath()
  context.moveTo(170, 704)
  context.quadraticCurveTo(590, 670, 1040, 706)
  context.stroke()
}

function drawFlower(context: CanvasRenderingContext2D, centerX: number, centerY: number, petals: number) {
  const radius = petals === 5 ? 41 : 38
  const distance = petals === 5 ? 88 : 81
  for (let index = 0; index < petals; index++) {
    const angle = -Math.PI / 2 + index * Math.PI * 2 / petals
    context.beginPath()
    context.arc(centerX + Math.cos(angle) * distance, centerY + Math.sin(angle) * distance, radius, 0, Math.PI * 2)
    context.stroke()
  }
  context.beginPath()
  context.arc(centerX, centerY, 42, 0, Math.PI * 2)
  context.stroke()
}

function floodFill(
  context: CanvasRenderingContext2D,
  lineArt: ImageData,
  point: { x: number; y: number },
  color: string,
) {
  const width = context.canvas.width
  const height = context.canvas.height
  const x = Math.max(0, Math.min(width - 1, Math.floor(point.x)))
  const y = Math.max(0, Math.min(height - 1, Math.floor(point.y)))
  const image = context.getImageData(0, 0, width, height)
  const pixels = image.data
  const outlines = lineArt.data
  const start = y * width + x
  const colorMatch = /^#([0-9a-f]{6})$/i.exec(color)
  if (!colorMatch) return
  const rgb = [
    Number.parseInt(colorMatch[1].slice(0, 2), 16),
    Number.parseInt(colorMatch[1].slice(2, 4), 16),
    Number.parseInt(colorMatch[1].slice(4, 6), 16),
  ]
  const visited = new Uint8Array(width * height)
  const stack = [start]
  while (stack.length) {
    const index = stack.pop()!
    if (index < 0 || index >= width * height || visited[index]) continue
    visited[index] = 1
    const pixel = index * 4
    if (outlines[pixel + 3] !== 0 &&
        (outlines[pixel] + outlines[pixel + 1] + outlines[pixel + 2]) / 3 < 190) continue
    pixels[pixel] = rgb[0]
    pixels[pixel + 1] = rgb[1]
    pixels[pixel + 2] = rgb[2]
    pixels[pixel + 3] = 255
    const px = index % width
    if (px > 0) stack.push(index - 1)
    if (px < width - 1) stack.push(index + 1)
    if (index >= width) stack.push(index - width)
    if (index < width * (height - 1)) stack.push(index + width)
  }
  context.putImageData(image, 0, 0)
}

function drawStroke(context: CanvasRenderingContext2D, stroke: Stroke) {
  if (!stroke.points.length) return
  context.save()
  context.globalCompositeOperation = 'source-over'
  context.strokeStyle = stroke.tool === 'eraser' ? '#fffefa' : stroke.color
  context.lineWidth = stroke.size
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.beginPath()
  context.moveTo(stroke.points[0].x, stroke.points[0].y)
  if (stroke.points.length === 1) {
    context.lineTo(stroke.points[0].x + 0.1, stroke.points[0].y + 0.1)
  } else {
    for (const point of stroke.points.slice(1)) context.lineTo(point.x, point.y)
  }
  context.stroke()
  context.restore()
}

function Home({ onStart, onGallery, onAuth, user, artworks }: {
  onStart: () => void; onGallery: () => void; onAuth: () => void; user: User | null; artworks: Artwork[]
}) {
  return (
    <div className="page home-page">
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR HAPPY PLACE TO CREATE</div>
          <h1>Make room for<br /><span>imagination.</span></h1>
          <p>Pick a color, follow a feeling, and make something that’s wonderfully yours.</p>
          <div className="hero-actions">
            <button className="button button-dark button-large" onClick={onStart}>Start creating <ArrowRight size={17} /></button>
            <button className="button button-soft button-large" onClick={onGallery}><ImagePlus size={17} /> My gallery</button>
          </div>
          <div className="hero-note"><span className="avatar-stack"><i>✿</i><i>✦</i><i>♡</i></span><span>A calm little corner for big ideas</span></div>
        </div>
        <div className="hero-art" aria-label="Colorful illustration of a smiling sun and flowers">
          <div className="sun-spark spark-one">✦</div><div className="sun-spark spark-two">✧</div>
          <div className="hero-sun"><span className="sun-face">⌣</span><i className="sun-eye left" /><i className="sun-eye right" /></div>
          <div className="hero-hill hill-back" /><div className="hero-hill hill-front" />
          <div className="flower flower-a"><i /><b /></div><div className="flower flower-b"><i /><b /></div>
          <div className="doodle-card"><span>today's mood</span><b>☀️ sunny thoughts</b><i>✎</i></div>
          <div className="hero-label"><span>✿</span> made by you</div>
        </div>
      </section>

      <section className="quick-start">
        <div className="section-heading">
          <div><p className="eyebrow">YOUR CREATIVE DAY</p><h2>What would you like to make?</h2></div>
          <button className="subtle-link" onClick={onGallery}>See your space <ArrowRight size={15} /></button>
        </div>
        <div className="activity-grid">
          <button className="activity-card draw-card" onClick={onStart}>
            <div className="activity-illustration sketch-illustration"><span className="sketch-squiggle">〰</span><span className="sketch-star">✳</span><span className="sketch-pencil">✎</span></div>
            <span className="activity-tag tag-peach">MAKE SOMETHING NEW</span><b>Draw your own thing</b><small>Blank canvas, endless possibilities.</small><ArrowRight className="card-arrow" size={17} />
          </button>
          <button className="activity-card color-card" onClick={onStart}>
            <div className="activity-illustration color-illustration"><span>◉</span><i>✿</i><b>◌</b></div>
            <span className="activity-tag tag-lilac">SLOW DOWN & COLOR</span><b>Find your happy hues</b><small>Take a breath and paint a little.</small><ArrowRight className="card-arrow" size={17} />
          </button>
          <button className="activity-card imagine-card" onClick={onStart}>
            <div className="activity-illustration imagine-illustration"><span>✦</span><i>☁</i><b>♡</b></div>
            <span className="activity-tag tag-green">A LITTLE PROMPT</span><b>Draw from imagination</b><small>Give your ideas a place to land.</small><ArrowRight className="card-arrow" size={17} />
          </button>
        </div>
      </section>

      <section className="recent-section">
        <div className="section-heading"><div><p className="eyebrow">A PRIVATE LITTLE GALLERY</p><h2>{user ? 'Your recent creations' : 'Your ideas belong here'}</h2></div><button className="subtle-link" onClick={user ? onGallery : onAuth}>{user ? 'Open gallery' : 'Create an account'} <ArrowRight size={15} /></button></div>
        {artworks.length ? <div className="recent-strip">{artworks.slice(0, 4).map((art) => <button key={art.id} className="recent-mini" onClick={onGallery}><div className="mini-preview">✦</div><span>{art.title}</span></button>)}</div> :
          <div className="gallery-nudge"><div className="nudge-icon"><Heart size={20} /></div><div><b>A home for everything you make</b><p>Your creations stay private, just for you. Sign in to save your first one.</p></div><button className="button button-outline" onClick={user ? onStart : onAuth}>{user ? 'Start a drawing' : 'Make your free account'} <ArrowRight size={15} /></button></div>}
      </section>
    </div>
  )
}

function Studio({ artwork, onSave, onBack, onToast }: {
  artwork: Artwork | null
  onSave: (document: { version: number; templateId?: string | null; strokes: Stroke[] }, title: string) => Promise<void>
  onBack: () => void
  onToast: (message: string) => void
}) {
  const [strokes, setStrokes] = useState<Stroke[]>(artwork?.document?.strokes ?? [])
  const [redoStack, setRedoStack] = useState<Stroke[]>([])
  const [tool, setTool] = useState<'brush' | 'eraser' | 'fill'>('brush')
  const [templateId, setTemplateId] = useState<string | null>(artwork?.document?.templateId ?? null)
  const [color, setColor] = useState(palette[0])
  const [size, setSize] = useState(8)
  const [title, setTitle] = useState(artwork?.title ?? 'Untitled creation')
  const [saving, setSaving] = useState(false)
  const [drawing, setDrawing] = useState(false)
  const [activeStroke, setActiveStroke] = useState<Stroke | null>(null)
  const canvasRef = useState<HTMLCanvasElement | null>(null)
  const [canvas, setCanvas] = canvasRef

  const baseCanvas = useMemo(() => {
    const base = document.createElement('canvas')
    base.width = 1200
    base.height = 760
    const context = base.getContext('2d')
    if (!context) return base
    context.fillStyle = '#fffefa'
    context.fillRect(0, 0, base.width, base.height)
    if (templateId === 'garden') {
      const lineArt = document.createElement('canvas')
      lineArt.width = base.width
      lineArt.height = base.height
      const lineContext = lineArt.getContext('2d')
      if (!lineContext) return base
      drawGardenTemplate(lineContext)
      const paintLayer = document.createElement('canvas')
      paintLayer.width = base.width
      paintLayer.height = base.height
      const paintContext = paintLayer.getContext('2d')
      if (!paintContext) return base
      paintContext.fillStyle = '#fffefa'
      paintContext.fillRect(0, 0, paintLayer.width, paintLayer.height)
      const mask = lineContext.getImageData(0, 0, lineArt.width, lineArt.height)
      for (const stroke of strokes) {
        if (stroke.tool === 'fill') {
          floodFill(paintContext, mask, stroke.points[0], stroke.color)
          continue
        }
        drawStroke(paintContext, stroke)
      }
      context.drawImage(paintLayer, 0, 0)
      context.drawImage(lineArt, 0, 0)
      return base
    }
    for (const stroke of strokes) {
      if (stroke.tool === 'fill') continue
      drawStroke(context, stroke)
    }
    return base
  }, [strokes, templateId])

  useEffect(() => {
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.drawImage(baseCanvas, 0, 0)
    if (activeStroke) drawStroke(context, activeStroke)
  }, [canvas, baseCanvas, activeStroke])

  function pointFromEvent(event: React.PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: (event.clientX - rect.left) * event.currentTarget.width / rect.width,
      y: (event.clientY - rect.top) * event.currentTarget.height / rect.height,
    }
  }

  function pointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    const point = pointFromEvent(event)
    if (tool === 'fill') {
      if (templateId !== 'garden') {
        onToast('Choose the garden coloring page to use the fill tool.')
        return
      }
      setStrokes((current) => [...current, { color, size, tool: 'fill', points: [point] }])
      setRedoStack([])
      return
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrawing(true)
    setActiveStroke({ color, size, tool, points: [point] })
  }

  function pointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing) return
    const point = pointFromEvent(event)
    setActiveStroke((current) => current ? { ...current, points: [...current.points, point] } : current)
  }

  function pointerUp() {
    if (activeStroke) {
      setStrokes((current) => [...current, activeStroke])
      setRedoStack([])
    }
    setActiveStroke(null)
    setDrawing(false)
  }

  function undo() {
    if (!strokes.length) return
    setRedoStack([...redoStack, strokes[strokes.length - 1]])
    setStrokes(strokes.slice(0, -1))
  }

  function redo() {
    if (!redoStack.length) return
    setStrokes([...strokes, redoStack[redoStack.length - 1]])
    setRedoStack(redoStack.slice(0, -1))
  }

  async function save() {
    setSaving(true)
    try {
      await onSave({ version: 1, templateId, strokes }, title)
    } finally {
      setSaving(false)
    }
  }

  function exportPng() {
    if (!canvas) return
    const link = document.createElement('a')
    link.download = `${title.trim().replace(/[^a-z0-9-_]+/gi, '-').toLowerCase() || 'createverse-art'}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
    onToast('Your PNG is ready to download.')
  }

  return (
    <div className="studio-page">
      <div className="studio-topline">
        <button className="back-button" onClick={onBack}><ArrowLeft size={17} /> Back</button>
        <div className="doc-title"><span className="save-dot" /><input value={title} aria-label="Artwork title" onChange={(event) => setTitle(event.target.value)} /><span className="saved-label">{artwork ? 'Saved' : 'New canvas'}</span></div>
        <div className="studio-actions">
          <button className="icon-button desktop-only" onClick={undo} aria-label="Undo" title="Undo"><Undo2 size={18} /></button>
          <button className="icon-button desktop-only" onClick={redo} aria-label="Redo" title="Redo"><Redo2 size={18} /></button>
          <button className="button button-outline export-button" onClick={exportPng}><ArrowDownToLine size={16} /> Export</button>
          <button className="button button-dark save-button" onClick={() => void save()} disabled={saving}>{saving ? 'Saving…' : <><Cloud size={16} /> Save</>}</button>
        </div>
      </div>
      <div className="studio-layout">
        <aside className="tool-rail">
          <div className="tool-group-label">TOOLS</div>
          <button className={`tool-button ${tool === 'brush' ? 'selected' : ''}`} onClick={() => setTool('brush')} aria-label="Brush" title="Brush"><Brush size={19} /><span>Brush</span></button>
          <button className={`tool-button ${tool === 'eraser' ? 'selected' : ''}`} onClick={() => setTool('eraser')} aria-label="Eraser" title="Eraser"><Eraser size={19} /><span>Eraser</span></button>
          <button className={`tool-button ${tool === 'fill' ? 'selected' : ''}`} onClick={() => setTool('fill')} aria-label="Fill" title="Fill"><PaintBucket size={19} /><span>Fill</span></button>
          <button className={`tool-button ${templateId === 'garden' ? 'selected' : ''}`} onClick={() => {
            setTemplateId('garden')
            onToast('Garden day coloring page added.')
          }} aria-label="Add coloring page" title="Add coloring page"><ImagePlus size={19} /><span>Page</span></button>
          <div className="tool-divider" />
          <div className="control-label">SIZE <b>{size}px</b></div>
          <input className="size-slider" type="range" min="2" max="40" value={size} onChange={(event) => setSize(Number(event.target.value))} aria-label="Brush size" />
          <div className="size-preview"><i style={{ width: Math.min(size, 28), height: Math.min(size, 28), background: tool === 'eraser' ? '#d9dce6' : color }} /></div>
          <div className="tool-divider" />
          <div className="control-label">COLOR</div>
          <div className="color-grid">{palette.map((value) => <button key={value} className={`color-dot ${color === value ? 'chosen' : ''}`} style={{ backgroundColor: value }} aria-label={`Select ${value}`} onClick={() => setColor(value)} />)}</div>
          <label className="custom-color" title="Choose any color"><Palette size={15} /><span>Custom</span><input type="color" value={color} onChange={(event) => setColor(event.target.value)} aria-label="Custom color" /></label>
          <div className="tool-rail-bottom"><Layers2 size={17} /><span>Layer 1</span></div>
        </aside>
        <section className="canvas-area" aria-label="Drawing workspace">
          <div className="canvas-toolbar"><div><span className="canvas-breadcrumb">My creations</span><span className="crumb-slash">/</span><b>Canvas</b></div><div className="canvas-tools"><button onClick={undo} aria-label="Undo"><Undo2 size={16} /></button><button onClick={redo} aria-label="Redo"><Redo2 size={16} /></button><span className="canvas-separator" /><span>100%</span></div></div>
          <div className="canvas-wrap">
            <div className="paper">
              <canvas ref={setCanvas} width={1200} height={760} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} aria-label="Drawing canvas" />
            </div>
          </div>
          <div className="canvas-hint"><span className="hint-spark">✦</span> A blank page is full of possibilities. Go on, make a mark.</div>
        </section>
        <aside className="right-panel">
          <div className="panel-title">COLORING PAGE <button aria-label="Canvas options"><ChevronDown size={15} /></button></div>
          <div className="template-card">
            <div className="template-preview">✿</div>
            <b>Garden day</b>
            <small>Original CreateVerse line art</small>
            <button className="setting-button" onClick={() => {
              setTemplateId('garden')
              onToast('Garden day coloring page added.')
            }}><Plus size={14} /> Use this page</button>
          </div>
          <div className="panel-divider" />
          <div className="panel-title">YOUR CANVAS <button aria-label="Canvas options"><ChevronDown size={15} /></button></div>
          <div className="canvas-setting"><span>Canvas size</span><b>1200 × 760 px</b></div>
          <button className="setting-button" onClick={() => onToast('Canvas resizing will be available in a later update.')}><Plus size={15} /> Resize canvas</button>
          <div className="panel-divider" />
          <div className="panel-title">LAYERS <button aria-label="Add layer" onClick={() => onToast('Multiple layers are coming soon.')}><Plus size={16} /></button></div>
          <button className="layer-row"><span className="layer-thumb"><span>✎</span></span><span><b>Layer 1</b><small>Your drawing</small></span><span className="layer-visible">◉</span></button>
          <button className="setting-button" onClick={() => onToast('Multiple layers are coming soon.')}><Plus size={15} /> Add a layer</button>
          <div className="panel-note"><Sparkles size={15} /><span>Your artwork is private and only visible to you.</span></div>
        </aside>
      </div>
    </div>
  )
}

function Gallery({ artworks, user, onOpen, onDelete, onCreate, onAuth }: {
  artworks: Artwork[]; user: User | null; onOpen: (artwork: Artwork) => void
  onDelete: (id: string) => void; onCreate: () => void; onAuth: () => void
}) {
  return (
    <div className="page gallery-page">
      <div className="gallery-heading">
        <div><p className="eyebrow">YOUR PRIVATE COLLECTION</p><h1>My little gallery<span>.</span></h1><p className="gallery-description">Every idea, doodle, and happy accident — all in one place.</p></div>
        <button className="button button-dark button-large" onClick={onCreate}><Plus size={17} /> New creation</button>
      </div>
      {!user ? <div className="empty-gallery"><div className="empty-art">✿</div><h2>Your gallery is waiting for you</h2><p>Sign in to save your creations in a private place that’s all yours.</p><button className="button button-dark" onClick={onAuth}>Sign in to your gallery <ArrowRight size={16} /></button></div> :
        artworks.length === 0 ? <div className="empty-gallery"><div className="empty-art">✎</div><h2>Your first masterpiece starts here</h2><p>Make something just for you. It’ll be waiting here when you’re done.</p><button className="button button-dark" onClick={onCreate}>Start drawing <ArrowRight size={16} /></button></div> :
          <div className="artwork-grid">{artworks.map((artwork, index) => <article className="artwork-card" key={artwork.id}>
            <button className={`artwork-preview preview-${index % 4}`} onClick={() => onOpen(artwork)} aria-label={`Open ${artwork.title}`}>
              <MiniDrawing strokes={artwork.document?.strokes ?? []} templateId={artwork.document?.templateId} />
              <span className="preview-open">Open <ArrowRight size={14} /></span>
            </button>
            <div className="artwork-meta"><div><b>{artwork.title}</b><small>{new Date(artwork.updatedAt).toLocaleDateString()}</small></div><button className="delete-art" onClick={() => {
              if (window.confirm(`Delete “${artwork.title}”? This cannot be undone.`)) onDelete(artwork.id)
            }} aria-label={`Delete ${artwork.title}`}><X size={16} /></button></div>
          </article>)}</div>}
    </div>
  )
}

function MiniDrawing({ strokes, templateId }: { strokes: Stroke[]; templateId?: string | null }) {
  const ref = useCallback((element: HTMLCanvasElement | null) => {
    if (!element) return
    const context = element.getContext('2d')
    if (!context) return
    const source = document.createElement('canvas')
    source.width = 1200
    source.height = 760
    const sourceContext = source.getContext('2d')
    if (!sourceContext) return
    sourceContext.fillStyle = '#fffefa'
    sourceContext.fillRect(0, 0, source.width, source.height)
    if (templateId === 'garden') {
      const lineArt = document.createElement('canvas')
      lineArt.width = source.width
      lineArt.height = source.height
      const lineContext = lineArt.getContext('2d')
      if (!lineContext) return
      drawGardenTemplate(lineContext)
      const paint = document.createElement('canvas')
      paint.width = source.width
      paint.height = source.height
      const paintContext = paint.getContext('2d')
      if (!paintContext) return
      paintContext.fillStyle = '#fffefa'
      paintContext.fillRect(0, 0, paint.width, paint.height)
      const mask = lineContext.getImageData(0, 0, lineArt.width, lineArt.height)
      for (const stroke of strokes) {
        if (stroke.tool === 'fill') floodFill(paintContext, mask, stroke.points[0], stroke.color)
        else drawStroke(paintContext, stroke)
      }
      sourceContext.drawImage(paint, 0, 0)
      sourceContext.drawImage(lineArt, 0, 0)
    } else {
      for (const stroke of strokes) {
        if (stroke.tool !== 'fill') drawStroke(sourceContext, stroke)
      }
    }
    context.drawImage(source, 0, 0, element.width, element.height)
  }, [strokes, templateId])
  return <canvas ref={ref} width={360} height={228} />
}

function AuthDialog({ mode, onMode, onClose, onSuccess }: {
  mode: AuthMode; onMode: (mode: AuthMode) => void; onClose: () => void; onSuccess: (user: User) => void
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [countryCode, setCountryCode] = useState('IN')
  const [independentAccountConfirmed, setIndependentAccountConfirmed] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const response = await authenticate(mode, { email, password, displayName, countryCode, independentAccountConfirmed })
      onSuccess({ id: response.userId, email: response.email, displayName: response.displayName })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We could not complete that request.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="modal-close" onClick={onClose} aria-label="Close"><X size={19} /></button>
        <div className="auth-mark"><Sparkles size={20} /></div>
        <p className="eyebrow">{mode === 'register' ? 'YOUR CREATIVE SPACE' : 'WELCOME BACK'}</p>
        <h2 id="auth-title">{mode === 'register' ? 'Make yourself at home.' : 'Good to see you again.'}</h2>
        <p className="auth-subtitle">{mode === 'register' ? 'Your creations stay private, just for you.' : 'Your next idea is right where you left it.'}</p>
        <form onSubmit={(event) => void submit(event)}>
          {mode === 'register' && <>
            <label>Your name<input value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="What should we call you?" required maxLength={80} /></label>
            <label>Country<select value={countryCode} onChange={(event) => setCountryCode(event.target.value)}><option value="IN">India</option><option value="US">United States</option><option value="GB">United Kingdom</option><option value="CA">Canada</option><option value="AU">Australia</option></select></label>
            <label className="age-confirm"><input type="checkbox" checked={independentAccountConfirmed} onChange={(event) => setIndependentAccountConfirmed(event.target.checked)} required /><span>I meet the minimum age to create an independent account in my country. This early release is for independent adult creators; child and family accounts aren't available yet.</span></label>
          </>}
          <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>
          <label>Password<input type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === 'register' ? 'At least 12 characters' : 'Your password'} minLength={mode === 'register' ? 12 : 1} maxLength={72} required /></label>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="button button-dark auth-submit" disabled={busy}>{busy ? 'One moment…' : mode === 'register' ? 'Create my account' : 'Sign in'} <ArrowRight size={16} /></button>
        </form>
        <p className="auth-switch">{mode === 'register' ? 'Already have a little space here?' : 'New to CreateVerse?'} <button onClick={() => { setError(''); onMode(mode === 'register' ? 'login' : 'register') }}>{mode === 'register' ? 'Sign in' : 'Join for free'}</button></p>
        <p className="auth-privacy"><LockKeyhole size={12} /> Private by default. Your art belongs to you.</p>
      </section>
    </div>
  )
}

export default App
