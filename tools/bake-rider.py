#!/usr/bin/env python3
"""Bake the player rider: demo/look/rider.js + demo/look/img/rider_*.webp

  mkdir work && cd work
  npm pack ara3d-data@1.4.0 && tar xzf ara3d-data-1.4.0.tgz   # CC0-1.0, see package/assets/LICENSE.txt
  npm i meshoptimizer@1.3.0                                    # MIT, build time only
  pip install numpy scipy numba matplotlib pillow trimesh embreex
  python3 /path/to/tools/bake-rider.py work

Steps: morph the MakeHuman base (CC0) into a slim young man, pose it on the
scooter, sew and simulate a kurta from a flat pattern, bake folds / seams / skin /
beard, decimate, pack. Edit RUNTIME below for the in-game behaviour."""
import sys,os
WORK=os.path.abspath(sys.argv[1] if len(sys.argv)>1 else 'work')+'/';REPO=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(WORK+'w',exist_ok=True);os.chdir(WORK)
SRC={}
SRC['mh.py']=r'''import gzip,json,struct,numpy as np
import os
A=os.path.join(os.getcwd(),'package/assets/')
def rd(f):
    b=gzip.open(A+f,'rb').read();n=struct.unpack('<I',b[4:8])[0];j=json.loads(b[8:8+n]);o=8+n
    T={'Uint32Array':'<u4','Uint16Array':'<u2','Uint8Array':'u1','Float32Array':'<f4'}
    # arrays start aligned to 4 after header
    for base in (o,(o+3)//4*4,(o+7)//8*8):
        last=j['arrays'][-1]
        if base+last['offset']+last['length']*np.dtype(T[last['type']]).itemsize==len(b):break
    return j['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],base+a['offset']) for a in j['arrays']}
BM,B=rd('base.pack')
TM,TG=rd('targets.pack')
def target(n):
    s,c,q=TM['targets'][n];sl=slice(s,s+c)
    f=lambda k:((TG[k+'lo'][sl].astype(np.int32)|(TG[k+'hi'][sl].astype(np.int32)<<8)).astype(np.uint16).view(np.int16))*q
    return np.cumsum(TG['idx'][sl].astype(np.int64)),np.cumsum(np.stack([f('x'),f('y'),f('z')],1),0)
def morph(d):
    P=B['positions'].reshape(-1,3).astype(float).copy()
    for n,w in d.items():
        i,v=target(n);np.add.at(P,i,v*w)
    return P
def fit(f,P):
    m,a=rd(f);r=a['refs'].reshape(-1,3);w=a['weights'].reshape(-1,3);of=a['offsets'].reshape(-1,3)
    s=[abs(P[p][k]-P[q][k])/d for k,(p,q,d) in enumerate(m['scale'])]
    V=(P[r]*w[:,:,None]).sum(1)+of*np.array(s)
    return m,a,V
'''
SRC['pose.py']=r'''import sys,os;sys.path.insert(0,os.getcwd())
import mh,numpy as np
from scipy.spatial.transform import Rotation as Ro
MOR={'macrodetails/caucasian-male-young':.45,'macrodetails/asian-male-young':.25,'macrodetails/african-male-young':.3,
'macrodetails/universal-male-young-averagemuscle-minweight':.55,
'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.4}
P0=mh.morph(MOR)
S=1.95/(P0[:13380,1].max()-P0[:13380,1].min())
FL=np.array([-1,1,-1.])*S
def tog(V):return V*FL
REST=tog(P0)
J={k:REST[v].mean(0) for k,v in mh.BM['joints'].items()}
BN=[b['name'] for b in mh.BM['bones']];PAR=[b['parent'] for b in mh.BM['bones']]
HD=np.array([J[b['head']] for b in mh.BM['bones']]);TL=np.array([J[b['tail']] for b in mh.BM['bones']])
ix={n:i for i,n in enumerate(BN)}
order=[];
def _o(n):
    order.append(ix[n])
    for i,p in enumerate(PAR):
        if p==n:_o(BN[i])
_o(PAR.index(None)==-1 or BN[PAR.index(None)])
# dense weights
wo,wb,wv=(mh.B[k] for k in('wOff','wBone','wVal'))
WT=np.zeros((len(REST),len(BN)));
for v in range(len(REST)):WT[v,wb[wo[v]:wo[v+1]]]=wv[wo[v]:wo[v+1]]
WT/=WT.sum(1,keepdims=True)+1e-9
h=lambda n:HD[ix[n]]
nz=lambda v:v/np.linalg.norm(v)
def frame(d,p):
    d=nz(d);p=nz(p-d*p.dot(d));return np.stack([d,p,np.cross(d,p)],1)
def E(x=0,y=0,z=0):return Ro.from_euler('YXZ',[y,x,z],degrees=True).as_matrix()
def ik(H,T,a,b,pole):
    d=T-H;L=np.linalg.norm(d);r=L/(a+b)
    if L>.999*(a+b):L=.999*(a+b)
    d=nz(d);c=(a*a+L*L-b*b)/(2*a*L);p=nz(pole-d*pole.dot(d))
    return H+d*a*c+p*a*np.sqrt(max(0,1-c*c)),r
GRIP=np.array([.42,1.2225,-1.225])
OPT=dict(pel=np.array([.02,0,-.525]),hipratio=.98,aL=np.array([-.125,0,-.70]),aR=np.array([.13,0,-.33]),yL=5.,yR=-20.,gx=.395)
SOLE=.0 # set after shoes: ankle height above sole
def solve(o=OPT,ankY=.1,log=False):
    R={}
    R['root']=E(-3,-9,1.5)
    for n,x,y,z in(('spine05',-3,-8,1),('spine04',-4,-7,.0),('spine03',-6,-6,-.6),('spine02',-9,-5,-1),('spine01',-12,-4,-1),('neck01',-17,-2,-.5),('neck02',-19,-1,0),('neck03',-17,0,0),('head',-7,1.5,1)):R[n]=E(x,y,z)
    rt=h('root')
    # forward-kin helper for spine only
    pos={}
    def fk(R,rp):
        X=np.zeros((len(BN),3));G=np.zeros((len(BN),3,3))
        for i in order:
            p=PAR[i]
            if p is None:G[i]=R.get(BN[i],np.eye(3));X[i]=rp
            else:
                j=ix[p];G[i]=R.get(BN[i],G[j]);X[i]=X[j]+G[j]@(HD[i]-HD[j])
        return X,G
    # pelvis height from the weight-bearing rear leg
    a=np.linalg.norm(h('lowerleg01.R')-h('upperleg01.R'));b=np.linalg.norm(h('foot.R')-h('lowerleg01.R'))
    rp=o['pel'].copy();rp[1]=.95*S
    AR=o['aR']+[0,ankY,0];AL=o['aL']+[0,ankY,0]
    for _ in range(30):
        X,G=fk(R,rp);H=X[ix['upperleg01.R']];d=AR-H;L=o['hipratio']*(a+b);y=np.sqrt(L*L-d[0]**2-d[2]**2);rp[1]+=(AR[1]+y)-H[1]
    for s,A,yaw in(('.L',AL,o['yL']),('.R',AR,o['yR'])):
        X,G=fk(R,rp);H=X[ix['upperleg01'+s]];sx=-1 if s=='.L' else 1
        K,r=ik(H,A,a,b,np.array([sx*.12+np.sin(-np.radians(yaw))*.6,0,-1.]))
        if log:print('leg',s,round(r,3))
        rp1=np.array([0,0,-1.]);f=lambda u,w:frame(u,w)
        kn=K-(H+A)/2
        R0=frame(h('lowerleg01'+s)-h('upperleg01'+s),rp1);R1=frame(h('foot'+s)-h('lowerleg01'+s),rp1)
        pw=np.array([sx*.1-np.sin(np.radians(yaw))*.7,0,-1.])
        up=frame(K-H,pw)@R0.T;lo=frame(A-K,pw)@R1.T
        for n in('upperleg01','upperleg02'):R[n+s]=up
        for n in('lowerleg01','lowerleg02'):R[n+s]=lo
        # rest feet splay outwards; yaw relative to straight ahead
        td=h('toe3-1'+s)-h('foot'+s);ry=np.degrees(np.arctan2(-td[0],-td[2]))
        R['foot'+s]=E(0,yaw-ry,0)
    sR={}
    for s in('.L','.R'):
        sx=-1 if s=='.L' else 1
        ch=R['spine01'];R['clavicle'+s]=E(0,sx*7,-sx*3)@ch;R['shoulder01'+s]=E(0,sx*12,-sx*5)@ch
        X,G=fk(R,rp);H=X[ix['upperarm01'+s]]
        # hand
        w,m3=h('wrist'+s),h('finger3-1'+s);k=h('finger5-1'+s)-h('finger2-1'+s)
        kt=nz(np.array([sx,.05,.10]));dt=nz(np.array([-sx*.02,-.10 ,-1.]))
        HR=frame(dt,kt)@frame(m3-w,k).T
        th=np.radians(14);rr=.068
        mcp=np.array([sx*o['gx'],GRIP[1]+rr*np.cos(th),GRIP[2]-rr*np.sin(th)+.004])
        W=mcp-HR@(m3-w)
        ua=np.linalg.norm(h('lowerarm01'+s)-h('upperarm01'+s));la=np.linalg.norm(w-h('lowerarm01'+s))
        pole=np.array([sx*.42,-1,.35])
        K,r=ik(H,W,ua,la,pole)
        if log:print('arm',s,'reach',round(r,3),'shoulder',H.round(3),'elbow',K.round(3),'wrist',W.round(3))
        ep=nz(K-(H+W)/2)
        U=frame(K-H,ep)@frame(h('lowerarm01'+s)-h('upperarm01'+s),np.array([0,-.25,1.])).T
        F0=frame(W-K,ep)@frame(w-h('lowerarm01'+s),np.array([0,-.25,1.])).T
        # forearm twist towards the hand
        rel=HR@F0.T;ax=nz(W-K);rv=Ro.from_matrix(rel);q=rv.as_quat();tw=2*np.arctan2(q[:3].dot(ax),q[3]);tw=(tw+np.pi)%(2*np.pi)-np.pi
        if log:print('twist',round(np.degrees(tw),1))
        sh=R['shoulder01'+s];
        q0=Ro.from_matrix(U@sh.T);v=q0.as_quat();ua_ax=nz(K-H);t2=2*np.arctan2(v[:3].dot(ua_ax),v[3]);t2=(t2+np.pi)%(2*np.pi)-np.pi
        R['upperarm01'+s]=Ro.from_rotvec(-ua_ax*t2*.6).as_matrix()@U
        R['upperarm02'+s]=U
        R['lowerarm01'+s]=Ro.from_rotvec(ax*tw*.3).as_matrix()@F0
        R['lowerarm02'+s]=Ro.from_rotvec(ax*tw*.72).as_matrix()@F0
        R['wrist'+s]=HR
        kx=nz(np.array([-1.,0,0])) # +pitch down about -x
        for f in range(2,6):
            e=(f-3)*3
            for j,ang in((1,42+e),(2,96+e),(3,140+e)):
                R['finger%d-%d%s'%(f,j,s)]=Ro.from_rotvec(np.array([-1.,0,0])*np.radians(ang)).as_matrix()@HR
        ty=np.radians(30)*sx
        for j,ang,yw in((1,38,-8),(2,62,-14),(3,88,-14)):
            R['finger1-%d%s'%(j,s)]=E(-ang,0,0)@E(0,-sx*yw,0)@HR
    return R,rp,fk
RV=None
def posed(R,rp,fk,s,V,W):
    if s<1:
        X0,G=fk(R,rp)
        Rs={BN[i]:Ro.from_rotvec(Ro.from_matrix(G[i]).as_rotvec()*s).as_matrix() for i in range(len(BN))}
        rs=rp
        X,G=fk(Rs,rs)
    else:X,G=fk(R,rp)
    T=X-np.einsum('nij,nj->ni',G,HD)
    M=np.concatenate([G,T[:,:,None]],2)
    A=np.einsum('vb,bij->vij',W,M)
    return np.einsum('vij,vj->vi',A[:,:,:3],V)+A[:,:,3],X,G
def proxy(name):
    m,a,V=mh.fit('proxies/'+name+'.pack',P0)
    r=a['refs'].reshape(-1,3);w=a['weights'].reshape(-1,3)
    Wp=np.einsum('vkb,vk->vb',WT[r],np.maximum(w,0));Wp/=Wp.sum(1,keepdims=True)
    n=len(a['faceSizes']);sz=a['faceSizes'].astype(int);fv=a['faceVerts'].reshape(-1,4) if len(a['faceVerts'])==4*n else None
    fu=a['faceUVs'].reshape(-1,4)
    T=[];U=[]
    for q,u,s in zip(fv.astype(int),fu.astype(int),sz):
        for t in range(1,s-1):T.append((q[0],q[t],q[t+1]));U.append((u[0],u[t],u[t+1]))
    return m,tog(V),Wp,np.array(T),np.array(U),a['uvs'].reshape(-1,2).astype(float)
def vnorm(V,T):
    n=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);N=np.zeros_like(V)
    for k in range(3):np.add.at(N,T[:,k],n)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
fv=mh.B['faceVerts'].reshape(-1,4).astype(int);fu=mh.B['faceUVs'].reshape(-1,4).astype(int);kk=(fv<13380).all(1)
BT=np.concatenate([fv[kk][:,[0,1,2]],fv[kk][:,[0,2,3]]]);BU=np.concatenate([fu[kk][:,[0,1,2]],fu[kk][:,[0,2,3]]]);BUV=mh.B['uvs'].reshape(-1,2).astype(float)
def comps(T,n):
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    i=np.r_[T[:,0],T[:,1]];j=np.r_[T[:,1],T[:,2]]
    return connected_components(coo_matrix((np.ones(len(i)),(i,j)),(n,n)),False)[1]
'''
SRC['cloth.py']=r'''from pose import *
import numba as nb,json,time
from scipy.spatial import Delaunay,cKDTree
from matplotlib.path import Path
K=S/.1026  # pattern written for a 1.75 m man
sh=proxy('shoes_shoes01');ANK=h('foot.R')[1]-sh[1][:,1].min()
SOL=solve(ankY=ANK,log=True)
jn=proxy('outfit_male_casualsuit06');jc=comps(jn[3],len(jn[1]));jk=min((jn[1][jc==k,1].mean(),k) for k in set(jc))[1]
# pattern -------------------------------------------------------------
sj,ej=h('upperarm01.R'),h('lowerarm01.R');ang=np.radians(41)
nk=np.array([.082,0.])*K;Sh=np.array([.255,-.085])*K;ca,sa=np.cos(ang),np.sin(ang)
E1=Sh+.29*K*np.array([ca,-sa]);E2=E1+.185*K*np.array([-sa,-ca]);Am=np.array([.30,-.315])*K;HS=np.array([.315,-.72])*K
print('pattern',Sh,E1,E2,Am,'arm ang',np.degrees(ang))
def bez(a,b,c,n):
    t=np.linspace(0,1,n+1)[:,None];return (1-t)**2*a+2*t*(1-t)*b+t*t*c
def lin(a,b,n):return a+(b-a)*np.linspace(0,1,n+1)[:,None]
SP=.0221*K
def n_(a,b):return max(1,int(round(np.linalg.norm(np.array(a)-b)/SP)))
def half(front):
    dep=.088 if front else .022
    neck=bez(np.array([0,-dep*K]),np.array([.066*K,-dep*K]),nk,4 if front else 3)
    top1=lin(nk,Sh,n_(nk,Sh));top2=lin(Sh,E1,n_(Sh,E1));end=lin(E1,E2,n_(E1,E2))
    C=Am+(E2-Am)*.12+np.array([-.0,.0]);und=lin(E2,Am,n_(E2,Am));side=lin(Am,HS,n_(Am,HS))
    hem=bez(HS,HS*[.55,1]+[0,-.045*K],np.array([0,-.785*K]),n_(HS,[0,HS[1]]))
    return neck,top1,top2,end,und,side,hem
def panel(front):
    segs=half(front);names=['neck','sh','sl','end','und','side','hem'];R_=[];tag=[]
    for s,n in zip(segs,names):
        for p in s[:-1]:R_.append(p);tag.append(n)
    R_.append(segs[-1][-1]);tag.append('hem')
    R_=np.array(R_);m=R_.copy()[1:-1][::-1]*[-1,1];mt=tag[1:-1][::-1]
    B_=np.concatenate([R_,m]);tg=tag+[t+'-' for t in mt]
    pa=Path(B_);lo,hi=B_.min(0),B_.max(0);hx=SP;hy=SP*np.sqrt(3)/2;I=[]
    for r,y in enumerate(np.arange(lo[1],hi[1],hy)):
        for x in np.arange(0,hi[0]+hx,hx)+(hx/2 if r%2 else 0):
            for q in({x,-x}):
                if pa.contains_point((q,y)):I.append((q,y))
    I=np.array(I);d=cKDTree(np.concatenate([B_,(B_+np.roll(B_,-1,0))/2])).query(I)[0];I=I[d>.62*SP]
    Q=np.concatenate([B_,I]);T=Delaunay(Q).simplices;c=Q[T].mean(1);T=T[pa.contains_points(c)]
    u_=Q[T[:,1]]-Q[T[:,0]];w_=Q[T[:,2]]-Q[T[:,0]];a=u_[:,0]*w_[:,1]-u_[:,1]*w_[:,0];T=T[np.abs(a)>1e-7];a=a[np.abs(a)>1e-7];T[a<0]=T[a<0][:,::-1]
    return Q,T,len(B_),tg
F=panel(True);B_=panel(False)
# weld seams: same positions on shoulder / sleeve / underarm / side (the last 5 cm of the side stays open as a vent)
nF=len(F[0]);seam=('sh','sl','und','side','end')
kb=cKDTree(F[0][:F[2]]);mp=np.arange(len(B_[0]))+nF;used=[]
for i in range(B_[2]):
    d,j=kb.query(B_[0][i]);
    if d<1e-6:
        y=B_[0][i][1]
        if y<HS[1]+.05*K and abs(B_[0][i][0])>.2:continue
        if F[3][j].startswith('hem') or F[3][j].startswith('neck'):continue
        if F[3][j].startswith('end') and np.abs(np.abs(F[0][j])-np.abs(E1)).max()>1e-6:continue
        mp[i]=j
P2=np.concatenate([F[0],B_[0]]);side=np.r_[np.ones(nF),-np.ones(len(B_[0]))]
T=np.concatenate([F[1],mp[B_[1]]]);TP=np.concatenate([F[1],B_[1]+nF]) # TP: panel verts (uv), T: welded
T[len(F[1]):]=T[len(F[1]):][:,::-1];TP[len(F[1]):]=TP[len(F[1]):][:,::-1]
use=np.unique(T);rm=-np.ones(len(P2),int);rm[use]=np.arange(len(use));T=rm[T]
v2p=use # welded vertex -> a panel vertex
pv2v=np.r_[np.arange(nF),mp];pv2v=rm[pv2v]
print('coarse verts',len(use),'tris',len(T))
def subdiv(T,TP,n,X2):
    ed={};ep={};newT=[];newP=[];P=[*X2]
    par=[]
    def m(a,b):
        k=(min(a,b),max(a,b))
        if k not in ed:ed[k]=n+len(ed);par.append(k)
        return ed[k]
    def mp_(a,b):
        k=(min(a,b),max(a,b))
        if k not in ep:ep[k]=len(P);P.append((P[a]+P[b])/2)
        return ep[k]
    for t,p in zip(T,TP):
        a,b,c=t;x,y,z=m(a,b),m(b,c),m(c,a);newT+=[(a,x,z),(x,b,y),(z,y,c),(x,y,z)]
        a,b,c=p;x,y,z=mp_(a,b),mp_(b,c),mp_(c,a);newP+=[(a,x,z),(x,b,y),(z,y,c),(x,y,z)]
    return np.array(newT),np.array(newP),n+len(ed),np.array(P),np.array(par)
def cons(T,TP,X2):
    L={};opp={}
    for t,p in zip(T,TP):
        for k in range(3):
            a,b,c=t[k],t[(k+1)%3],t[(k+2)%3];l=np.linalg.norm(X2[p[k]]-X2[p[(k+1)%3]]);kk=(min(a,b),max(a,b))
            L.setdefault(kk,[]).append(l);opp.setdefault(kk,[]).append((c,p[(k+2)%3],p[k],p[(k+1)%3]))
    st=[(a,b,np.mean(l)) for (a,b),l in L.items()];be=[]
    for kk,o in opp.items():
        if len(o)==2:
            # flat rest distance of the two opposite corners (hinge unfolded)
            l=np.mean(L[kk]);r=[]
            for c,pc,pa,pb in o:
                A_,B2,C=X2[pa],X2[pb],X2[pc];
                flip=(T is None)
                u=(C-A_).dot(B2-A_)/l;hgt=np.sqrt(max(0,np.dot(C-A_,C-A_)-u*u));r.append((u,hgt))
            # orientation: opposite tris traverse the edge in opposite directions
            du=r[0][0]-(l-r[1][0]);d=np.hypot(du,r[0][1]+r[1][1]);be.append((o[0][0],o[1][0],d))
    return st,be
@nb.njit(cache=True)
def solve_c(X,I,Jx,L,al,lam,w):
    for e in range(len(I)):
        i=I[e];j=Jx[e];d0=X[i,0]-X[j,0];d1=X[i,1]-X[j,1];d2=X[i,2]-X[j,2];l=np.sqrt(d0*d0+d1*d1+d2*d2)+1e-9
        C=l-L[e];s=w[i]+w[j]
        if s==0:continue
        dl=(-C-al[e]*lam[e])/(s+al[e]);lam[e]+=dl;d0*=dl/l;d1*=dl/l;d2*=dl/l
        X[i,0]+=w[i]*d0;X[i,1]+=w[i]*d1;X[i,2]+=w[i]*d2;X[j,0]-=w[j]*d0;X[j,1]-=w[j]*d1;X[j,2]-=w[j]*d2
@nb.njit(cache=True)
def coll(X,Xp,Q,N,th,mu):
    for i in range(len(X)):
        a=X[i,0]-Q[i,0];b=X[i,1]-Q[i,1];c=X[i,2]-Q[i,2];d=a*N[i,0]+b*N[i,1]+c*N[i,2]
        if d<th and a*a+b*b+c*c<.02:
            for k in range(3):X[i,k]+=N[i,k]*(th-d)
            a=X[i,0]-Xp[i,0];b=X[i,1]-Xp[i,1];c=X[i,2]-Xp[i,2];d=a*N[i,0]+b*N[i,1]+c*N[i,2]
            X[i,0]-=mu*(a-d*N[i,0]);X[i,1]-=mu*(b-d*N[i,1]);X[i,2]-=mu*(c-d*N[i,2])
# collision body: skin + trousers, upsampled
mj=jc[jn[3][:,0]]==jk
up=(BT.max(1)<13380)
u_=np.unique(jn[3][mj]);yk=h('lowerleg01.R')[1]-.05
KP=np.r_[REST[:13380,1]>yk,REST[BT[:,1],1]>yk,REST[BT[:,1],1]>yk,jn[1][u_,1]>yk]
def body(s):
    V,X,G=posed(*SOL,s,REST,WT);V=V[:13380];N=vnorm(V,BT)
    Jv,_,_=posed(*SOL,s,jn[1],jn[2]);Jn=vnorm(Jv,jn[3][mj]);u=np.unique(jn[3][mj])
    keep=(V[:,1]>.2)
    c1=(V[BT[:,1]]+V[BT[:,2]])/2;n1=N[BT[:,1]]+N[BT[:,2]];c2=(V[BT[:,1]]+V[BT[:,0]])/2;n2=N[BT[:,1]]+N[BT[:,0]]
    P=np.concatenate([V,c1,c2,Jv[u]]);n=np.concatenate([N,n1,n2,Jn[u]]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    P,n=P[KP],n[KP]
    # loose cloth bridges the small of the back: fill the hollow between blades and seat
    cx=X[ix['spine03']];m=(np.abs(P[:,0]-cx[0])<.17)&(n[:,2]>.15)&(P[:,1]>X[ix['root']][1]-.05)&(P[:,1]<X[ix['spine01']][1]+.02)
    def zc(y):
        k=m&(np.abs(P[:,1]-y)<.03);return P[k,2].max()
    y0,y1=X[ix['root']][1]-.02,X[ix['spine02']][1]+.03;z0,z1=zc(y0)-.004,zc(y1)
    q=P[m];t=np.clip((q[:,1]-y0)/(y1-y0),0,1);tz=z0+(z1-z0)*t-1.6*(q[:,0]-cx[0])**2*1.3;P[m,2]=np.maximum(q[:,2],tz)
    return P,n
def sim(X,T,TP,X2,frames,pose,wind=(0,0,0),thick=.006,bend=7e-4,it=20,V0=None,selfc=False,extra=None,g=-9.8,damp=.985):
    st,be=cons(T,TP,X2);st+=(extra or []);a=np.array([(i,j) for i,j,_ in st+be]);L=np.array([l for *_,l in st]+[l for *_,l in be]);ns=len(st)
    rng=np.random.RandomState(1);o=np.argsort(-X[a[:ns,0],1]+rng.rand(ns)*.03);a[:ns]=a[:ns][o];L[:ns]=L[:ns][o]
    dt=1/60;al=np.r_[np.full(ns,1e-7),np.full(len(be),bend)]/dt**2*1e-0
    w=np.ones(len(X));V=np.zeros_like(X) if V0 is None else V0
    ls=None;t0=time.time()
    for f in range(frames):
        s=pose(f)
        if s!=ls:BP,BNn=body(s);kt=cKDTree(BP);ls=s
        N=vnorm(X,T)
        wv=np.array(wind)*(1+.25*np.sin(f*.13));V=V*damp;V[:,1]+=g*dt;V+=N*(N@wv)[:,None]*dt
        Xp=X.copy();X=X+V*dt
        lam=np.zeros(len(L))
        _,nn=kt.query(Xp,workers=4)
        if selfc and f%2==0:
            pr=cKDTree(X).query_pairs(.011,output_type='ndarray');rl=np.linalg.norm(X0r[pr[:,0]]-X0r[pr[:,1]],axis=1);pr=pr[rl>.035];
        Q_=BP[nn];N_=BNn[nn]
        for k in range(it):
            solve_c(X,a[:,0],a[:,1],L,al,lam,w)
            if k%2==1:
                coll(X,Xp,Q_,N_,thick,.12)
                if selfc and len(pr):
                    dd=X[pr[:,0]]-X[pr[:,1]];l=np.linalg.norm(dd,axis=1)+1e-9;c=np.maximum(0,.010-l)*.35;dd*=(c/l)[:,None]
                    np.add.at(X,pr[:,0],dd);np.add.at(X,pr[:,1],-dd)
        V=(X-Xp)/dt;sp=np.linalg.norm(V,axis=1);V*=np.minimum(1,3/(sp+1e-9))[:,None]
    print('sim',len(X),frames,round(time.time()-t0,1),'rest speed',np.linalg.norm(V,axis=1).mean().round(3));return X,V
if __name__=='__main__':
    # start as an inflated bag around the A-pose body
    nb0=(h('neck01'));cz=lambda x:HD[ix['spine02']][2]+(ej[2]-HD[ix['spine02']][2])*np.clip((np.abs(x)-.15)/(ej[0]-.15),0,1)
    p=P2[v2p];sd=side[v2p]
    bd=np.concatenate([F[0][:F[2]]]);d=cKDTree(bd[[i for i in range(F[2]) if F[3][i].rstrip('-') in('sh','sl','und','side')]]).query(p)[0]
    prof=np.sqrt(np.clip(d/(.13*K),0,1))
    neckY=h('neck01')[1]+.045
    # front faces -z
    X=np.stack([p[:,0]*1.02,neckY+p[:,1],cz(p[:,0])-sd*prof*(.17*K)+.0],1)
    X+=SOL[1]-h('root')
    X,V=sim(X,T,TP,P2,60,lambda f:0.,g=-2.)
    for q in (30,60,90,120,150,200):
        X,V=sim(X,T,TP,P2,q-(q-30 if q<200 else 150) if q<200 else 50,lambda f:min(1.0+.16*np.sin(max(0,min(1,(q-30+f-140)/30))*np.pi),(q-30+f)/140),V0=V);print(X.min(0).round(2),X.max(0).round(2))
    np.savez('w/coarse.npz',X=X,V=V)
    Tf,TPf,n,P2f,par=subdiv(T,TP,len(X),P2)
    X1=np.concatenate([X,(X[par[:,0]]+X[par[:,1]])/2]);X0r=np.concatenate([P2[v2p],np.zeros((0,2))]);X0r=np.c_[X0r,side[v2p]*.0+np.where(side[v2p]>0,0,5)];X0r=np.concatenate([X0r,(X0r[par[:,0]]+X0r[par[:,1]])/2])
    G_=np.array([1.09,1.02]);X1,V=sim(X1,Tf,TPf,P2f*G_,200,lambda f:1.,thick=.008,wind=(0.,0,1.0),bend=2e-4,it=36,selfc=True,extra=cons(T,TP,P2*G_)[0],damp=.97);Lr=np.array([(np.linalg.norm(X1[a]-X1[b])/l) for a,b,l in cons(Tf,TPf,P2f)[0]]);print('stretch',np.percentile(Lr,[0,5,50,95,99,100]),X1.min(0),X1.max(0))
    np.savez('w/kurta.npz',X=X1,Xc=X,Tf=Tf,TPf=TPf,P2f=P2f,T=T,TP=TP,P2=P2,side=side,par=par,v2p=v2p,pv2v=pv2v,nF=nF,bF=F[2],bB=B_[2],tagF=np.array(F[3]),tagB=np.array(B_[3]))
'''
SRC['bake.py']=r'''import sys,os;sys.path.insert(0,os.getcwd())
from cloth import *
import subprocess,trimesh
from PIL import Image,ImageFilter
TX=mh.A+'textures/';W_='w/'
k=np.load(W_+'kurta.npz');Xf=k['X'];Tf,TPf,P2f=k['Tf'],k['TPf'],k['P2f'];T,TP=k['T'],k['TP'];T,TP,Tf,TPf=(q[:,::-1].copy() for q in(T,TP,Tf,TPf));nC=T.max()+1
FK=posed(*SOL,1,REST,WT);BV,BX,BG=FK
def bpose(b,V):i=ix[b];return (V-HD[i])@BG[i].T+BX[i]
# ---- runtime skeleton (names -> MakeHuman bones) ----
RB=['hips','chest','neck','head','clavL','uarmL','farmL','handL','clavR','uarmR','farmR','handR','thighL','shinL','footL','thighR','shinR','footR']
MB=dict(hips='root',chest='spine03',neck='neck01',head='head')
for s in 'LR':MB.update({'clav'+s:'clavicle.'+s,'uarm'+s:'upperarm01.'+s,'farm'+s:'lowerarm01.'+s,'hand'+s:'wrist.'+s,'thigh'+s:'upperleg01.'+s,'shin'+s:'lowerleg01.'+s,'foot'+s:'foot.'+s})
def rb(n):
    s=n[-1] if n[-2:] in('.L','.R') else ''
    if n in('root','spine05') or n.startswith('pelvis'):return 'hips'
    if n.startswith(('spine','breast')):return 'chest'
    if n.startswith('neck'):return 'neck'
    for a,b in(('clavicle','clav'),('shoulder','clav'),('upperarm','uarm'),('lowerarm','farm'),('wrist','hand'),('metacarpal','hand'),('finger','hand'),('upperleg','thigh'),('lowerleg','shin'),('foot','foot'),('toe','foot')):
        if n.startswith(a):return b+s
    return 'head'
M_=np.zeros((len(BN),len(RB)))
for i,n in enumerate(BN):M_[i,RB.index(rb(n))]=1
JP=np.array([BX[ix[MB[b]]] for b in RB])
def top4(w):
    i=np.argsort(-w,1)[:,:4];v=np.take_along_axis(w,i,1);v/=v.sum(1,keepdims=True);v[v<.004]=0;i[v==0]=0;v/=v.sum(1,keepdims=True);return i,v
# ---- raster helper ----
@nb.njit(cache=True)
def raster(UV,T,A,w,hh,out,cov):
    for t in range(len(T)):
        a,b,c=T[t];x0,y0=UV[a,0]*w-.5,UV[a,1]*hh-.5;x1,y1=UV[b,0]*w-.5,UV[b,1]*hh-.5;x2,y2=UV[c,0]*w-.5,UV[c,1]*hh-.5
        D=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(D)<1e-9:continue
        for y in range(max(0,int(min(y0,y1,y2))-1),min(hh,int(max(y0,y1,y2))+3)):
            for x in range(max(0,int(min(x0,x1,x2))-1),min(w,int(max(x0,x1,x2))+3)):
                l1=((x-x0)*(y2-y0)-(x2-x0)*(y-y0))/D;l2=((x1-x0)*(y-y0)-(x-x0)*(y1-y0))/D;l0=1-l1-l2;m=min(l0,l1,l2)
                if m>-.6 and m>cov[y,x]:
                    cov[y,x]=min(m,0.) if m<0 else 1.
                    for k in range(A.shape[2]):out[y,x,k]=l0*A[t,0,k]+l1*A[t,1,k]+l2*A[t,2,k]
def rast(uv,T,attr,w,hh):
    """uv in image space (v down). attr per corner (t,3,k)"""
    out=np.zeros((hh,w,attr.shape[2]));cov=np.full((hh,w),-9.);raster(uv,T,attr,w,hh,out,cov);return out,cov>-5
def fill(im,m,n=24):
    im=im.copy();m=m.copy()
    for _ in range(n):
        s=np.zeros_like(im);c=np.zeros(m.shape)
        for d in((0,1),(0,-1),(1,0),(-1,0)):
            s+=np.roll(im*m[...,None],d,(0,1));c+=np.roll(m,d,(0,1))
        k=(~m)&(c>0);im[k]=s[k]/c[k][:,None];m=m|k
    return im
def blur(a,s):
    r=int(3*s)+1;g=np.exp(-np.arange(-r,r+1)**2/(2*s*s));g/=g.sum()
    a=np.apply_along_axis(lambda v:np.convolve(np.pad(v,r,'edge'),g,'valid'),0,a);return np.apply_along_axis(lambda v:np.convolve(np.pad(v,r,'edge'),g,'valid'),1,a)
def img(f,sz=None):
    i=Image.open(TX+f).convert('RGBA');return np.asarray(i.resize(sz,Image.LANCZOS) if sz else i).astype(float)/255
def uvi(u):u=u.copy();u[:,1]=1-u[:,1];return u   # file uv (v up) -> image space
parts=[]   # dict(name,mat,V,N,uv(image space),T,W,fl,tris target)
# ================= cloth atlas 1024: kurta panels left, trousers + shoe right =================
AW=1024;PXM=1016/(2*.885*K);  # px per metre so both panels stack
front=np.arange(len(P2f))<0
def panel_uv(P,isF):
    u=(P[:,0]+.485*K)*PXM+4;v=(-P[:,1])*PXM+np.where(isF,4,4+.885*K*PXM);return np.stack([u,v],1)/AW
# panel id of every fine panel vertex: propagate through midpoints
pidF=np.zeros(len(P2f),bool);tf=len(TP)
nFt=len(F[1]);pidF[np.unique(TPf[:nFt*4])]=True
UVf=panel_uv(P2f,pidF)
print('kurta right edge px',UVf[:,0].max()*AW,'bottom',UVf[:,1].max()*AW)
yy,xx=np.mgrid[0:AW,0:AW]+.5;px=(xx-4)/PXM-.485*K;isF=yy<4+.885*K*PXM;py=np.where(isF,(yy-4)/PXM,(yy-4)/PXM-.885*K);px/=K;py/=K
def ridge_at(pts,wd,am,x,y,sd):
    pts=np.array(pts,float);t=np.linspace(0,1,60)[:,None];c=(1-t)**2*pts[0]+2*t*(1-t)*pts[1]+t*t*pts[2]
    D_=np.hypot(x[:,None]-c[None,:,0],y[:,None]-c[None,:,1]);i=D_.argmin(1);d=D_.min(1);tt=t[i,0];env=np.sin(np.pi*np.clip(tt*.92+.06,0,1))**.7
    return np.where(sd,am*(np.exp(-(d/wd)**2)-.45*np.exp(-((d-wd*1.9)/(wd*.9))**2))*env,0)
rng=np.random.RandomState(5);Hh=np.zeros((AW,AW));Hv=np.zeros(len(P2f));cre=np.zeros((AW,AW))
def ridge(pts,wd,am,side=None):
    global Hh,Hv
    Hv=Hv+ridge_at(pts,wd,am*2.1,P2f[:,0]/K,-P2f[:,1]/K,pidF==side)
    am=am*2.1
    pts=np.array(pts,float);t=np.linspace(0,1,40)[:,None];c=(1-t)**2*pts[0]+2*t*(1-t)*pts[1]+t*t*pts[2]
    d=np.full((AW,AW),9.);tt=np.zeros((AW,AW))
    for i in range(40):
        q=np.hypot(px-c[i,0],py-c[i,1]);m=q<d;d[m]=q[m];tt[m]=t[i,0]
    env=np.sin(np.pi*np.clip(tt*.92+.06,0,1))**.7;h_=am*np.exp(-(d/wd)**2)*env
    Hh+=np.where(isF==side,h_,0)
for sx in(-1,1):
    j=lambda a:a*rng.uniform(.85,1.15)
    # back: pull lines from the armpit toward the spine and long drapes at the sides
    ridge([(sx*.275,.27),(sx*.17,.27+j(.03)),(sx*.05,.22)],.020,j(.0055),False);ridge([(sx*.28,.31),(sx*.18,.36),(sx*.08,.35+j(.02))],.018,j(.0045),False)
    ridge([(sx*.285,.33),(sx*.21,j(.46)),(sx*.17,j(.62))],.020,j(.0065),False);ridge([(sx*.255,.42),(sx*.245,.56),(sx*j(.25),.74)],.020,j(.007),False);ridge([(sx*j(.10),.50),(sx*.105,.62),(sx*j(.12),.76)],.024,j(.006),False)
    ridge([(sx*.24,.14),(sx*.25,.22),(sx*.285,.31)],.016,j(.005),False)
    ridge([(sx*.27,.27),(sx*.17,.31),(sx*.06,.30)],.020,j(.005),True);ridge([(sx*.28,.33),(sx*.20,.48),(sx*.16,j(.66))],.022,j(.007),True);ridge([(sx*.09,.36),(sx*.10,.52),(sx*j(.09),.74)],.024,j(.006),True)
    for q in(.33,.38,.43):  # sleeve: rings of slack toward the elbow
        for sd in(True,False):ridge([(sx*q,.12+(q-.27)*1.0),(sx*(q-.03),.21+(q-.27)*.8),(sx*(q-.09),.28+(q-.27)*.75)],.011,j(.0035),sd)
ridge([(.02,.40),(-.02,.55),(.015,.74)],.03,.005,False)
nW=Tf.max()+1
from scipy.sparse import coo_matrix as _cm,diags as _dg
_a=np.r_[Tf[:,0],Tf[:,1],Tf[:,2]];_c=np.r_[Tf[:,1],Tf[:,2],Tf[:,0]];_A=_cm((np.ones(len(_a)*2),(np.r_[_a,_c],np.r_[_c,_a])),(nW,nW)).tocsr();_A=_dg(1/np.asarray(_A.sum(1)).ravel())@_A
_x=np.zeros(nW);_y=np.zeros(nW);_x[Tf.ravel()]=np.abs(P2f[TPf.ravel(),0])/K;_y[Tf.ravel()]=-P2f[TPf.ravel(),1]/K
_e=np.zeros(nW,bool);
from collections import Counter as _C
_ec=_C(tuple(sorted(e)) for t in Tf for e in((t[0],t[1]),(t[1],t[2]),(t[2],t[0])));_e[np.unique([k for k,v in _ec.items() if v==1])]=True
# iron out the crumpled side seams, keep the rest almost as simulated
_w=np.clip((_x-.235)/.05,0,1)*np.clip((_y-.27)/.05,0,1)
for _q in range(26):_l=_A@Xf-Xf;_l[_e]*=.0;Xf=Xf+_l*(.55*_w+(.35 if _q<3 else 0))[:,None]
ac=np.zeros(nW);cn=np.zeros(nW);np.add.at(ac,Tf.ravel(),Hv[TPf.ravel()]);np.add.at(cn,Tf.ravel(),1);Xf=Xf+vnorm(Xf,Tf)*(ac/cn)[:,None]
# never sink into the body
_b=np.concatenate([BV[:13380],posed(*SOL,1,jn[1],jn[2])[0]]);_n=np.concatenate([vnorm(BV[:13380],BT),vnorm(posed(*SOL,1,jn[1],jn[2])[0],jn[3])]);_d,_i=cKDTree(_b).query(Xf);_h=((Xf-_b[_i])*_n[_i]).sum(1);_m=(_h<.006)&(_d<.06);Xf[_m]+=_n[_i][_m]*(.006-_h[_m])[:,None]
Nf=vnorm(Xf,Tf);
# low mesh = coarse vertices, taken from the settled fine cloth
Xl=Xf[:nC];Nl=vnorm(Xl,T)
def tan(V,T,uv,TP,Nc):
    e1=V[T[:,1]]-V[T[:,0]];e2=V[T[:,2]]-V[T[:,0]];a=uv[TP[:,1]]-uv[TP[:,0]];b=uv[TP[:,2]]-uv[TP[:,0]];d=a[:,0]*b[:,1]-a[:,1]*b[:,0];d=np.where(np.abs(d)<1e-12,1e-12,d)
    tx=(e1*b[:,1:2]-e2*a[:,1:2])/d[:,None];return tx
UVl=UVf[:len(P2)];tx=tan(Xl,T,UVl,TP,Nl)
vt=np.zeros_like(Xl)
# tangent per welded vertex & panel is discontinuous: do it per panel vertex
pt=np.zeros((len(P2),3))
for c in range(3):np.add.at(pt,TP[:,c],tx)
def tnorm(nf,nl,t):
    t=t-nl*(t*nl).sum(-1,keepdims=True);t/=np.linalg.norm(t,axis=-1,keepdims=True)+1e-9;b=np.cross(nl,t)
    return np.stack([(nf*t).sum(-1),(nf*b).sum(-1),(nf*nl).sum(-1)],-1)
lo=np.concatenate([Nl[T],pt[TP]],2)
L_,cv=rast(UVl,TP,lo,AW,AW);H_,cv2=rast(UVf,TPf,Nf[Tf],AW,AW)
nl=L_[...,:3]/(np.linalg.norm(L_[...,:3],axis=-1,keepdims=True)+1e-9);nh=H_/(np.linalg.norm(H_,axis=-1,keepdims=True)+1e-9)
NM=tnorm(nh,nl,L_[...,3:]);
# bitangent sign: image v grows down the body, three wants +v up; computed below via green flip test
ok=cv&cv2;NM[int(4+.885*K*PXM):,:,1]*=-1;NM[~ok]=[0,0,1]
# ---- sculpted soft folds + tailoring in panel space (metres, x right, y down from neck point) ----
def seam(d,w=.0022,dp=.0016):  # stitched seam: narrow valley with a soft puckered welt
    return -dp*np.exp(-(d/w)**2)+dp*.8*np.exp(-((d-.006)/.004)**2)
ax=np.abs(px);det=np.zeros((AW,AW))
ys=.085+(ax-.255)*0;dsh=(ax-.255-(py-.085)*.16);det+=np.where((py>.02)&(py<.33),seam(dsh),0);cre+=np.where((py>.02)&(py<.33),np.exp(-(dsh/.003)**2)*.30,0)
yo=py-.125-.02*(ax/.25)**2;m=(~isF)&(ax<.25);det+=np.where(m,seam(yo),0);cre+=np.where(m,np.exp(-(yo/.003)**2)*.32,0)
hemY=np.where(ax<.317,.785-.05*(ax/.315)**1.9,9);hd=py-(hemY-.022);det+=seam(hd,.002,.0011);cre+=np.exp(-(hd/.0025)**2)*.2
pl=isF&(py<.33);
for sx in(-1,1):d_=px-sx*.016;det+=np.where(pl,seam(d_*sx,.002,.0014),0);cre+=np.where(pl,np.exp(-(d_/.0025)**2)*.3,0)
d_=py-.33;m=isF&(ax<.017);det+=np.where(m,seam(d_),0);cre+=np.where(m,np.exp(-(d_/.003)**2)*.3,0)
def wn(s,seed):
    r=np.random.RandomState(seed).randn(AW,AW);r=blur(r,s);return r/r.std()
slub=blur(np.random.RandomState(3).randn(AW,AW),.7);slubx=np.apply_along_axis(lambda v:np.convolve(v,np.ones(14)/14,'same'),1,slub);sluby=np.apply_along_axis(lambda v:np.convolve(v,np.ones(14)/14,'same'),0,slub)
crum=wn(9,8)*.00035+wn(4,9)*.00012
Ht=det+crum+(slubx+sluby)*.00022
gx=np.gradient(Ht,axis=1)*PXM;gy=np.gradient(Ht,axis=0)*PXM
NM[...,0]-=gx*NM[...,2];NM[...,1]-=gy*NM[...,2]
NM/=np.linalg.norm(NM,axis=-1,keepdims=True)
# colour: brick red cotton, darker in valleys, calm slub
base=np.array([0x96,0x3E,0x31])/255.
lapl=blur(Hh+crum,3)-blur(Hh+crum,16);sh_=np.clip(1+lapl*42,.76,1.10)
fade=1+.03*wn(60,4)/2+.022*(slubx+sluby)/((slubx+sluby).std())*.6
col=base[None,None]*(sh_*fade*(1-cre))[...,None]
for by in(.12,.185,.25):
    r=np.hypot(px,py-by);b_=np.clip((.0068-r)/.0012,0,1)[...,None]*isF[...,None];col=col*(1-.35*np.clip((.0095-r)/.003,0,1)[...,None]*isF[...,None]);col=col*(1-b_)+np.array([.86,.80,.70])*b_
    for q in(-.0018,.0018):col=np.where(((np.hypot(px-q,py-by)<.0011)&isF)[...,None],.35,col)
    rr=np.clip(r/.0068,0,1.3)
# ---- trousers into the free right column ----
jm=jc[jn[3][:,0]]==jk;jT,jU=jn[3][jm],jn[4][jm];ju=uvi(jn[5]);b0,b1=ju[jU].reshape(-1,2).min(0)-.004,ju[jU].reshape(-1,2).max(0)+.004
X0=int(np.ceil(UVf[:,0].max()*AW))+6;jw=AW-X0-2;jh=int(jw*(b1-b0)[1]/(b1-b0)[0]);jy=4
def crop(f,b0,b1,w,hh):
    i=Image.open(TX+f).convert('RGB');s=np.array(i.size);return np.asarray(i.crop([*(b0*s).astype(int),*(b1*s).astype(int)]).resize((w,hh),Image.LANCZOS)).astype(float)/255
jt=crop('outfit_male_casualsuit06.jpg',b0,b1,jw,jh);jn_=crop('outfit_male_casualsuit06_normal.jpg',b0,b1,jw,jh)*2-1
g=jt.mean(-1);g=g/np.median(g);dn=np.array([0x1b,0x1d,0x28])/255*(.80+.24*np.clip(g,.3,1.6))[...,None]
col[jy:jy+jh,X0:X0+jw]=dn;jn_[...,:2]*=1.0;NM[jy:jy+jh,X0:X0+jw]=jn_*[1,-1,1]   # stored v-down for now
juv=(ju-b0)/(b1-b0)*[jw,jh]/AW+np.array([X0,jy])/AW
# ---- shoe ----
sy=jy+jh+6;sw=min(jw,AW-sy-4);su=uvi(sh[5]);st=img('outfit_shoes01.jpg',(sw,sw))[...,:3];sn=img('outfit_shoes01_normal.jpg',(sw,sw))[...,:3]*2-1
g=st.mean(-1);v,u=np.mgrid[0:sw,0:sw]/sw;sole=(v<.30)|((np.hypot((u-.46)/.46,(v-.62)/.32)>.93));
suede=np.array([0x46,0x46,0x49])/255*(.55+1.05*g/ .42*.5)[...,None];solec=np.array([0x6c,0x66,0x60])/255*(.6+.5*g/.4)[...,None]
sc=np.where(sole[...,None],solec,suede);sock=(u>.83)&(v<.27);sc[sock]=[.05,.05,.06]
col[sy:sy+sw,X0:X0+sw]=np.clip(sc,0,1);NM[sy:sy+sw,X0:X0+sw]=sn*[.7,-.7,1]
suv=su*[sw,sw]/AW+np.array([X0,sy])/AW
print('jeans',X0,jy,jw,jh,'shoe',sy,sw)
okk=cv|(xx>X0-1);col=fill(col,okk,30);NM=fill(NM,okk,30);NM/=np.linalg.norm(NM,axis=-1,keepdims=True)+1e-9
# ================= kurta parts =================
btree=cKDTree(BV[:13380]);W13=WT[:13380]@M_
d,i=btree.query(Xl,k=6);w=1/(d+.01)**2;w/=w.sum(1,keepdims=True);Wk=np.einsum('vk,vkb->vb',w,W13[i])
from scipy.sparse import coo_matrix,diags
a_=np.r_[T[:,0],T[:,1],T[:,2]];b_=np.r_[T[:,1],T[:,2],T[:,0]];Ad=coo_matrix((np.ones(len(a_)*2),(np.r_[a_,b_],np.r_[b_,a_])),(nC,nC)).tocsr();Ad=diags(1/np.asarray(Ad.sum(1)).ravel())@Ad
for _ in range(14):Wk=.5*Wk+.5*(Ad@Wk)
pc=P2[v2p]/K;low=np.clip((-pc[:,1]-.42)/.3,0,1)
for s in 'LR':
    t=RB.index('thigh'+s);Wk[:,RB.index('hips')]+=Wk[:,t]*.72;Wk[:,t]*=.28
    for q in('shin','foot','hand'):t=RB.index(q+s);Wk[:,RB.index('hips' if q!='hand' else 'farm'+s)]+=Wk[:,t];Wk[:,t]=0
Wk/=Wk.sum(1,keepdims=True)
flv=low**1.6;slv=np.clip((np.abs(pc[:,0])-.36)/.12,0,1)*.22;flv=np.maximum(flv,slv)
part=lambda **q:parts.append(q)
KV=v2p_of=pv2v
part(name='kurta',mat='cloth',V=Xl[pv2v],N=Nl[pv2v],uv=UVl,T=TP,W=Wk[pv2v],fl=flv[pv2v],two=1)
# boundary loops from the coarse mesh
def loops(T):
    e={}
    for t in T:
        for c in range(3):e[(t[c],t[(c+1)%3])]=1
    nx={a:b for a,b in e if (b,a) not in e};L=[]
    while nx:
        s=next(iter(nx));l=[s];c=nx.pop(s)
        while c!=s and c in nx:l.append(c);c=nx.pop(c)
        L.append(l)
    return L
LL=loops(T);inf=[(l,pc[l].mean(0),len(l)) for l in LL]
print('loops',[(n,m.round(2)) for _,m,n in inf])
neck=[l for l,m,n in inf if abs(m[0])<.05 and m[1]>-.15][0];slE=[l for l,m,n in inf if abs(m[0])>.3]
def tube(rings,Wv,uvb,fl,name,flip=False):
    n=len(rings[0]);R_=np.array(rings);m=len(rings);V=[];uv=[];Tt=[]
    for r in range(m):
        for i in range(n+1):V.append(R_[r][i%n]);uv.append((uvb[0]+(uvb[2]-uvb[0])*i/n,uvb[1]+(uvb[3]-uvb[1])*r/(m-1)))
    for r in range(m-1):
        for i in range(n):
            a=r*(n+1)+i;b=a+1;c=a+n+1;d=c+1;Tt+=[(a,b,c),(b,d,c)] if not flip else [(a,c,b),(b,c,d)]
    V=np.array(V);Tt=np.array(Tt);key=np.tile(np.r_[np.arange(n),0],m)+np.repeat(np.arange(m)*n,n+1);Tw=key[Tt];Vw=R_.reshape(-1,3);N=vnorm(Vw,Tw)[key]
    part(name=name,mat='cloth',V=V,N=N,uv=np.array(uv),T=Tt,W=np.tile(Wv[np.r_[np.arange(n),0]],(m,1)),fl=np.full(len(V),fl))
# plain cloth patch for bands: a quiet area of the back panel
def patch(w,hh,cx=0,cy=.47):
    a=panel_uv(np.array([[-w/2+cx,-cy],[w/2+cx,-cy-hh]])*K,np.array([False,False]));return (a[0,0],a[0,1],a[1,0],a[1,1])
def smoothloop(P,n):
    for _ in range(n):P=.5*P+.25*(np.roll(P,1,0)+np.roll(P,-1,0))
    return P
nv=np.array(neck);Pn=smoothloop(Xl[nv].copy(),3);c0=Pn.mean(0);up_=nz(BX[ix['neck03']]-BX[ix['neck01']])
nkc=BX[ix['neck02']];rad=Pn-c0;rad-=np.outer(rad@up_,up_);rad/=np.linalg.norm(rad,axis=1,keepdims=True)
Wn=Wk[nv]
Pe=Xl[nv]+Nl[nv]*.0025;rg=[Pe+rad*.013-up_*.007+Nl[nv]*.001,Pe+up_*.001+Nl[nv]*.002,(Pe+Pn)/2+rad*.002+up_*.018,Pn-rad*.004+up_*.034,Pn-rad*.0085+up_*.0335,Pn-rad*.009+up_*.010]
tube(rg,Wn,patch(.40,.055),0,'collar',flip=True)
CUFF=[]
for l in slE:
    sv=np.array(l);s='R' if Xl[sv,0].mean()>0 else 'L';P=smoothloop(Xl[sv].copy(),2);c=P.mean(0);d=nz(BX[ix['wrist.'+s]]-BX[ix['lowerarm01.'+s]]);uaD=nz(BX[ix['lowerarm01.'+s]]-BX[ix['upperarm01.'+s]])
    # sleeve axis from the cloth itself
    q=np.argsort(np.linalg.norm(Xl-c,axis=1))[:90];nn_=np.cross(P-c,np.roll(P,-1,0)-c).sum(0);ax_=nz(nn_);ax_=ax_ if ax_@(uaD+d)>0 else -ax_
    r=P-c;r-=np.outer(r@ax_,ax_);rl=np.linalg.norm(r,axis=1,keepdims=True);r/=rl
    lump=(1+.35*np.sin(np.arange(len(P))*2*np.pi/len(P)*3+1)+.2*np.sin(np.arange(len(P))*2*np.pi/len(P)*5))[:,None]
    rg=[P-r*.012-ax_*.03,P-r*.004+ax_*.004,P+r*.006*lump+ax_*.012,P+r*.013*lump+ax_*.004,P+r*.015*lump-ax_*.018,P+r*.013*lump-ax_*.040,P+r*.006-ax_*.050,P-r*.003-ax_*.052]
    fl=((P[0]-c)@np.cross(P[1]-P[0],ax_))>0
    tube(rg,Wk[sv],patch(.42,.10,0,.55),.18,'cuff'+s,flip=fl);CUFF.append(rg)
    print('cuff',s,'mean radius',rl.mean().round(3),'centre',c.round(3))
# fix winding by checking outward normals
for p in parts[1:]:
    c=p['V'].mean(0);m=(p['N']*(p['V']-c)).sum(1);n=len(m)//3
    if m.mean()<0:p['T']=p['T'][:,::-1];p['N']=-p['N']
# ================= trousers, shoes =================
def soup(V,T,U,uv,W,keep=None):
    """split vertices on uv seams"""
    if keep is not None:T,U=T[keep],U[keep]
    N=vnorm(V,T);key=np.stack([T.ravel(),U.ravel()],1);u,inv=np.unique(key,axis=0,return_inverse=True);return V[u[:,0]],N[u[:,0]],uv[u[:,1]],inv.reshape(-1,3),W[u[:,0]]
Jv=posed(*SOL,1,jn[1],jn[2])[0]
# straight leg: open the lower leg a little, stack it over the shoe
Jr=jn[1];yk=h('lowerleg01.R')[1];ya=h('foot.R')[1]
for s in 'LR':
    sx=-1 if s=='L' else 1;m=(Jr[:,0]*sx>0)&(Jr[:,1]<yk-.02);A_,B2=BX[ix['lowerleg01.'+s]],BX[ix['foot.'+s]];dr=nz(B2-A_)
    t=(Jv[m]-A_)@dr/np.linalg.norm(B2-A_);c=A_+np.outer(t,B2-A_);r=Jv[m]-c;tt=np.clip(t,0,1.2)
    stack=np.sin(tt*46+r[:,0]*30+(1 if s=='L' else 0))*.0045*np.clip((tt-.66)/.2,0,1)
    r*=(1+.10*np.clip((tt-.2)/.6,0,1)+stack/.05)[:,None];Jv[m]=c+r
keep=Jv[jT].mean(1)[:,1]<BX[ix['root']][1]+.10
V,N,uv,Tt,W=soup(Jv,jT,jU,juv,jn[2]@M_,keep);part(name='pants',mat='cloth',V=V,N=N,uv=uv,T=Tt,W=W,fl=np.zeros(len(V)),dec=1450)
Sv=posed(*SOL,1,sh[1],sh[2])[0];V,N,uv,Tt,W=soup(Sv,sh[3],sh[4],suv,sh[2]@M_);W[:]=0;W[V[:,0]<0,RB.index('footL')]=1;W[V[:,0]>0,RB.index('footR')]=1
part(name='shoes',mat='cloth',V=V,N=N,uv=uv,T=Tt,W=W,fl=np.zeros(len(V)),dec=950)
# ================= skin =================
r0=REST[:13380];wS=W13;hd=wS[:,RB.index('head')]+wS[:,RB.index('neck')]
elb={s:(BV[:13380]-BX[ix['lowerarm01.'+s]])@nz(BX[ix['wrist.'+s]]-BX[ix['lowerarm01.'+s]]) for s in 'LR'}
selv=(r0[:,1]>h('neck01')[1]-.055)&(np.abs(r0[:,0])<.115*K)
# drop mouth cavity, eye sockets interior: not reachable from the largest outside component is kept simple: cull by component + eye bag depth
arm=np.zeros(13380,bool)
for s,sx in(('L',-1),('R',1)):arm|=(r0[:,0]*sx>.2)&(elb[s]>-.015)
fs=selv[BT].all(1);cc=comps(BT[fs],13380);big=np.bincount(cc[BT[fs][:,0]]).argmax();fs&=(cc[BT[:,0]]==big);fa=arm[BT].all(1)
bU=uvi(BUV);uc=bU[BU].mean(1);fs&=~((uc[:,0]<.63)&(uc[:,1]>.2));fh=fs&(uc[:,0]>.63);fn_=fs&~fh
AS=(768,768);groups=[]
bU=uvi(BUV);atl=np.full((AS[1],AS[0],3),.5)
def skinmix():
    a=img('skin_young_asian_male_bare.jpg',(2048,2048))[...,:3];b=img('skin_young_african_male_bare.jpg',(2048,2048))[...,:3];return a*.56+b*.44
SK=skinmix();
def fgroup(f):
    u=bU[BU[f]].reshape(-1,2);return u.min(0)-.003,u.max(0)+.003
sideL=r0[BT[:,0],0]<0;hf=fa&(bU[BU].mean(1)[:,1]>.78)
nuv=np.zeros_like(bU);nuvset=np.zeros(len(bU),bool);cur={}
# head island: 1:1 at 2048 source -> scaled to 470 px wide
def place(f,x,y,w,hh=None):
    b0,b1=fgroup(f);s=(b1-b0)*2048;hh=hh or int(w*s[1]/s[0]);i=(b0*2048).astype(int);e=(b1*2048).astype(int)
    im=Image.fromarray((np.clip(SK[max(0,i[1]):e[1],max(0,i[0]):e[0]],0,1)*255).astype('u1')).resize((w,hh),Image.LANCZOS);atl[y:y+hh,x:x+w]=np.asarray(im)/255.
    u=np.unique(BU[f]);nuv[u]=((bU[u]-b0)/(b1-b0)*[w,hh]+[x,y])/AS;print('skin island',x,y,w,hh);return hh
Hh_=place(fh,2,2,402,690);place(fn_,2,696,402,70)
y=2
for q in(hf&sideL,hf&~sideL):y+=place(q,406,y,300,250)+3
af=fa&~hf
for q in(af&sideL,af&~sideL):y+=place(q,406,y,300,124)+3
print('arms end y',y)

hz=r0[:,2];P3,cvh=rast(nuv[:,:]*1.0,BU[fs],r0[BT[fs]],*AS)
X3,Y3,Z3=P3[...,0],P3[...,1],P3[...,2];ax3=np.abs(X3);sm=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
zz=np.array([-.19,-.165,-.13,-.09,-.055,-.03]);top=np.interp(Z3,zz,[.8545,.852,.834,.842,.885,.93]);bot=np.interp(Z3,zz,[.775,.772,.772,.783,.80,.82])
r_=np.random.RandomState(2);ns=blur(r_.randn(AS[1],AS[0]),1.2);ns/=ns.std();ns2=blur(r_.randn(AS[1],AS[0]),5);ns2/=ns2.std()
mb=sm(-.006,.006,top-Y3+ns*.0016+ns2*.001)*sm(-.012,.010,Y3-bot+ns2*.002)*sm(-.034,-.05,Z3+ns2*.002)
lip=np.hypot(X3/.0265,(Y3-.8345)/.0125);mb*=sm(.95,1.2,lip);mb*=1-.45*np.exp(-((ax3-.021)/.006)**2-((Y3-.815)/.006)**2)
hq=proxy('hair_culturalibre_hair_02');hu=hq[3];sheet=comps(hu,len(hq[1]));bg=np.bincount(sheet[hu[:,0]]);
shell=np.isin(sheet,np.where(bg>250)[0]);ht=cKDTree(hq[1][shell])
dd=ht.query(P3.reshape(-1,3))[0].reshape(X3.shape);mh_=1-sm(.006,.020,dd+ns*.0022+ns2*.002)
mh_=np.maximum(mh_,(1-sm(.010,.038,dd+ns2*.002+ns*.002))*.20)
ear=(ax3>.071)&(Z3>-.055)&(Z3<.0)&(Y3<.925);mh_=np.where(ear,0,mh_)
mh_*=np.where(Z3<-.11,sm(.966,.980,Y3+ns2*.004),1)*np.where(Y3<.95,sm(-.074,-.054,Z3+ns2*.005+ns*.002),1)
brow=np.exp(-((Y3-(.9285+.004*np.sin(np.clip((ax3-.012)/.04,0,1)*2.6)))/.0042)**2)*sm(.010,.016,ax3)*sm(.056,.046,ax3)*(Z3<-.10)
hairc=np.array([.055,.045,.04]);m=np.clip(np.maximum(np.maximum(mb*(.80+.07*ns),mh_*.92),brow*.85),0,1)*cvh
tone=np.array([1.04,.98,.90]);atl=np.clip(atl*tone,0,1)
lipm=(1-sm(.7,1.05,lip))[...,None]*cvh[...,None]*.35;atl=atl*(1-lipm)+atl*np.array([.98,.72,.70])*lipm
atl=atl*(1-m[...,None])+hairc*(1+.35*ns[...,None]*.5)*m[...,None]
Image.fromarray((np.clip(atl,0,1)*255).astype('u1')).save(W_+'t_skin.png')
Bp=BV[:13380].copy();Nb=vnorm(Bp,BT)
jaw=np.zeros(13380);tp=np.interp(r0[:,2],zz,[.8545,.852,.834,.842,.885,.93]);bt=np.interp(r0[:,2],zz,[.775,.772,.772,.783,.80,.82])
jaw=sm(0,.012,tp-r0[:,1])*sm(0,.01,r0[:,1]-bt)*sm(-.04,-.06,r0[:,2])*sm(1.,1.35,np.hypot(r0[:,0]/.0265,(r0[:,1]-.8345)/.0125))*(hd>.5);Bp+=Nb*(jaw*.0045)[:,None]
fsk=fs|fa;V,N,uv,Tt,W=soup(Bp,BT,BU,nuv,W13,fsk);part(name='skin',mat='skin',V=V,N=N,uv=uv,T=Tt,W=W,fl=np.zeros(len(V)),dec=3500)
# ================= hair =================
Hr=hq[1].copy();cen=np.array([0,.935,-.045]);dv=Hr-cen;rr=np.linalg.norm(dv,axis=1);el=dv[:,1]/rr
topw=sm(.35,.85,el)*(1-.0);az=np.arctan2(dv[:,0],-dv[:,2])
wav=np.sin(az*5+Hr[:,1]*60+1)*.5+np.sin(Hr[:,0]*150+Hr[:,2]*60)*.5+np.sin(Hr[:,2]*130-Hr[:,0]*50+2)*.45
Hr+=dv/rr[:,None]*(topw*(.0075+.0055*wav)*(1-.75*sm(-.10,-.15,Hr[:,2]))+(1-topw)*(.0045*sm(-.55,.1,el)+.0010+.0016*wav))[:,None];
hv=(Hr-HD[ix['head']])@BG[ix['head']].T+BX[ix['head']]
V,N,uv,Tt,W=soup(hv,hq[3],hq[4],uvi(hq[5]),np.eye(len(RB))[np.full(len(hv),RB.index('head'))])
hc=hv[shell].mean(0);NN=V-hc;NN/=np.linalg.norm(NN,axis=1,keepdims=True);N=N*np.sign((N*NN).sum(1,keepdims=True)+1e-9);N=N*.55+NN*.45;N/=np.linalg.norm(N,axis=1,keepdims=True)
part(name='hair',mat='hair',V=V,N=N,uv=uv,T=Tt,W=W,fl=np.zeros(len(V)),dec=1750,ao1=1)
h_=np.array(Image.open(TX+'hair_culturalibre_hair_02.png').convert('RGBA').resize((512,512),Image.LANCZOS)).astype(float)/255
lum=h_[...,:3].mean(-1);al=h_[...,3];mu=lum[al>.8].mean();c_=np.array([.088,.078,.074])*(np.clip(lum/mu,.3,2.6)**1.8)[...,None];c_=fill(c_,al>.3,14)
Image.fromarray((np.clip(np.dstack([c_,al]),0,1)*255).astype('u1')).save(W_+'t_hair.png')
# ================= sunglasses, watch, bracelets (vertex coloured) =================
def solid(rings,colr,bone,rest=True,closed=True,name='acc',rough=.3):
    n=len(rings[0]);R_=np.array(rings,float);Tt=[];m=len(rings)
    for r in range(m-1):
        for i in range(n):
            a=r*n+i;b=r*n+(i+1)%n;Tt+=[(a,b,a+n),(b,b+n,a+n)]
    V=R_.reshape(-1,3)
    if closed:
        V=np.concatenate([V,R_[0].mean(0)[None],R_[-1].mean(0)[None]]);q=len(V)-2
        for i in range(n):Tt+=[(q,(i+1)%n,i),(q+1,(m-1)*n+i,(m-1)*n+(i+1)%n)]
    Tt=np.array(Tt);
    if np.einsum('ij,ij->i',np.cross(V[Tt[:,1]]-V[Tt[:,0]],V[Tt[:,2]]-V[Tt[:,0]]),V[Tt[:,0]]-V.mean(0)).sum()<0:Tt=Tt[:,::-1]
    if rest:V=(V-HD[ix['head']])@BG[ix['head']].T+BX[ix['head']]
    # hard-ish edges: split per face group by normal
    fn=np.cross(V[Tt[:,1]]-V[Tt[:,0]],V[Tt[:,2]]-V[Tt[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12;vn=np.zeros((len(Tt),3,3))
    for c in range(3):
        for t in range(len(Tt)):
            k_=(Tt==Tt[t,c]).any(1)&(fn@fn[t]>.6);z=fn[k_].sum(0);vn[t,c]=z/np.linalg.norm(z)
    VV=V[Tt].reshape(-1,3);NN=vn.reshape(-1,3);key=np.round(np.c_[VV,NN],4);u,i0,inv=np.unique(key,axis=0,return_index=True,return_inverse=True)
    W=np.zeros((len(u),len(RB)));W[:,RB.index(bone)]=1
    part(name=name,mat='acc',V=VV[i0],N=NN[i0],uv=np.zeros((len(u),2)),T=inv.reshape(-1,3),W=W,fl=np.zeros(len(u)),col=np.tile(colr,(len(u),1)))
eye=J['eye.R____head'];th=np.linspace(0,2*np.pi,16,endpoint=False);blk=(.018,.018,.021);LZ=-.1885
for sx in(-1,1):
    se=lambda a,b,p=.62:np.stack([a*np.sign(np.cos(th))*np.abs(np.cos(th))**p,b*np.sign(np.sin(th))*np.abs(np.sin(th))**p],1)
    def R3(q,z):  # lens wraps back toward the temple
        x=q[:,0]+.0355;y=q[:,1]+.9085-.004*(q[:,1]<0)*0;return np.stack([sx*x,y+(.0025*(q[:,0]/.028)),z+.55*np.maximum(0,x-.03)**1.5*6+.0],1)
    solid([R3(se(.0305,.0225),LZ+.0035),R3(se(.0305,.0225),LZ-.001),R3(se(.0285,.0205),LZ-.0025),R3(se(.0265,.0185),LZ-.0012)],blk,'head')
    p0=np.array([sx*.0655,.918,LZ+.028-.004]);p1=np.array([sx*.0765,.918,-.105]);p2=np.array([sx*.0775,.914,-.045]);p3=np.array([sx*.075,.896,-.024])
    def sec(p,hh,w=.0018):return np.array([p+[w,hh,0],p+[-w,hh,0],p+[-w,-hh,0],p+[w,-hh,0]])
    # follow the real head width at the temple
    def side_x(p):
        m=(np.abs(r0[:,1]-p[1])<.01)&(np.abs(r0[:,2]-p[2])<.012)&(r0[:,0]*sx>0)&(hd>.5);q=np.abs(r0[m,0]);q=q[q<.082];p=p.copy();p[0]=sx*(q.max()+.003) if len(q) and p[2]>-.12 else p[0];return p
    solid([sec(p0,.0045),sec(side_x(p1),.0040),sec(side_x(p2),.0035),sec(side_x(p3),.003)],blk,'head')
b=np.array([[-1,1],[1,1],[1,-1],[-1,-1]]);solid([np.array([[x,.913+q[0]*.0022,LZ-.001+q[1]*.002] for q in b]) for x in(-.0075,0,.0075)],blk,'head')
def wrist_ring(s,dist,n=22,off=.004):
    w_=BX[ix['wrist.'+s]];e_=BX[ix['lowerarm01.'+s]];ax_=nz(w_-e_);c=w_-ax_*dist;m=arm&(r0[:,0]*(1 if s=='R' else -1)>0)&(np.abs((Bp-c)@ax_)<.013)&(np.linalg.norm(Bp-c,axis=1)<.06)
    q=Bp[m]-c;ctr=q.mean(0);ctr-=ax_*(ctr@ax_);q=q-ctr;q-=np.outer(q@ax_,ax_);up=np.array([0,1.,0]);up=nz(up-ax_*(up@ax_));si=np.cross(ax_,up);a=np.arctan2(q@si,q@up);rad=np.linalg.norm(q,axis=1)
    A_=np.stack([np.cos(2*a),np.sin(2*a),np.ones_like(a)],1);co=np.linalg.lstsq(A_,rad,rcond=None)[0];t=np.linspace(0,2*np.pi,n,endpoint=False);R0=co[0]*np.cos(2*t)+co[1]*np.sin(2*t)+co[2]+off
    # MakeHuman back of hand is the outside of the forearm: local normal of hand
    return c+ctr,ax_,up,si,t,R0
def band(s,dist,wd,thk,colr,n=16,off=.0035):
    c,a,u,sd,t,R0=wrist_ring(s,dist,n,off);d_=np.outer(np.cos(t),u)+np.outer(np.sin(t),sd)
    rr=[c+d_*(R0+x)[:,None]+a*y for x,y in((-.002,-wd/2),(thk,-wd/2),(thk,wd/2),(-.002,wd/2))];V0=len(parts);solid(rr,colr,'farm'+s,rest=False,closed=False);return c,a,u,sd,t,R0
c,a,u,sd,t,R0=band('L',.034,.017,.0028,(.02,.02,.022))
o=c+u*(R0[0]+.001);ring=lambda r,z:o+(np.outer(np.cos(th),a)+np.outer(np.sin(th),sd))*r+u*z
solid([ring(.0180,-.003),ring(.0188,.003),ring(.0178,.0062),ring(.0155,.0066)],(.34,.35,.37),'farmL',rest=False);solid([ring(.0150,.0062),ring(.0148,.0070)],(.20,.21,.23),'farmL',rest=False)
for dq,co in((.026,(.035,.03,.028)),(.034,(.09,.045,.03))):band('R',dq,.0045,.0028,co,14)
# ================= ambient occlusion, decimate, pack =================
import json
allV=np.concatenate([p['V'] for p in parts if p['mat']!='hair' or 1]);o=0;aT=[]
for p in parts:aT.append(p['T']+o);o+=len(p['V'])
scene_=trimesh.Trimesh(allV,np.concatenate(aT),process=False)
from trimesh.ray.ray_pyembree import RayMeshIntersector
RI=RayMeshIntersector(scene_);rs=np.random.RandomState(0);D=rs.randn(96,3);D/=np.linalg.norm(D,axis=1,keepdims=True)
def ao(V,N,far=.55):
    acc=np.zeros(len(V));ws=np.zeros(len(V));O=V+N*.004
    for d in D:
        c=N@d;m=np.where(c>.05)[0];loc,ri,_=RI.intersects_location(O[m]+d*.002,np.tile(d,(len(m),1)),multiple_hits=False)
        vis=np.ones(len(m));L=np.linalg.norm(loc-O[m][ri],axis=1);vis[ri]=np.clip(L/far,0,1)**.7;sky=.75+.25*d[1]
        acc[m]+=vis*c[m]*sky;ws[m]+=c[m]*sky
    return acc/ws
for p in parts:
    a_=ao(p['V'],p['N']);
    if p['name']=='hair':
        q_=(p['V']-BX[ix['head']])@BG[ix['head']]+HD[ix['head']];a_=(.35+.65*a_)*np.clip(.80+.26*(np.sin(np.arctan2(q_[:,0],-q_[:,2])*9+q_[:,1]*70)+np.sin(q_[:,0]*170+q_[:,2]*120+q_[:,1]*40))*.5,.5,1)
    p['ao']=a_;print(p['name'],len(p['V']),len(p['T']),'ao',a_.mean().round(2),a_.min().round(2))
q={'parts':[]}
for p in parts:
    if 'dec' in p:
        q['parts'].append(dict(name=p['name'],T=p['T'].ravel().tolist(),V=p['V'].round(6).ravel().tolist(),A=np.concatenate([p['N']*(.6 if p['name']!='hair' else .1),p['uv']*2.0,p['ao'][:,None]*.3],1).round(5).ravel().tolist(),target=min(p['dec'],len(p['T']))*3))
json.dump(q,open(W_+'dec.json','w'));print(subprocess.run(['node','simp.mjs'],capture_output=True,text=True))
rj=json.load(open(W_+'dec_out.json'))
for p in parts:
    if p['name'] in rj:
        t_=np.array(rj[p['name']]).reshape(-1,3);u,inv=np.unique(t_,return_inverse=True);p['T']=inv.reshape(-1,3)
        for f in('V','N','uv','W','fl','ao'):p[f]=p[f][u]
out=[];blob=b'';meta=[]
for mat in('cloth','skin','hair','acc'):
    L_=[p for p in parts if p['mat']==mat];V=np.concatenate([p['V'] for p in L_]);N=np.concatenate([p['N'] for p in L_]);uv=np.concatenate([p['uv'] for p in L_]);W=np.concatenate([p['W'] for p in L_])
    c=np.concatenate([np.c_[np.clip(.10+1.08*p['ao'],0,1)[:,None]**.85*p.get('col',np.ones((len(p['V']),3))),p['fl']] for p in L_]);o=0;I=[]
    for p in L_:I.append(p['T']+o);o+=len(p['V'])
    fp=[]
    for p,i_ in zip(L_,I):
        cx=np.abs(p['V'][p['T']].mean(1));z_=np.abs(p['V'][p['T']].mean(1)[:,0])
        if p['name']=='kurta':a_=np.abs(P2[p['T']][:,:,0]).min(1)>.262*K
        elif p['name'].startswith('cuff'):a_=np.ones(len(i_),bool)
        elif p['mat'] in('skin','acc'):a_=p['V'][p['T']].mean(1)[:,1]<1.45
        else:a_=np.zeros(len(i_),bool)
        fp.append(a_)
    fp=np.concatenate(fp);I=np.concatenate(I);I=np.concatenate([I[fp],I[~fp]]);nf_=int(fp.sum())
    fn=np.cross(V[I[:,1]]-V[I[:,0]],V[I[:,2]]-V[I[:,0]]);bad=(fn*N[I].sum(1)).sum(1)<0;print(mat,len(V),len(I),'flipped',bad.mean().round(3))
    if mat in('cloth','skin','acc'):
        pass
    si,sw_=top4(W);wq=np.round(sw_*255).astype(int);wq[:,0]+=255-wq.sum(1)
    lo=np.array([-.6,-.1,-1.5]);sc=2.4
    pq=np.clip(np.round((V-lo)/sc*65535),0,65535).astype('<u2');nq=np.clip(np.round(N*127),-127,127).astype('i1');uq=np.clip(np.round(uv*65535),0,65535).astype('<u2');cq=np.clip(np.round(c*255),0,255).astype('u1')
    def put(a):
        global blob;o_=len(blob);blob+=a.tobytes();blob+=b'\0'*((-len(blob))%4);return o_
    meta.append(dict(mat=mat,f=nf_*3,n=len(V),i=len(I)*3,p=put(pq),nn=put(nq),u=put(uq),s=put(si.astype('u1')),w=put(wq.astype('u1')),c=put(cq),x=put(I.astype('<u2'))))
print('blob',len(blob),'tris',sum(m['i'] for m in meta)//3)
import base64
json.dump(dict(bones=RB,jp=JP.round(4).tolist(),meta=meta,b64=base64.b64encode(blob).decode(),hand={s:BX[ix['wrist.'+s]].round(4).tolist() for s in 'LR'}),open(W_+'rider.json','w'))
Image.fromarray((np.clip(col,0,1)*255).astype('u1')).save(W_+'t_cloth.png')
NMo=NM*[1,-1,1];Image.fromarray(((NMo*.5+.5)*255).round().astype('u1')).save(W_+'t_clothn.png')
'''
SRC['simp.mjs']=r'''import fs from 'fs';import {MeshoptSimplifier as M} from './node_modules/meshoptimizer/meshopt_simplifier.js';await M.ready;
const q=JSON.parse(fs.readFileSync('w/dec.json'));const o={};for(const p of q.parts){const V=new Float32Array(p.V),A=new Float32Array(p.A),T=new Uint32Array(p.T);
const [r,e]=M.simplifyWithAttributes(T,V,3,A,6,[.5,.5,.5,1,1,.5],null,p.target,1,['Permissive'].slice(1));console.log(p.name,T.length/3,r.length/3,e);o[p.name]=[...r]}
fs.writeFileSync('w/dec_out.json',JSON.stringify(o));'''
SRC['runtime.js']=r'''/* BOOZ look kit: the player rider.
   One skinned human in four draw calls (cloth, skin, hair, accessories),
   18 bones, posed on the scooter with two-bone IK so hands stay on the grips
   and shoes stay on the deck.
   SOURCES / LICENCES
   - Body, trousers, shoes, hair meshes and their textures: MakeHuman core
     assets, CC0 1.0 (released Sept 2020 by Data Collection AB, Joel Palmius,
     Jonas Hauquier), taken from npm ara3d-data@1.4.0 (package licence
     CC0-1.0, assets/LICENSE.txt). Reshaped, re-posed, repainted, decimated.
     Hair base "Short slicked back": culturalibre, MakeHuman hair01 pack, CC0 1.0.
   - Kurta, collar, cuffs, sunglasses, watch, bracelets: original geometry for
     this game (sewing pattern + cloth simulation, tools/bake-rider.py).
   - Generic face, no likeness of any real person.
   GENERATED by tools/bake-rider.py: edit the runtime template there. */
(function(){
'use strict';
var D=/*DATA*/;
BoozLook.add('rider',function(L){
  var T=L.THREE,V3=T.Vector3,Q4=T.Quaternion,NB=D.bones.length,ID={};
  D.bones.forEach(function(n,i){ID[n]=i;});
  /* ---------- geometry ---------- */
  var bin=atob(D.b64),buf=new Uint8Array(bin.length);
  for(var i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);
  buf=buf.buffer;D.b64=null;
  /* ---------- build: broader, taller man. Rest joints move, and every vertex
     follows its bones through the same blend weights, so cloth, skin and
     accessories stay together. Hands (grips) and feet (deck) stay put. ---------- */
  var BUILD={tall:1.06,wide:1.20,deep:1.17,neck:1.26,head:1.18,arm:1.30,fore:1.24,thigh:1.15,shin:1.20,hand:1.10,foot:1.10};
  var J0=D.jp.map(function(p){return new V3(p[0],p[1],p[2]);}),J1=J0.map(function(p){return p.clone();}),A=[];
  (function(){
    var c=J0[ID.chest],y0=J0[ID.footL].y,k,n;
    for(k=0;k<NB;k++){n=D.bones[k];if(/^(hand|foot)/.test(n))continue;
      var p=J1[k];p.y=y0+(p.y-y0)*BUILD.tall;
      p.x=c.x+(p.x-c.x)*(/^(clav|uarm|farm)/.test(n)?BUILD.wide:/^thigh/.test(n)?1.10:1);}
    var next={uarmL:'farmL',farmL:'handL',uarmR:'farmR',farmR:'handR',thighL:'shinL',shinL:'footL',thighR:'shinR',shinR:'footR'};
    for(k=0;k<NB;k++){n=D.bones[k];var m=new T.Matrix4(),s=1;
      if(next[n]){ /* limb: turn and stretch along the bone, thicken across it */
        s=/^uarm/.test(n)?BUILD.arm:/^farm/.test(n)?BUILD.fore:/^thigh/.test(n)?BUILD.thigh:BUILD.shin;
        var e=ID[next[n]],d=J0[e].clone().sub(J0[k]),f=J1[e].clone().sub(J1[k]),st=f.length()/d.length();
        d.normalize();f.normalize();
        var q=new Q4().setFromUnitVectors(d,f),a=st-s,xx=[d.x,d.y,d.z],r=[];
        for(var i=0;i<3;i++)for(var j=0;j<3;j++)r.push((i===j?s:0)+a*xx[i]*xx[j]);
        m.makeRotationFromQuaternion(q).multiply(new T.Matrix4().set(r[0],r[1],r[2],0,r[3],r[4],r[5],0,r[6],r[7],r[8],0,0,0,0,1));
      }else if(n==='head')m.makeScale(BUILD.head,BUILD.head,BUILD.head);
      else if(n==='neck')m.makeScale(BUILD.neck,BUILD.tall,BUILD.neck);
      else if(/^hand/.test(n))m.makeScale(BUILD.hand,BUILD.hand,BUILD.hand);
      else if(/^foot/.test(n))m.makeScale(BUILD.foot,1,BUILD.foot);
      else m.makeScale(BUILD.wide,BUILD.tall,BUILD.deep);
      A.push(m.premultiply(new T.Matrix4().makeTranslation(J1[k].x,J1[k].y,J1[k].z)).multiply(new T.Matrix4().makeTranslation(-J0[k].x,-J0[k].y,-J0[k].z)));}
  })();
  function reshape(p,si,sw){
    var v=new V3(),o=new V3(),h=new V3();
    for(var i=0,n=p.length/3;i<n;i++){v.fromArray(p,i*3);o.set(0,0,0);var t=0;
      for(var j=0;j<4;j++){var w=sw[i*4+j];if(w){o.addScaledVector(h.copy(v).applyMatrix4(A[si[i*4+j]]),w);t+=w;}}
      o.multiplyScalar(1/t).toArray(p,i*3);}
  }
  function geo(m){
    var g=new T.BufferGeometry(),n=m.n,q=new Uint16Array(buf,m.p,n*3),p=new Float32Array(n*3);
    for(var i=0;i<n*3;i++)p[i]=q[i]/65535*2.4+(i%3===0?-.6:i%3===1?-.1:-1.5);
    reshape(p,new Uint8Array(buf,m.s,n*4),new Uint8Array(buf,m.w,n*4));
    var u=new Uint16Array(buf,m.u,n*2),uv=new Uint16Array(n*2);
    for(i=0;i<n*2;i++)uv[i]=i&1?65535-u[i]:u[i];
    var c=new Uint8Array(buf,m.c,n*4),rgb=new Uint8Array(n*3),fl=new Uint8Array(n);
    for(i=0;i<n;i++){rgb[i*3]=c[i*4];rgb[i*3+1]=c[i*4+1];rgb[i*3+2]=c[i*4+2];fl[i]=c[i*4+3];}
    g.setAttribute('position',new T.BufferAttribute(p,3));
    g.setAttribute('normal',new T.BufferAttribute(new Int8Array(buf,m.nn,n*3),3,true));
    g.setAttribute('uv',new T.BufferAttribute(uv,2,true));
    g.setAttribute('color',new T.BufferAttribute(rgb,3,true));
    if(m.mat==='cloth')g.setAttribute('aFl',new T.BufferAttribute(fl,1,true));
    g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(buf,m.s,n*4),4));
    g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(buf,m.w,n*4),4,true));
    g.setIndex(new T.BufferAttribute(new Uint16Array(buf,m.x,m.i),1));
    return g;
  }
  /* ---------- materials: standard PBR + one warm rim/wrap term to the sun ---------- */
  var U={uT:{value:0},uW:{value:0},uSun:{value:L.SUN_DIR}};
  function lit(m,wrap,rim,flutter){
    m.onBeforeCompile=function(s){
      s.uniforms.uT=U.uT;s.uniforms.uW=U.uW;s.uniforms.uSun=U.uSun;
      if(flutter){
        s.vertexShader='uniform float uT,uW;attribute float aFl;\n'+s.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n'+
          'float w1=sin(uT*8.5-position.y*11.+position.x*7.),w2=sin(uT*13.-position.y*17.-position.x*12.+position.z*9.);\n'+
          'transformed+=objectNormal*aFl*(w1*.6+w2*.4)*(.0015+.014*uW);\n'+
          'transformed.z+=aFl*uW*(.045+.012*w1);transformed.y+=aFl*aFl*uW*.012;');
      }
      s.fragmentShader='uniform vec3 uSun;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',
        '#include <lights_fragment_end>\n'+
        '{vec3 sd=normalize((viewMatrix*vec4(uSun,0.)).xyz),vd=normalize(vViewPosition);float nl=dot(normal,sd);\n'+
        'float wr=max(0.,(nl+.5)/1.5);wr=max(0.,wr*wr-max(nl,0.)*.5);\n'+
        'float rm=pow(1.-saturate(dot(normal,vd)),3.)*saturate(.55-dot(sd,vd)*.6)*saturate(nl+.45);\n'+
        'reflectedLight.directDiffuse+=(diffuseColor.rgb+.04)*vec3(1.,.72,.45)*(wr*'+wrap.toFixed(2)+'+rm*'+rim.toFixed(2)+');}');
    };
    m.customProgramCacheKey=function(){return 'rider'+wrap+'_'+rim+(flutter?'f':'');};
    return m;
  }
  var mats={
    cloth:lit(new T.MeshStandardMaterial({map:L.tex('rider_cloth.webp',true),normalMap:L.tex('rider_cloth_n.webp'),
      vertexColors:true,roughness:.92,metalness:0,envMapIntensity:.55,side:T.DoubleSide}),.35,1.05,true),
    skin:lit(new T.MeshStandardMaterial({map:L.tex('rider_skin.webp',true),vertexColors:true,roughness:.58,metalness:0,envMapIntensity:.6}),.5,1.3),
    hair:lit(new T.MeshStandardMaterial({map:L.tex('rider_hair.webp',true),vertexColors:true,roughness:.62,metalness:0,
      alphaTest:.42,side:T.DoubleSide,envMapIntensity:.5}),.12,1.6),
    acc:new T.MeshStandardMaterial({vertexColors:true,roughness:.24,metalness:.25,envMapIntensity:1})
  };
  /* ---------- rig ---------- */
  var root=new T.Group();root.name='boozRider';
  var B=[],J=[],inv=[];
  for(i=0;i<NB;i++){
    var b=new T.Bone(),p=J1[i].toArray();b.name=D.bones[i];b.position.copy(J1[i]);
    root.add(b);B.push(b);J.push(new V3(p[0],p[1],p[2]));
    inv.push(new T.Matrix4().makeTranslation(-p[0],-p[1],-p[2]));
  }
  var skel=new T.Skeleton(B,inv),meshes=[],I4=new T.Matrix4();
  D.meta.forEach(function(m){
    var s=new T.SkinnedMesh(geo(m),mats[m.mat]);s.name='rider_'+m.mat;
    s.bind(skel,I4);s.castShadow=true;s.receiveShadow=m.mat!=='acc';s.frustumCulled=false;
    s.userData.full=m.i;s.userData.fpv=m.f;root.add(s);meshes.push(s);
  });
  buf=null;
  var GRIP0=new V3(0,1.2225,-1.225);        /* bar centre the pose was baked on */
  var a1=new V3(),a2=new V3(),a3=new V3(),d1=new V3(),mt=new T.Matrix4(),q1=new Q4(),q2=new Q4(),e1=new T.Euler();
  function basis(dir,pole,out){             /* x=dir, y=pole made square, z=cross */
    a1.copy(dir).normalize();a2.copy(pole).addScaledVector(a1,-pole.dot(a1)).normalize();a3.crossVectors(a1,a2);
    return out.setFromRotationMatrix(mt.makeBasis(a1,a2,a3));
  }
  function limb(u,l,e,pole){                /* rest data of a two-bone chain */
    var o={u:ID[u],l:ID[l],e:ID[e],a:J[ID[l]].distanceTo(J[ID[u]]),b:J[ID[e]].distanceTo(J[ID[l]]),pole:new V3()};
    o.pole.copy(J[o.l]).sub(J[o.u].clone().add(J[o.e]).multiplyScalar(.5)).normalize();
    if(pole)o.pole.copy(pole);
    var d=J[o.l].clone().sub(J[o.u]);o.ru=basis(d,o.pole,new Q4()).invert();
    d=J[o.e].clone().sub(J[o.l]);o.rl=basis(d,o.pole,new Q4()).invert();
    return o;
  }
  var K=new V3(),dir=new V3(),pw=new V3();
  function solve(o,S,W){                    /* S joint, W target, both in rig space */
    dir.subVectors(W,S);var len=dir.length(),mx=(o.a+o.b)*.9985;
    dir.multiplyScalar(1/len);if(len>mx)len=mx;
    var c=(o.a*o.a+len*len-o.b*o.b)/(2*o.a*len);
    pw.copy(o.pole).addScaledVector(dir,-o.pole.dot(dir)).normalize();
    K.copy(S).addScaledVector(dir,o.a*c).addScaledVector(pw,o.a*Math.sqrt(Math.max(0,1-c*c)));
    var bu=B[o.u],bl=B[o.l];
    bu.position.copy(S);basis(d1.subVectors(K,S),o.pole,bu.quaternion).multiply(o.ru);
    bl.position.copy(K);basis(d1.subVectors(W,K),o.pole,bl.quaternion).multiply(o.rl);
  }
  var armL=limb('uarmL','farmL','handL'),armR=limb('uarmR','farmR','handR'),
      legL=limb('thighL','shinL','footL'),legR=limb('thighR','shinR','footR');
  function child(i,p){                      /* place bone i rigidly on its parent p */
    B[i].position.copy(J[i]).sub(J[p]).applyQuaternion(B[p].quaternion).add(B[p].position);
  }
  /* ---------- attach to whichever scooter the player rides ---------- */
  var cur=null,ud=null,steerG=null,mode='full',last=new V3(),speed=0,wind=0,W=new V3(),sb=new V3();
  function setMode(m){
    mode=m;root.visible=m!=='off';if(ud)stance();
    for(var i=0;i<meshes.length;i++){
      var s=meshes[i],n=m==='fpv'?s.userData.fpv:s.userData.full;
      s.visible=n>0;s.geometry.setDrawRange(0,n);
    }
  }
  function foot(o,x,z){o.at=new V3(x,J[o.e].y,z+.06-root.position.z);B[o.e].position.copy(o.at);}
  /* stand in the middle of the deck; hands go wherever this bar is. In first
     person the unseen body steps back and down, clear of the eye. */
  function stance(){
    var u=ud,near=mode==='fpv';
    root.position.set(0,u.deckTop-(near?.14:0),(near?.36:.14)-J0[ID.hips].z);
    [[armL,-1],[armR,1]].forEach(function(q){var h=q[0].grip=J[q[0].e].clone();
      h.x=q[1]*.42*u.scale+(h.x-q[1]*.42);h.y+=u.barY-u.deckTop-GRIP0.y+(near?.14:0);h.z+=u.barZ-root.position.z-GRIP0.z;});
    foot(legL,-.075,-.10);foot(legR,.075,.20);
  }
  function attach(g){
    var u=g&&g.userData;
    if(!u||!u.riderParts||!u.setRiderMode||!u.bell)return;
    cur=g;ud=u;steerG=u.bell.parent.parent;
    var orig=u.setRiderMode,now=u.rider.visible?'full':'fpv';
    /* the old meshes stay in the graph (the game animates them) but never draw */
    u.setRiderMode=function(m){orig('off');if(cur===g)setMode(m);};
    g.add(root);g.getWorldPosition(last);speed=0;
    u.setRiderMode(now);
  }
  attach(L.playerMesh());
  function hand(o,h){
    W.copy(o.grip).sub(sb).applyQuaternion(steerG.quaternion).add(sb);
    solve(o,B[o.u].position,W);
    B[o.e].position.copy(W);B[o.e].quaternion.copy(steerG.quaternion);
  }
  return {update:function(dt,t){
    var g=L.playerMesh();if(g!==cur)attach(g);
    if(!cur||mode==='off')return;
    if(dt>0){
      var v=g.position.distanceTo(last)/dt;if(v>40)v=speed;
      speed+=(v-speed)*Math.min(1,dt*3);
    }
    last.copy(g.position);
    var s=Math.min(1,speed/22);wind+=(s-wind)*Math.min(1,dt*2);
    U.uT.value=t%1000;U.uW.value=wind;
    var tr=ud.riderParts.torso,hd=ud.riderParts.head,lean=tr.rotation.x-ud.riderParts.baseTorsoX,roll=tr.rotation.z,
        q=steerG.quaternion,st=2*q.y/.96,br=Math.sin(t*1.55),sw=Math.sin(t*.53)+.5*Math.sin(t*.91+1),ro=Math.sin(t*11)*wind;
    /* hips drift over the planted feet; chest follows the bar a little */
    var H=B[ID.hips];
    H.position.copy(J[ID.hips]);H.position.x+=tr.position.x*.8+sw*.006;H.position.y+=-.004+br*.0015-wind*.012+ro*.0012;H.position.z+=wind*.012+Math.max(0,-lean-.05)*.35;
    H.quaternion.setFromEuler(e1.set(lean*.35,st*.18+sw*.012,roll*.35+sw*.006));
    child(ID.chest,ID.hips);
    B[ID.chest].quaternion.setFromEuler(e1.set(lean+br*.006-wind*.02,st*.42+sw*.01,roll-sw*.008));
    B[ID.chest].scale.set(1+br*.004,1,1+br*.009);
    child(ID.neck,ID.chest);
    B[ID.neck].quaternion.copy(B[ID.chest].quaternion).slerp(q1.setFromEuler(e1.set(hd.rotation.x*.5,hd.rotation.y*.5,hd.rotation.z+roll*.4)),.6);
    child(ID.head,ID.neck);
    B[ID.head].quaternion.setFromEuler(e1.set(hd.rotation.x-lean*.1+Math.sin(t*.37)*.012,hd.rotation.y+Math.sin(t*.29)*.05*(1-wind*.7),hd.rotation.z+roll*.35+sw*.008));
    /* shoulders ride the breath and reach with the turn */
    child(ID.clavL,ID.chest);child(ID.clavR,ID.chest);
    B[ID.clavL].quaternion.copy(B[ID.chest].quaternion).multiply(q2.setFromEuler(e1.set(0,st*.35,-br*.012)));
    B[ID.clavR].quaternion.copy(B[ID.chest].quaternion).multiply(q2.setFromEuler(e1.set(0,st*.35,br*.012)));
    child(ID.uarmL,ID.clavL);child(ID.uarmR,ID.clavR);
    sb.copy(steerG.position).multiplyScalar(ud.scale).sub(root.position);
    hand(armL);hand(armR);
    child(ID.thighL,ID.hips);child(ID.thighR,ID.hips);
    solve(legL,B[ID.thighL].position,legL.at);solve(legR,B[ID.thighR].position,legR.at);
  }};
});
})();
'''

import subprocess,json
from PIL import Image
for n,x in SRC.items():open(WORK+n,'w').write(x)
subprocess.check_call([sys.executable,'cloth.py']);subprocess.check_call([sys.executable,'bake.py'])
look=REPO+'/demo/look/';open(look+'rider.js','w').write(SRC['runtime.js'].replace('/*DATA*/',open('w/rider.json').read()))
for a,b,q in(('t_cloth','rider_cloth',74),('t_clothn','rider_cloth_n',74),('t_skin','rider_skin',80),('t_hair','rider_hair',74)):
    Image.open('w/'+a+'.png').save(look+'img/'+b+'.webp',quality=q,method=6,**({'alpha_quality':70} if a=='t_hair' else {}))
print('rider baked')
