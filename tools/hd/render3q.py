# 3/4(45도) 도트 렌더러: 기본 도형에 법선·깊이를 기록 → 광원 음영(색조 이동 5단) + 차폐 그림자 + 선택 외곽선
import math
from PIL import Image
def H(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
def R(*h): return [H(x) for x in h]
class Scene:
    def __init__(s,w,h,light=(.5,-.65,.57)):
        s.w,s.h=w,h; n=math.sqrt(sum(v*v for v in light)); s.L=tuple(v/n for v in light)
        s.m=[[None]*w for _ in range(h)]; s.z=[[-1e9]*w for _ in range(h)]; s.n=[[(0,0,1)]*w for _ in range(h)]
        s.ov={}  # 고정 색 덮어쓰기(눈 등)
        s.tone={} # 톤 보정
    def put(s,x,y,z,mat,n):
        x,y=int(x),int(y)
        if 0<=x<s.w and 0<=y<s.h and z>=s.z[y][x]: s.z[y][x]=z; s.m[y][x]=mat; s.n[y][x]=n; s.ov.pop((x,y),None); s.tone.pop((x,y),None)
    def ellipsoid(s,cx,cy,cz,rx,ry,rz,mat,clip=None,nmod=None):
        for y in range(int(cy-ry)-1,int(cy+ry)+2):
            for x in range(int(cx-rx)-1,int(cx+rx)+2):
                nx=(x+.5-cx)/rx; ny=(y+.5-cy)/ry; d=nx*nx+ny*ny
                if d>1: continue
                nz=math.sqrt(1-d)
                if clip and not clip(x,y,nx,ny): continue
                m=mat(x,y,nx,ny) if callable(mat) else mat
                if m is None: continue
                n=(nx,ny,nz)
                if nmod: n=nmod(x,y,n)
                s.put(x,y,cz+nz*rz,m,n)
    def capsule(s,x0,y0,z0,x1,y1,z1,r0,r1,mat,nmod=None):
        dx,dy=x1-x0,y1-y0; L2=dx*dx+dy*dy or 1
        for y in range(int(min(y0,y1)-max(r0,r1))-1,int(max(y0,y1)+max(r0,r1))+2):
            for x in range(int(min(x0,x1)-max(r0,r1))-1,int(max(x0,x1)+max(r0,r1))+2):
                t=max(0,min(1,((x+.5-x0)*dx+(y+.5-y0)*dy)/L2)); px,py=x0+dx*t,y0+dy*t; r=r0+(r1-r0)*t
                ex,ey=(x+.5-px)/r,(y+.5-py)/r; d=ex*ex+ey*ey
                if d>1: continue
                nz=math.sqrt(1-d); n=(ex,ey,nz)
                if nmod: n=nmod(x,y,n)
                s.put(x,y,z0+(z1-z0)*t+nz*r,mat,n)
    def poly(s,pts,z,mat,n=(0,0,1),nmod=None):
        xs=[p[0] for p in pts]; ys=[p[1] for p in pts]
        for y in range(int(min(ys)),int(max(ys))+1):
            for x in range(int(min(xs)),int(max(xs))+1):
                if s._inside(x+.5,y+.5,pts): s.put(x,y,z(x,y) if callable(z) else z,mat,nmod(x,y,n) if nmod else n)
    @staticmethod
    def _inside(x,y,pts):
        c=False; j=len(pts)-1
        for i in range(len(pts)):
            xi,yi=pts[i]; xj,yj=pts[j]
            if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi)+xi: c=not c
            j=i
        return c
    def px(s,x,y,col,z=None,mat=None):
        x,y=int(x),int(y)
        if 0<=x<s.w and 0<=y<s.h:
            if mat: s.m[y][x]=mat; s.z[y][x]=z if z is not None else s.z[y][x]
            s.ov[(x,y)]=col
    def shade(s,x,y,t): s.tone[(int(x),int(y))]=t
    def render(s,M,outline=True):
        w,h=s.w,s.h; L=s.L; out=[[None]*w for _ in range(h)]; T=[[0]*w for _ in range(h)]
        for y in range(h):
            for x in range(w):
                m=s.m[y][x]
                if m is None: continue
                nx,ny,nz=s.n[y][x]; dif=nx*L[0]+ny*L[1]+nz*L[2]
                spec=M[m].get('spec',0); v=.18+.82*max(0,dif)
                # 차폐 그림자: 광원 쪽으로 더 앞에 있는 물체가 있으면 어둡게
                for k in (1,2,3):
                    xx,yy=int(x+k*(1 if L[0]>0 else -1)*.8),int(y-k)
                    if 0<=xx<w and 0<=yy<h and s.m[yy][xx] is not None and s.z[yy][xx]>s.z[y][x]+3 and s.m[yy][xx]!=m: v*=.62; break
                # 뒤쪽 림라이트
                rim=M[m].get('rim',0) and nx<-.75 and v<.5
                t=0 if v<.22 else 1 if v<.45 else 2 if v<.7 else 3 if v<.9 else 4
                if rim: t=max(t,2)
                if spec and dif>.93: t=4
                t+=s.tone.get((x,y),0); t=max(0,min(4,t)); T[y][x]=t
                out[y][x]=s.ov.get((x,y)) or M[m]['r'][t]
        if outline:
            # 내부 선: 깊이 차가 크면 뒤쪽 픽셀을 가장 어두운 톤으로
            for y in range(h):
                for x in range(w):
                    m=s.m[y][x]
                    if m is None or (x,y) in s.ov: continue
                    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                        xx,yy=x+dx,y+dy
                        if 0<=xx<w and 0<=yy<h and s.m[yy][xx] is not None and s.m[yy][xx]!=m and s.z[yy][xx]>s.z[y][x]+4:
                            out[y][x]=M[m]['r'][0]; break
            # 바깥 선택 외곽선(sel-out): 이웃 재질의 어두운 톤, 광원 쪽은 한 톤 밝게
            add={}
            for y in range(h):
                for x in range(w):
                    if s.m[y][x] is not None: continue
                    for dx,dy in ((0,1),(-1,0),(1,0),(0,-1)):
                        xx,yy=x+dx,y+dy
                        if 0<=xx<w and 0<=yy<h and s.m[yy][xx] is not None:
                            r=M[s.m[yy][xx]]['r']; lit=(dx<0 and L[0]>0) or dy>0
                            add[(x,y)]=r[1] if lit and T[yy][xx]>=3 else M[s.m[yy][xx]].get('ol',r[0]); break
            for (x,y),c in add.items(): out[y][x]=c
        return out
def save(out,path,z=1):
    h=len(out); w=len(out[0]); im=Image.new('RGBA',(w,h),(0,0,0,0))
    for y in range(h):
        for x in range(w):
            if out[y][x]: im.putpixel((x,y),out[y][x]+(255,))
    im.resize((w*z,h*z),Image.NEAREST).save(path); return im
