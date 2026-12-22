// Development page used by tools/shoot.mjs and tools/motion.mjs. Vite only bundles index.html, so this never ships.
import '../app/globals.css'
import { mountStage } from '../lib/studio/stage'
import { loadScene } from '../lib/studio/scenes'

const query = new URLSearchParams(location.search)
const host = document.getElementById('host')!
host.style.width = (query.get('w') ?? 728) + 'px'
host.style.height = (query.get('h') ?? 430) + 'px'
let last: any
const studio = mountStage(host, await loadScene(query.get('id') ?? 'home'), {
  lang: query.get('lang') ?? 'fr',
  flat: query.has('flat'),
  onState: (state: any) => (last = state),
})
Object.assign(window, { studio, state: () => last })
