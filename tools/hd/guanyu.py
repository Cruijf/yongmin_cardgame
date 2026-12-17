import sys,math; sys.path.insert(0,'.')
from render3q import *
W,Hh=58,68; S=Scene(W,Hh)
M={
 'skin':{'r':R('#4e1a22','#8a2c2e','#b8483a','#d8684a','#f09468')},
 'hair':{'r':R('#0a0812','#17142a','#2a2640','#433e5e','#686488'),'rim':1},
 'grn':{'r':R('#0c2430','#134a40','#1f7a4c','#3fa65a','#98d878'),'rim':1},
 'grnd':{'r':R('#08182a','#0f3438','#185e44','#2e8a50','#6cc068')},
 'gold':{'r':R('#3a1a1c','#784416','#be8424','#eabe44','#fff6b0'),'spec':1},
 'stl':{'r':R('#1a1e34','#38425e','#6a7a98','#aabace','#f6fcff'),'spec':1},
 'wood':{'r':R('#24100e','#4a2614','#784420','#a66a32','#d29a56')},
 'red':{'r':R('#36081a','#741020','#b42428','#e44e38','#ffa070')},
 'boot':{'r':R('#0e0a12','#1e1620','#34262e','#4e3c44','#745c62')},
 'wht':{'r':R('#4e5070','#9294b0','#c8ccdc','#eceef6','#ffffff')},
}
# 망토(가장 뒤)
S.poly([(17,30),(25,31),(20,61),(9,61),(8,56),(11,44)],0,'grnd',nmod=lambda x,y,n:(math.sin(x*.9+y*.1)*.5-.3,.1,.8))
# 왼팔(뒤쪽)
S.capsule(17,33,7,13,43,7,3.2,2.6,'grn'); S.ellipsoid(13,45,8,2.4,2.4,2,'skin')
# 다리·장화
S.capsule(21,56,8,20,63,8,2.8,2.6,'boot'); S.capsule(30,56,10,31,63,10,2.8,2.6,'boot')
S.capsule(20,64,8,23,64,8,2,2,'boot'); S.capsule(31,64,10,35,64,10,2,2,'boot')
# 치마(주름)
S.poly([(15,44),(35,44),(40,58),(11,58)],lambda x,y:11+(x-25)*.15,'grn',nmod=lambda x,y,n:(math.sin(x*1.1+y*.08)*.55,.15,.8))
for x in range(12,40):
    S.shade(x,57,-1)
# 몸통: 녹포 + 가슴 비늘갑
def torso(x,y,nx,ny): return 'grn'
def scales(x,y,n):
    if S.m[y][x]=='gold' or True:
        k=(y%3); return (n[0],n[1]+(-.5 if k==0 else .35 if k==2 else 0),n[2])
S.ellipsoid(25,37,0,10.5,10,8,torso,nmod=scales)
for y in range(36,44):
    for x in range(15,36):
        if (x+(y//3)*2)%4==0 and y%3==1: S.shade(x,y,-1)
        if (x+(y//3)*2)%4==2 and y%3==0: S.shade(x,y,1)
# 흰 속깃 V
for i in range(7): S.px(26+i*.55,29+i,(236,238,246),20,'wht'); S.px(25+i*.55,29+i,(200,204,220),20,'wht')
# 갑옷 테두리(금) 가슴 사선
for i in range(14): S.put(16+i*.9,33+i*.45,19,'gold',(0,-.3,.95))
# 허리띠
for x in range(14,37):
    S.put(x,44,19,'gold',(0,-.6,.8)); S.put(x,45,19,'gold',(0,.5,.85))
S.ellipsoid(31,44.5,19,2.2,2,1.5,'gold'); S.px(31,44,(255,90,60))
# 금 견갑(앞 오른쪽 크게, 뒤 왼쪽 작게)
S.ellipsoid(34,31,14,6,4.5,5,'gold',nmod=lambda x,y,n:(n[0],n[1]+(-.4 if y%2==0 else .2),n[2]))
S.ellipsoid(16,31,4,4.5,3.8,4,'gold')
# 오른팔(앞)·손
S.capsule(35,33,16,40,40,20,3.2,2.6,'grn')
# 청룡언월도 자루
for y in range(4,67): S.put(42,y,21,'wood',(-.6,0,.8)); S.put(43,y,21,'wood',(.3,0,.95)); S.put(44,y,21,'wood',(.9,0,.4))
S.ellipsoid(42.5,40,23,2.8,2.6,2.5,'skin')
for y in (39,41): S.px(41,y,(110,30,34))
# 날(초승달, 앞쪽으로)
for y in range(0,19):
    for x in range(43,58):
        d1=math.hypot(x-41,y-8); d2=math.hypot(x-38.5,y-7.5)
        if d1<=11.5 and d2>10.6: S.put(x,y,22,'stl',(.2 if y<6 else .5,-.5 if y<6 else .3,.8))
for y in range(0,7): S.put(43,y,22,'stl',(.4,-.4,.8))
S.ellipsoid(43,18,23,3.2,2.2,2,'gold'); S.ellipsoid(43,6.5,23,1.6,1.4,1,'gold')
S.capsule(44,20,22,46,27,22,1.6,1.1,'red'); S.capsule(45,20,22,48,25,22,1.2,.9,'red')
# 머리
def headmat(x,y,nx,ny):
    if y<=12+nx*1.2: return 'grn'   # 두건 영역
    if nx<-.28: return 'hair'
    return 'skin'
S.ellipsoid(27,20,20,12.5,11.5,10,headmat)
# 두건: 위로 솟은 덮개 + 금 띠 + 뒤로 날리는 끈
S.ellipsoid(27,12,21,13,8,9,'grn',clip=lambda x,y,nx,ny:y<=12+nx*1.2)
for x in range(15,40):
    yb=12+(x-27)*.1
    S.put(x,yb,31,'gold',(0,-.5,.85)); S.put(x,yb+1,31,'gold',(0,.45,.85))
S.ellipsoid(24,5,22,3.6,3,3,'grn')

S.capsule(16,13,18,9,22,14,1.3,.9,'grn'); S.capsule(16,14,17,11,25,13,1,.8,'grnd')
# 귀(옆머리 사이)
S.ellipsoid(19,22,26,1.8,2.4,1.5,'skin')
# 옆머리(구레나룻)
for y in range(17,27): S.put(21,y,29,'hair',(-.3,0,.9)); S.put(22,y,29,'hair',(.2,0,.95))
# 눈썹(굵고 꼬리가 올라감)
for i,(x,y) in enumerate([(25,18),(26,17),(27,17),(28,17),(29,18)]): S.px(x,y,(18,10,22),31,'hair')
for (x,y) in [(33,18),(34,17),(35,17),(36,18)]: S.px(x,y,(18,10,22),31,'hair')
# 봉안(가늘고 긴 눈) - 가까운 눈 크게, 먼 눈 좁게
for x in range(25,30): S.px(x,20,(20,8,18),31,'hair')
S.px(26,21,(34,18,30),31,'hair'); S.px(27,21,(255,255,255),31,'hair'); S.px(28,21,(34,18,30),31,'hair'); S.px(29,21,(150,60,50),31,'skin')
for x in range(33,37): S.px(x,20,(20,8,18),31,'hair')
S.px(34,21,(34,18,30),31,'hair'); S.px(35,21,(255,255,255),31,'hair')
# 코(옆선 돌출) + 볼 음영
S.px(38,22,(184,72,58),31,'skin'); S.px(39,22,(120,40,40),31,'skin'); S.px(37,23,(120,40,40),31,'skin')
# 수염: 콧수염 + 길고 갈라진 미염(앞쪽)
for i in range(5): S.px(32+i,26+i*.3,(38,34,58),32,'hair'); S.px(32-i*.7,26+i*.5,(38,34,58),32,'hair')
def beard_n(x,y,n): return (n[0]+math.sin(x*1.7+y*.3)*.45,n[1],n[2])
S.capsule(32,30,30,34,41,30,4.2,2.6,'hair',nmod=beard_n)
S.capsule(34,41,30,35,51,30,2.6,1,'hair',nmod=beard_n)
for y in range(31,50,3): S.px(33+(y-31)*.1,y,(92,86,124),33,'hair')
S.px(34,30,(70,66,98),33,'hair'); S.px(30,33,(70,66,98),33,'hair')
out=S.render(M); im=save(out,'gy3.png',10); save(out,'gy3_1.png',1)
