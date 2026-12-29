# 전장 배경 만들기: 내정 샘플(마을 그림 코드)을 8125 포트로 띄우고 shot.cjs로 16장(땅 4 x 나라 4)을 /tmp/h/a에 찍은 뒤 실행
# city_땅.webp = 마을 그림(채도 70%, 밝기 78%), roof_땅_나라.webp = 그 나라 지붕만
from PIL import Image,ImageEnhance
import numpy as np,os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/bg/');N='wei shu wu qun'.split();t=0
f=lambda k,o:ImageEnhance.Brightness(ImageEnhance.Color(Image.open(f'/tmp/h/a/c_{k}_{o}.png').convert('RGB')).enhance(.7)).enhance(.78)
for k in N:
    a=f(k,k);p=f'{D}city_{k}.webp';a.save(p,quality=66,method=6);t+=os.path.getsize(p);A=np.asarray(a).astype(int)
    for o in N:
        if o==k:continue
        b=np.asarray(f(k,o));m=(np.abs(b.astype(int)-A).sum(2)>0);r=np.dstack([b*m[...,None],(m*255).astype('uint8')]).astype('uint8');p=f'{D}roof_{k}_{o}.webp';Image.fromarray(r,'RGBA').save(p,quality=66,method=6);t+=os.path.getsize(p);print(k,o,m.mean().round(3),os.path.getsize(p))
print(t)
