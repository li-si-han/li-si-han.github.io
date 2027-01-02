// Build browser-ready versions only when the artwork changes. No Node runtime on Pages.
const fs = require('node:fs')
const sharp = require('sharp')
const games = require('./content/games.json')
sharp.concurrency(2)
async function encode(input, name, quality = 53) {
  const out = await sharp(input).avif({quality, effort: 5, chromaSubsampling: '4:2:0'}).toFile(name + '.avif')
  console.log(name, out.width, out.height, out.size)
}
async function gameSheet(n) {
  const sources = games.filter(g => Math.floor(g.image / 8) === n)
  const items = await Promise.all(sources.map(async ({image}) => {
    const art = sharp('public/' + image + '.jpg')
    return {art, slot: image % 8, width: (await art.metadata()).width}
  }))
  const width = Math.min(460, Math.max(...items.map(v => v.width)))
  const height = Math.round(width * 215 / 460)
  const cells = await Promise.all(items.map(async ({art, slot}) => ({
    input: await art.resize(width, height, {fit:'cover'}).png().toBuffer(),
    top: Math.floor(slot/4) * height, left: slot % 4 * width
  })))
  const grid = sharp({create:{width:4*width, height:2*height, channels:3, background:'black'}})
  await encode(await grid.composite(cells).removeAlpha().png().toBuffer(), 'thumbs/game-' + n, 51)
}
async function main() {
  await encode('public/hero.jpg','thumbs/arcade',50)
  await encode(await sharp('public/hero.jpg').resize(1440).png().toBuffer(),'thumbs/arcade-mobile',49)
  await encode('posters/shawshank.jpg','thumbs/cinema',51)
  await encode('covers/photo/light.webp','thumbs/light',57)
  for (const key of ['rooftop','rooftop-sm']) await encode('assets/'+key+'.webp','assets/'+key,56)
  for (const n of new Set(games.map(g => Math.floor(g.image/8)))) await gameSheet(n)
  for (const source of fs.readdirSync('posters').filter(f => /^\d+\.webp$/.test(f))) {
    await encode('posters/'+source, 'thumbs/film-'+source.split('.')[0], 47)
  }
}
main().catch(e=>{console.error(e); process.exitCode=1})
