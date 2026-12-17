import sys,math; sys.path.insert(0,'.')
from render3q import *
W,Hh=66,66; S=Scene(W,Hh)
M={
 'skin':{'r':R('#4e1a22','#8a2c2e','#b8483a','#d4644a','#ec8a62')},
 'hair':{'r':R('#0a0812','#17142a','#2a2640','#433e5e','#686488'),'rim':1},
 'grn':{'r':R('#0c2430','#134a40','#1f7a4c','#3fa65a','#98d878'),'rim':1},
 'grnd':{'r':R('#08182a','#0f3438','#185e44','#2e8a50','#6cc068')},
 'gold':{'r':R('#3a1a1c','#784416','#be8424','#eabe44','#fff6b0'),'spec':1},
 'stl':{'r':R('#1a1e34','#38425e','#6a7a98','#aabace','#f6fcff'),'spec':1},
 'wood':{'r':R('#24100e','#4a2614','#784420','#a66a32','#d29a56')},
 'red':{'r':R('#36081a','#741020','#b42428','#e44e38','#ffa070')},
 'wht':{'r':R('#4e5070','#9294b0','#c8ccdc','#eceef6','#ffffff')},
}
flat=lambda k:(lambda x,y,n:(lambda a,b,c:(a/math.sqrt(a*a+b*b+c*c),b/math.sqrt(a*a+b*b+c*c),c/math.sqrt(a*a+b*b+c*c)))(n[0]*k,n[1]*k,n[2]))
# 뒤로 날리는 두건 끈
S.capsule(14,20,2,6,36,2,2.4,1.6,'grnd'); S.capsule(16,22,3,10,40,3,1.8,1.2,'grn')
# 상체(어깨선 아래 잘림)
S.ellipsoid(31,64,0,23,20,12,'grn',nmod=lambda x,y,n:(n[0],n[1]+(-.45 if y%3==0 else .25 if y%3==2 else 0),n[2]))
for y in range(46,66):
    for x in range(8,56):
        if (x+(y//3)*2)%4==0 and y%3==1: S.shade(x,y,-1)
# 흰 속깃 + 금 테 (V)
for i in range(12):
    S.put(29+i*.45,43+i,14,'wht',(-.3,0,.95)); S.put(30+i*.45,43+i,14,'wht',(0,0,1))
    S.put(28+i*.45,43+i,14,'gold',(-.2,-.3,.9))
# 견갑(앞쪽 오른쪽 크게)
S.ellipsoid(49,50,12,9,6.5,7,'gold',nmod=lambda x,y,n:(n[0],n[1]+(-.5 if y%3==0 else .2),n[2]))
S.ellipsoid(13,50,4,7,5.5,5,'gold',nmod=lambda x,y,n:(n[0],n[1]+(-.5 if y%3==0 else .2),n[2]))
for x in range(41,58): S.put(x,56+(x-49)**2*.02,14,'red',(0,.3,.9))
# 무기 자루 + 손
for y in range(4,66): S.put(55,y,24,'wood',(-.6,0,.8)); S.put(56,y,24,'wood',(.3,0,.95)); S.put(57,y,24,'wood',(.9,0,.4))
S.capsule(50,58,16,55,60,22,4.5,3.8,'grn')
S.ellipsoid(56,58,26,3.6,3.4,3,'skin'); S.px(54,57,(110,30,34)); S.px(54,59,(110,30,34))
# 언월도 날
for y in range(0,22):
    for x in range(56,66):
        d1=math.hypot(x-52,y-10); d2=math.hypot(x-49,y-9.5)
        if d1<=13.5 and d2>12.6: S.put(x,y,25,'stl',(.2 if y<9 else .5,-.5 if y<9 else .3,.8))
for y in range(0,8): S.put(56,y,25,'stl',(.4,-.4,.8))
S.ellipsoid(56,21,26,3.6,2.4,2,'gold'); S.ellipsoid(56,8,26,1.8,1.5,1,'gold')
S.capsule(58,23,25,61,31,25,1.8,1.2,'red'); S.capsule(59,23,25,63,29,25,1.3,.9,'red')
# 머리(대두)
def headmat(x,y,nx,ny):
    if y<=16+nx*1.6: return 'grn'
    if nx<-.42: return 'hair'
    return 'skin'
S.ellipsoid(31,27,20,17,16,14,headmat,nmod=lambda x,y,n:flat(.6)(x,y,n) if S.m[y][x] is None or True else n)
# 두건
S.ellipsoid(31,16,22,18,11,12,'grn',clip=lambda x,y,nx,ny:y<=16+nx*1.6)
for x in range(13,50):
    yb=16+(x-31)*.09
    S.put(x,yb,35,'gold',(0,-.5,.85)); S.put(x,yb+1,35,'gold',(0,.1,1)); S.put(x,yb+2,35,'gold',(0,.5,.85))
S.ellipsoid(37,17,36,2.4,2,1,'gold'); S.px(37,17,(220,40,40),36,'red'); S.px(36,16,(255,200,180),36,'red')
S.ellipsoid(27,5,24,5,4,4,'grn')
for x in (22,30,39): 
    for y in range(8,15): S.shade(x+(y-8)*.2,y,-1)
# 귀 + 옆머리
S.ellipsoid(16,29,28,2.4,3.2,2,'skin',nmod=flat(.6))
for y in range(19,36):
    for x in (19,20,21): S.put(x,y,30,'hair',(-.5+.3*(x-19),0,.85))
# 눈썹(짧고 굵게, 관우답게 엄하게)
for (x,y) in [(29,22),(30,22),(31,21),(32,21),(33,21)]: S.px(x,y,(18,10,22),36,'hair'); S.px(x,y+1,(18,10,22),36,'hair')
for (x,y) in [(39,21),(40,21),(41,21),(42,22)]: S.px(x,y,(18,10,22),36,'hair'); S.px(x,y+1,(18,10,22),36,'hair')
# 눈(레고식 검은 타원 + 하이라이트)
def eye(x0,w):
    for y in range(25,30):
        for x in range(x0,x0+w):
            if (y in (25,29)) and (x in (x0,x0+w-1)) and w>2: continue
            S.px(x,y,(20,12,22),36,'hair')
    S.px(x0+(1 if w>2 else 0),26,(255,255,255),36,'hair')
eye(30,4); eye(40,3)
# 볼 홍조 + 코 끝
for x in (29,30,31): S.px(x,31,(232,120,100),36,'skin')
S.px(47,28,(150,50,44),36,'skin')
# 콧수염 + 긴 수염
for i in range(7): S.px(35+i,33+i*.25,(38,34,58),38,'hair'); S.px(35-i*.8,33+i*.4,(38,34,58),38,'hair')
S.px(35,33,(38,34,58),38,'hair')
bn=lambda x,y,n:(n[0]+math.sin(x*1.7+y*.3)*.45,n[1],n[2])
S.capsule(36,38,34,37,52,34,6.5,4,'hair',nmod=bn)
S.capsule(37,52,34,38,66,34,4,2,'hair',nmod=bn)
for y in range(37,64,3): S.px(36+(y-37)*.07,y,(92,86,124),40,'hair'); S.px(39,y+1,(70,66,98),40,'hair')
out=S.render(M); save(out,'gyb.png',8); save(out,'gyb_1.png',1)
