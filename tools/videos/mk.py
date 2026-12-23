import subprocess,json,sys,os
D=os.environ['VW']; T=D+'/tts'; v,out=sys.argv[1:3]
c=json.load(open(f'{D}/cue_{v}.json')); cues=[(k,t) for k,t in c['T'].items() if k!='end']; fs=sorted(f for f in os.listdir(f'{D}/v_{v}') if f.endswith('.jpg')); n=len(fs); dur=n/30
assert abs(dur-c['dur'])<0.1,(dur,c['dur']); assert fs[-1]==f'f{n-1:05d}.jpg','missing frames'
ins=[];f=[]
for i,(k,t) in enumerate(cues): ins+=['-i',f'{T}/vo_{k}.wav']; f.append(f'[{i}:a]adelay={int(t*1000)}|{int(t*1000)},apad[a{i}]')
f.append(''.join(f'[a{i}]' for i in range(len(cues)))+f'amix=inputs={len(cues)}:normalize=0,atrim=0:{dur},volume=1.6[o]')
subprocess.run(['ffmpeg','-y','-loglevel','error',*ins,'-filter_complex',';'.join(f),'-map','[o]','-ac','2','-ar','48000',f'{D}/vo_{v}.wav'],check=True)
subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','30','-i',f'{D}/v_{v}/f%05d.jpg','-i',f'{D}/vo_{v}.wav','-vf','scale=1080:1920,setsar=1','-map','0:v','-map','1:a','-c:v','libx264','-crf','20','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t',f'{dur:.3f}',out],check=True)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',out,'-vf',f"select='not(mod(n,{max(1,n//12)}))',scale=216:384,tile=12x1",'-frames:v','1',f'{D}/sh_{v}.jpg'],check=True)
print(v,round(dur,1),out,round(os.path.getsize(out)/1e6,1),'MB')
