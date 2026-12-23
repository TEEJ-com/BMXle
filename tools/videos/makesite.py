# Copies the game into $VW/site and adds the recording hooks (never edit public/ for a video).
import os,shutil,re
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public'); H=os.path.dirname(os.path.abspath(__file__)); D=os.environ['VW']+'/site'
shutil.copytree(G,D,dirs_exist_ok=True); p=D+'/index.html'; s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,('the game changed, fix this hook',s.count(a),a); s=s.replace(a,b)
s=s.replace('</head>','<style>'+open(H+'/fonts.css').read()+'</style></head>',1)
rep('const MAX = 1024, parts = [];','const MAX = 60000, parts = [];')
rep('|| fr.s[fr.n - 1] < T.finishS - 6)','|| (!r.dnf && fr.s[fr.n - 1] < T.finishS - 6))')
rep('const label = g.cc ? `${g.pos} ${g.name} · ${g.cc}` : `${g.pos} ${g.name}`;','const label = g.name;')
rep('  renderer.render(scene, camera);\n','  (window.__pre && window.__pre(camera), camera.setViewOffset(innerWidth, innerHeight, 0, -(window.__down || 0), innerWidth, innerHeight), window.__noRender || renderer.render(scene, camera));\n')
i=s.rindex('})();',0,s.rindex('</script>')) ; s=s[:i]+'window.__v = { launchReplay, encodeReplay, drawBike, BIKE, HELMET, get rp() { return rp; }, getMode: () => mode, camera, T, scene, renderer, ghostMesh, hideGhostModels };\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('site ready')
