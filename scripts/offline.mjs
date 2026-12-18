import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

// The current game uses one JS bundle, one stylesheet and procedural assets.
const load = name => readFileSync(join('dist',name),'utf8')
const html = load('index.html')
  .replace(/<script type="module"[^>]+src="([^"]+)"[^>]*><\/script>/,
    (_,path) => '<script type="module">'+load(path).replace(/<\/script/gi,'<\\/script')+'</script>')
  .replace(/<link rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/,
    (_,path) => '<style>'+load(path)+'</style>')
if (/<(?:script|link)\b[^>]*(?:src|href)="\.?\/assets\//i.test(html) || !html.includes('<script type="module">')) {
  throw new Error('Check the offline bundle for external dependencies.')
}
mkdirSync('offline',{recursive:true})
writeFileSync('offline/魔王城夜班.html',html)
