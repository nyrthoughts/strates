// Each lesson has its own file here, named after its ID. The browser downloads it when the lesson opens.
const files = import.meta.glob(['./*.js', '!./index.js'])

export async function loadScene(id) {
  const load = files[`./${id}.js`]
  if (!load) throw new Error(`No scene for ${id}`)
  // Text is drawn on canvases, which do not repaint when a font arrives late.
  const [module] = await Promise.all([load(), document.fonts.load('700 16px "DM Sans"').catch(() => {})])
  return module.default
}
