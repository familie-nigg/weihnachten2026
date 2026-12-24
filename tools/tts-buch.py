"""Liest das Weihnachtsbuch (tools/buch-text.json) mit der Erzählstimme vor → public/media/voice/mod/story_<n>.mp3"""
import os,json,re,difflib,numpy as np,soundfile as sf,subprocess,mlx.core as mx,mlx_whisper
from mlx_audio.tts.utils import load_model
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T=os.path.expanduser('~/xmas-video/tts'); p,t=json.load(open(T+'/refs/pick.json'))['ERZ']; a,_=sf.read(p); a=mx.array((a if a.ndim==1 else a.mean(1)).astype(np.float32))
m=load_model('mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit'); n=lambda s:re.sub(r'[^a-zäöü]','',s.lower().replace('ß','ss'))
for i,pg in enumerate(json.load(open(R+'/tools/buch-text.json'))):
    parts=[]; low=1
    for j,s in enumerate([pg['title']+'.']+pg['text'].split('\n')):
        s=s.replace('«','').replace('»',''); best=None
        for k in range(3):
            mx.random.seed(100*k+i*7+j); x=np.concatenate([np.array(r.audio) for r in m.generate(text=s,ref_audio=a,ref_text=t,lang_code='german',temperature=.72)]).astype(np.float32); z=np.where(np.abs(x)>.02)[0]; x=x[max(0,z[0]-1200):z[-1]+3000]; w=f'{T}/lines/story.wav'; sf.write(w,x,24000)
            pcm=np.frombuffer(subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-i',w,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32).copy(); h=mlx_whisper.transcribe(pcm,path_or_hf_repo='mlx-community/whisper-large-v3-turbo-q4',language='de',condition_on_previous_text=False)['text']; q=difflib.SequenceMatcher(None,n(s),n(h)).ratio()-(.3 if len(x)/24000>len(s)/7+2 else 0)
            if best is None or q>best[0]: best=(q,x,h)
            if q>.93: break
        low=min(low,best[0]); print('  ',round(best[0],2),best[2][:90],flush=True); parts+=[best[1],np.zeros(int(24000*(.9 if j==0 else .65)),np.float32)]
    w=f'{T}/lines/story_{i}.wav'; sf.write(w,np.concatenate(parts),24000); subprocess.run(['ffmpeg','-nostdin','-y','-loglevel','error','-i',w,'-af','highpass=f=70,loudnorm=I=-17:TP=-1.5','-ac','1','-ar','44100','-b:a','96k',f'{R}/public/media/voice/mod/story_{i}.mp3'],check=True); print('SEITE',i,round(low,2),round(sum(map(len,parts))/24000,1),'s',flush=True)
print('BUCH FERTIG')
