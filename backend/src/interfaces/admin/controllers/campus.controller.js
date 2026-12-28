import { mkdir, readFile, writeFile } from 'node:fs/promises'

const FICHIER = new URL('../../../../data/parametres.json', import.meta.url)

export async function lireCampus(req, res, next) {
  try {
    res.json(JSON.parse(await readFile(FICHIER, 'utf8')))
  } catch (e) {
    if (e.code === 'ENOENT') return res.json({ campus: 'ENSA Safi' })
    next(e)
  }
}

export async function ecrireCampus(req, res, next) {
  const campus = String(req.body.campus ?? '').trim()
  if (!campus || campus.length > 80) return res.status(400).json({ message: 'Nom du campus obligatoire (80 maximum).' })
  try {
    await mkdir(new URL('.', FICHIER), { recursive: true })
    await writeFile(FICHIER, JSON.stringify({ campus }))
    res.json({ campus })
  } catch (e) { next(e) }
}
