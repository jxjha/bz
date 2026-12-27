#!/usr/bin/env python3
"""Bake demo/look/crowd.js + demo/look/img/crowd_*.webp: the pedestrians and
the other riders of the BOOZ look kit.

  npm pack ara3d-data@1.4.0           (MakeHuman core assets, CC0 1.0) and unpack
  npm i meshoptimizer                 (MIT, used offline only)
  pip install numpy scipy numba matplotlib pillow trimesh embreex
  python3 -I tools/bake-crowd.py <package/assets dir> <dir with node_modules> <work dir>

Two bodies (man, woman) are morphed from the CC0 MakeHuman base mesh, posed
upright with the arms down, dressed (shirt, tee and jeans are CC0 MakeHuman
garments; kurta and kameez are sewing patterns settled by a small cloth
simulation; sari, dupatta, salwar, turban, cap, helmet, bags are original
geometry), decimated, given ambient occlusion and packed. All cloth and skin
textures are neutral grey multipliers: colours come from the game at run time.
"""
import sys,os,gzip,json,struct,subprocess,time,base64
import numpy as np,numba as nb
from scipy.spatial import Delaunay,cKDTree
from scipy.spatial.transform import Rotation as Ro
from scipy.sparse import coo_matrix,diags
from scipy.sparse.csgraph import connected_components
from matplotlib.path import Path
from PIL import Image
A,NM_DIR,WK=(os.path.abspath(p) for p in sys.argv[1:4]);A+='/';WK+='/'
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,"..","demo","look")
TX=A+'textures/'
nz=lambda v:v/(np.linalg.norm(v)+1e-12)
sm=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
# ===================== MakeHuman data =====================
def rd(f):
    b=gzip.open(A+f,'rb').read();n=struct.unpack('<I',b[4:8])[0];j=json.loads(b[8:8+n]);o=8+n
    Tt={'Uint32Array':'<u4','Uint16Array':'<u2','Uint8Array':'u1','Float32Array':'<f4'}
    for base in (o,(o+3)//4*4,(o+7)//8*8):
        l=j['arrays'][-1]
        if base+l['offset']+l['length']*np.dtype(Tt[l['type']]).itemsize==len(b):break
    return j['meta'],{a['name']:np.frombuffer(b,Tt[a['type']],a['length'],base+a['offset']) for a in j['arrays']}
BM,B=rd('base.pack');TM,TG=rd('targets.pack')
def target(n):   # index and value are both delta coded
    s,c,q=TM['targets'][n];sl=slice(s,s+c)
    f=lambda k:((TG[k+'lo'][sl].astype(np.int32)|(TG[k+'hi'][sl].astype(np.int32)<<8)).astype(np.uint16).view(np.int16))*q
    return np.cumsum(TG['idx'][sl].astype(np.int64)),np.cumsum(np.stack([f('x'),f('y'),f('z')],1),0)
NBV=13380  # body skin vertices of the base mesh
fv=B['faceVerts'].reshape(-1,4).astype(int);fu=B['faceUVs'].reshape(-1,4).astype(int);kk=(fv<NBV).all(1)
BT=np.concatenate([fv[kk][:,[0,1,2]],fv[kk][:,[0,2,3]]]);BU=np.concatenate([fu[kk][:,[0,1,2]],fu[kk][:,[0,2,3]]])
BUV=B['uvs'].reshape(-1,2).astype(float);BUV=np.c_[BUV[:,0],1-BUV[:,1]]
BN=[b['name'] for b in BM['bones']];PAR=[b['parent'] for b in BM['bones']];ix={n:i for i,n in enumerate(BN)}
order=[]
def _o(n):
    order.append(ix[n])
    for i,p in enumerate(PAR):
        if p==n:_o(BN[i])
_o(BN[PAR.index(None)])
wo,wb,wv=(B[k] for k in('wOff','wBone','wVal'));NV=len(B['positions'])//3
WT=np.zeros((NV,len(BN)))
for v in range(NV):WT[v,wb[wo[v]:wo[v+1]]]=wv[wo[v]:wo[v+1]]
WT/=WT.sum(1,keepdims=True)+1e-9
def vnorm(V,T):
    n=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);N=np.zeros_like(V)
    for k in range(3):np.add.at(N,T[:,k],n)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def comps(T,n):
    i=np.r_[T[:,0],T[:,1]];j=np.r_[T[:,1],T[:,2]]
    return connected_components(coo_matrix((np.ones(len(i)),(i,j)),(n,n)),False)[1]
def adj(T,n):
    a=np.r_[T[:,0],T[:,1],T[:,2]];b=np.r_[T[:,1],T[:,2],T[:,0]]
    M=coo_matrix((np.ones(len(a)*2),(np.r_[a,b],np.r_[b,a])),(n,n)).tocsr();return diags(1/np.maximum(1,np.asarray(M.sum(1)).ravel()))@M
def E(x=0,y=0,z=0):return Ro.from_euler('YXZ',[y,x,z],degrees=True).as_matrix()
def arc(a,b):   # shortest rotation a -> b
    a,b=nz(a),nz(b);c=np.cross(a,b);s=np.linalg.norm(c)
    return np.eye(3) if s<1e-9 else Ro.from_rotvec(c/s*np.arctan2(s,a@b)).as_matrix()
# ===================== run-time bones =====================
RB=['hips','chest','neck','head','clavL','uarmL','farmL','handL','clavR','uarmR','farmR','handR','thighL','shinL','footL','thighR','shinR','footR','fingL','fingR']
RI_={n:i for i,n in enumerate(RB)}
MB=dict(hips='root',chest='spine03',neck='neck01',head='head')
for s in 'LR':MB.update({'clav'+s:'clavicle.'+s,'uarm'+s:'upperarm01.'+s,'farm'+s:'lowerarm01.'+s,'hand'+s:'wrist.'+s,'thigh'+s:'upperleg01.'+s,'shin'+s:'lowerleg01.'+s,'foot'+s:'foot.'+s,'fing'+s:'finger3-1.'+s})
def rb(n):
    s=n[-1] if n[-2:] in('.L','.R') else ''
    if n=='root' or n.startswith('pelvis'):return [('hips',1)]
    if n=='spine05':return [('hips',.7),('chest',.3)]
    if n=='spine04':return [('hips',.3),('chest',.7)]
    if n.startswith(('spine','breast')):return [('chest',1)]
    if n.startswith('neck'):return [('neck',1)]
    if n.startswith('finger1'):return [('hand'+s,1)]
    for a,b in(('clavicle','clav'),('shoulder','clav'),('upperarm','uarm'),('lowerarm','farm'),('wrist','hand'),('metacarpal','hand'),('finger','fing'),('upperleg','thigh'),('lowerleg','shin'),('foot','foot'),('toe','foot')):
        if n.startswith(a):return [(b+s,1)]
    return [('head',1)]
M_=np.zeros((len(BN),len(RB)))
for i,n in enumerate(BN):
    for b,w in rb(n):M_[i,RI_[b]]=w
# ===================== bodies =====================
class Body:
    def __init__(s,sex,height,mor):
        s.sex=sex;P=B['positions'].reshape(-1,3).astype(float).copy()
        for n,w in mor.items():
            i,v=target(n);np.add.at(P,i,v*w)
        s.P0=P;s.S=height/(P[:NBV,1].max()-P[:NBV,1].min());s.F=np.array([-1,1,-1.])*s.S;s.K=s.S/.1026
        s.off=np.array([0,-(P[:NBV,1].min()*s.S),0]);s.REST=P*s.F+s.off
        J={k:s.REST[v].mean(0) for k,v in BM['joints'].items()};s.J=J
        s.HD=np.array([J[b['head']] for b in BM['bones']]);s.R=s.bind();s.rp=s.HD[ix['root']].copy()
        s.V=s.pose(s.REST,WT);s.X,s.G=s.fk(s.R);s.W=WT@M_
        s.floor=s.V[:NBV,1].min()
        s.JP=np.array([s.X[ix[MB[b]]] for b in RB])
        e=s.V[BM['joints']['eye.R____head']].mean(0) if 'eye.R____head' in BM['joints'] else None;v=s.V[:NBV];y=v[:,1]-e[1];z=v[:,2]-e[2];hd=s.W[:NBV,RI_['head']]>.9
        k=np.maximum(sm(.062,.085,y),sm(.085,.11,z)*sm(-.02,.015,y))*hd*(np.abs(v[:,0])<s.K*.090);c=np.array([0,e[1]+.03,e[2]+.09]);d=v-c;s.V[:NBV]=v-d/np.linalg.norm(d,axis=1,keepdims=True)*(k*.011)[:,None]
        s.tree=cKDTree(s.V[:NBV]);s.N=vnorm(s.V[:NBV],BT)
    def h(s,n):return s.HD[ix[n]]
    def j(s,n):return s.X[ix[n]]
    def bind(s):
        R={};h=s.h
        for sd in '.L','.R':
            x=-1 if sd=='.L' else 1
            C=E(0,0,-x*5);R['clavicle'+sd]=C;R['shoulder01'+sd]=C
            u=h('lowerarm01'+sd)-h('upperarm01'+sd);f=h('wrist'+sd)-h('lowerarm01'+sd)
            U=arc(u,np.array([x*np.sin(np.radians(15)),-1,.02]));F_=arc(f,np.array([x*np.sin(np.radians(9)),-1,-.16]))
            tw=Ro.from_rotvec(np.array([0,1.,0])*x*np.radians(38)).as_matrix()  # palms to the thighs
            R['upperarm01'+sd]=R['upperarm02'+sd]=U;R['lowerarm01'+sd]=F_;R['lowerarm02'+sd]=Ro.from_rotvec(np.array([0,1.,0])*x*np.radians(20)).as_matrix()@F_
            H=tw@F_;R['wrist'+sd]=H
            ax=nz(H@(h('finger5-1'+sd)-h('finger2-1'+sd)));d=nz(H@(h('finger3-1'+sd)-h('wrist'+sd)))
            # curl towards the palm (inwards, to the thigh)
            sg=1 if np.cross(ax,d)[0]*-x>0 else -1
            for q in range(2,6):
                for j,a in((1,16+3*q),(2,34+5*q),(3,46+6*q)):R['finger%d-%d%s'%(q,j,sd)]=Ro.from_rotvec(ax*sg*np.radians(a)).as_matrix()@H
            for j,a in((1,6),(2,14),(3,24)):R['finger1-%d%s'%(j,sd)]=Ro.from_rotvec(ax*sg*np.radians(a)).as_matrix()@H
            t=h('lowerleg01'+sd)-h('upperleg01'+sd);l=h('foot'+sd)-h('lowerleg01'+sd)
            R['upperleg01'+sd]=R['upperleg02'+sd]=arc(t,np.array([x*.018,-1,-.02]));R['lowerleg01'+sd]=R['lowerleg02'+sd]=arc(l,np.array([-x*.008,-1,.035]))
            td=h('toe3-1'+sd)-h('foot'+sd);R['foot'+sd]=E(0,-x*9-np.degrees(np.arctan2(-td[0],-td[2])),0)
        return R
    def fk(s,R):
        X=np.zeros((len(BN),3));G=np.zeros((len(BN),3,3))
        for i in order:
            p=PAR[i]
            if p is None:G[i]=R.get(BN[i],np.eye(3));X[i]=s.HD[i]
            else:
                j=ix[p];G[i]=R.get(BN[i],G[j]);X[i]=X[j]+G[j]@(s.HD[i]-s.HD[j])
        return X,G
    def pose(s,V,W,t=1.):
        R=s.R if t>=1 else {k:Ro.from_rotvec(Ro.from_matrix(v).as_rotvec()*t).as_matrix() for k,v in s.R.items()}
        X,G=s.fk(R);T=X-np.einsum('nij,nj->ni',G,s.HD);M=np.concatenate([G,T[:,:,None]],2);Q=np.einsum('vb,bij->vij',W,M)
        return np.einsum('vij,vj->vi',Q[:,:,:3],V)+Q[:,:,3]
    def proxy(s,name,ease=0):
        m,a=rd('proxies/'+name+'.pack');r=a['refs'].reshape(-1,3);w=a['weights'].reshape(-1,3);P=s.P0
        sc=np.array([abs(P[p][k]-P[q][k])/d for k,(p,q,d) in enumerate(m['scale'])]);V=(P[r]*w[:,:,None]).sum(1)+a['offsets'].reshape(-1,3)*sc
        V=V*s.F+s.off;Wp=np.einsum('vkb,vk->vb',WT[r],np.maximum(w,0));Wp/=Wp.sum(1,keepdims=True)
        sz=a['faceSizes'].astype(int);f=a['faceVerts'];u=a['faceUVs']
        if len(f)!=4*len(sz):
            o=np.r_[0,np.cumsum(sz)];f=np.array([[*f[o[i]:o[i+1]],0][:4] for i in range(len(sz))]);u=np.array([[*u[o[i]:o[i+1]],0][:4] for i in range(len(sz))])
        f=f.reshape(-1,4).astype(int);u=u.reshape(-1,4).astype(int);q=sz==4
        T=np.concatenate([f[:,[0,1,2]],f[q][:,[0,2,3]]]);U=np.concatenate([u[:,[0,1,2]],u[q][:,[0,2,3]]]);uv=a['uvs'].reshape(-1,2).astype(float)
        return s.pose(V,Wp),T,U,np.c_[uv[:,0],1-uv[:,1]],Wp@M_
    def nearW(s,V,k=6,mask=None):
        t,idx=(s.tree,None) if mask is None else (cKDTree(s.V[:NBV][mask]),np.where(mask)[0])
        d,i=t.query(V,k=k);w=1/(d+.012)**2;w/=w.sum(1,keepdims=True)
        if idx is not None:i=idx[i]
        return np.einsum('vk,vkb->vb',w,s.W[i])
    def push(s,V,d,over=None):
        """keep cloth points at least d outside the skin (or the garment below)"""
        t,B_,N_=over or (s.tree,s.V,s.N);q,i=t.query(V);n=N_[i];g=((V-B_[i])*n).sum(1);m=(g<d)&(q<.09)
        V=V.copy();V[m]+=n[m]*(d-g[m])[:,None];return V
EXP={f'expression/units/{e}/{u}':w*.34 for e in('caucasian','asian','african') for u,w in(('mouth-corner-puller',.42),('eye-left-closure',.13),('eye-right-closure',.13),('eyebrows-left-extern-up',.15),('eyebrows-right-extern-up',.15))}
mac=lambda g,a:{**EXP,f'macrodetails/caucasian-{g}-{a}':.30,f'macrodetails/asian-{g}-{a}':.40,f'macrodetails/african-{g}-{a}':.30}
MEN=Body('m',1.90,{**mac('male','young'),'macrodetails/universal-male-young-averagemuscle-averageweight':1.,'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.35})
WOM=Body('f',1.77,{**mac('female','young'),'macrodetails/universal-female-young-averagemuscle-averageweight':1.,'macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions':.35})
for b in(MEN,WOM):print(b.sex,'height',b.V[:NBV,1].max().round(3),'joints',{k:b.JP[RI_[k]].round(3).tolist() for k in('hips','thighR','shinR','footR','chest','uarmR','farmR','handR','neck','head')})
# ===================== cloth =====================
@nb.njit(cache=False)
def solve_c(X,I,Jx,L,al,lam,w):
    for e in range(len(I)):
        i=I[e];j=Jx[e];d0=X[i,0]-X[j,0];d1=X[i,1]-X[j,1];d2=X[i,2]-X[j,2];l=np.sqrt(d0*d0+d1*d1+d2*d2)+1e-9
        C=l-L[e];s=w[i]+w[j]
        if s==0:continue
        dl=(-C-al[e]*lam[e])/(s+al[e]);lam[e]+=dl;d0*=dl/l;d1*=dl/l;d2*=dl/l
        X[i,0]+=w[i]*d0;X[i,1]+=w[i]*d1;X[i,2]+=w[i]*d2;X[j,0]-=w[j]*d0;X[j,1]-=w[j]*d1;X[j,2]-=w[j]*d2
@nb.njit(cache=False)
def coll(X,Xp,Q,N,th,mu,w):
    for i in range(len(X)):
        if w[i]==0:continue
        a=X[i,0]-Q[i,0];b=X[i,1]-Q[i,1];c=X[i,2]-Q[i,2];d=a*N[i,0]+b*N[i,1]+c*N[i,2]
        if d<th and a*a+b*b+c*c<.02:
            for k in range(3):X[i,k]+=N[i,k]*(th-d)
            a=X[i,0]-Xp[i,0];b=X[i,1]-Xp[i,1];c=X[i,2]-Xp[i,2];d=a*N[i,0]+b*N[i,1]+c*N[i,2]
            X[i,0]-=mu*(a-d*N[i,0]);X[i,1]-=mu*(b-d*N[i,1]);X[i,2]-=mu*(c-d*N[i,2])
def cons(T,TP,X2):
    L={};opp={}
    for t,p in zip(T,TP):
        for k in range(3):
            a,b,c=t[k],t[(k+1)%3],t[(k+2)%3];l=np.linalg.norm(X2[p[k]]-X2[p[(k+1)%3]]);q=(min(a,b),max(a,b))
            L.setdefault(q,[]).append(l);opp.setdefault(q,[]).append((c,p[(k+2)%3],p[k],p[(k+1)%3]))
    st=[(a,b,np.mean(l)) for (a,b),l in L.items()];be=[]
    for q,o in opp.items():
        if len(o)==2:
            l=np.mean(L[q]);r=[]
            for c,pc,pa,pb in o:
                A_,B2,C=X2[pa],X2[pb],X2[pc];u=(C-A_).dot(B2-A_)/l;r.append((u,np.sqrt(max(0,np.dot(C-A_,C-A_)-u*u))))
            be.append((o[0][0],o[1][0],np.hypot(r[0][0]-(l-r[1][0]),r[0][1]+r[1][1])))
    return st,be
def colbody(b,t,extra=None):
    V=b.pose(b.REST,WT,t)[:NBV];N=vnorm(V,BT);P=[V,(V[BT[:,1]]+V[BT[:,2]])/2,(V[BT[:,1]]+V[BT[:,0]])/2];n=[N,N[BT[:,1]]+N[BT[:,2]],N[BT[:,1]]+N[BT[:,0]]]
    if extra is not None and t>=1:P.append(extra[0]);n.append(extra[1])
    P=np.concatenate(P);n=np.concatenate(n);return P,n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
def sim(b,X,T,TP,X2,frames,pose,thick=.006,bend=6e-4,it=20,V0=None,g=-9.8,damp=.985,extra=None,pin=None,more=None,selfr=0):
    st,be=cons(T,TP,X2);st+=(more or []);a=np.array([(i,j) for i,j,_ in st+be]);L=np.array([l for *_,l in st+be]);ns=len(st)
    o=np.argsort(-X[a[:ns,0],1]+np.random.RandomState(1).rand(ns)*.03);a[:ns]=a[:ns][o];L[:ns]=L[:ns][o]
    dt=1/60;al=np.r_[np.full(ns,1e-7),np.full(len(be),bend)]/dt**2;w=np.ones(len(X));V=np.zeros_like(X) if V0 is None else V0
    if pin is not None:w[pin]=0
    ls=None
    for f in range(frames):
        s=pose(f)
        if s!=ls:BP,BNn=colbody(b,s,extra);kt=cKDTree(BP);ls=s
        V=V*damp;V[:,1]+=g*dt;V[w==0]=0;Xp=X.copy();X=X+V*dt;lam=np.zeros(len(L));_,nn=kt.query(Xp,workers=4);Q=BP[nn];N=BNn[nn]
        for k in range(it):
            solve_c(X,a[:,0],a[:,1],L,al,lam,w)
            if k%2==1:coll(X,Xp,Q,N,thick,.12,w)
        V=(X-Xp)/dt;sp=np.linalg.norm(V,axis=1);V*=np.minimum(1,3/(sp+1e-9))[:,None]
    return X,V
def subdiv(T,TP,n,X2):
    ed={};ep={};nT=[];nP=[];P=[*X2];par=[]
    def m(a,b):
        k=(min(a,b),max(a,b))
        if k not in ed:ed[k]=n+len(ed);par.append(k)
        return ed[k]
    def mp(a,b):
        k=(min(a,b),max(a,b))
        if k not in ep:ep[k]=len(P);P.append((P[a]+P[b])/2)
        return ep[k]
    for t,p in zip(T,TP):
        a,b,c=t;x,y,z=m(a,b),m(b,c),m(c,a);nT+=[(a,x,z),(x,b,y),(z,y,c),(x,y,z)]
        a,b,c=p;x,y,z=mp(a,b),mp(b,c),mp(c,a);nP+=[(a,x,z),(x,b,y),(z,y,c),(x,y,z)]
    return np.array(nT),np.array(nP),n+len(ed),np.array(P),np.array(par)
def bez(a,b,c,n):
    t=np.linspace(0,1,n+1)[:,None];return (1-t)**2*a+2*t*(1-t)*b+t*t*c
def lin(a,b,n):return a+(b-a)*np.linspace(0,1,n+1)[:,None]
def pattern(b,o,cache):
    """front + back panel, welded at the seams, dropped on the body. o in metres"""
    f_=WK+cache+'.npz'
    if os.path.exists(f_):return dict(np.load(f_))
    t0=time.time();SP=o['sp'];ang=np.radians(o['ang']);ca,sa=np.cos(ang),np.sin(ang)
    nk=np.array([o['neck'],0.]);Sh=np.array([o['sh'],-o['drop']]);E1=Sh+o['sl']*np.array([ca,-sa]);E2=E1+o['cuff']*np.array([-sa,-ca]);Am=np.array([o['chest'],-o['arm']]);HS=np.array([o['hem'],-o['len']]);WSt=np.array([o['waist'],-o['wy']])
    n_=lambda a,c:max(1,int(round(np.linalg.norm(np.array(a)-c)/SP)))
    def panel(front):
        dep=o['nf'] if front else o['nb'];wsp=bez(Am,2*WSt-(Am+HS)/2,HS,n_(Am,HS))
        segs=[bez(np.array([0,-dep]),np.array([o['neck']*.86,-dep]),nk,5 if front else 4),lin(nk,Sh,n_(nk,Sh)),lin(Sh,E1,n_(Sh,E1)),lin(E1,E2,n_(E1,E2)),lin(E2,Am,n_(E2,Am)),wsp,bez(HS,HS*[.55,1]+[0,-.03],np.array([0,-o['len']-.028]),n_(HS,[0,HS[1]]))]
        R=[];tag=[]
        for s,n in zip(segs,('neck','sh','sl','end','und','side','hem')):
            for p in s[:-1]:R.append(p);tag.append(n)
        R.append(segs[-1][-1]);tag.append('hem');R=np.array(R);B_=np.concatenate([R,R[1:-1][::-1]*[-1,1]]);tg=tag+tag[1:-1][::-1]
        pa=Path(B_);lo,hi=B_.min(0),B_.max(0);hy=SP*np.sqrt(3)/2;I=[]
        for r,y in enumerate(np.arange(lo[1],hi[1],hy)):
            for x in np.arange(0,hi[0]+SP,SP)+(SP/2 if r%2 else 0):
                for q in({x,-x}):
                    if pa.contains_point((q,y)):I.append((q,y))
        I=np.array(I);d=cKDTree(np.concatenate([B_,(B_+np.roll(B_,-1,0))/2])).query(I)[0];Q=np.concatenate([B_,I[d>.62*SP]])
        T=Delaunay(Q).simplices;T=T[pa.contains_points(Q[T].mean(1))];u=Q[T[:,1]]-Q[T[:,0]];w=Q[T[:,2]]-Q[T[:,0]];a=u[:,0]*w[:,1]-u[:,1]*w[:,0];k=np.abs(a)>1e-7;T=T[k];a=a[k];T[a<0]=T[a<0][:,::-1]
        return Q,T,len(B_),tg
    F=panel(True);B_=panel(False);nF=len(F[0]);kb=cKDTree(F[0][:F[2]]);mp=np.arange(len(B_[0]))+nF
    for i in range(B_[2]):
        d,j=kb.query(B_[0][i])
        if d<1e-6:
            x,y=B_[0][i]
            if B_[3][i]=='side' and y<-o['slit']:continue
            if F[3][j] in('hem','neck'):continue
            if F[3][j]=='end' and np.abs(np.abs(F[0][j])-np.abs(E1)).max()>1e-6:continue
            mp[i]=j
    P2=np.concatenate([F[0],B_[0]]);side=np.r_[np.ones(nF),-np.ones(len(B_[0]))];T=np.concatenate([F[1],mp[B_[1]]]);TP=np.concatenate([F[1],B_[1]+nF])
    T[:len(F[1])]=T[:len(F[1])][:,::-1];TP[:len(F[1])]=TP[:len(F[1])][:,::-1]     # front faces -z
    use=np.unique(T);rm=-np.ones(len(P2),int);rm[use]=np.arange(len(use));T=rm[T];pv=rm[np.r_[np.arange(nF),mp]]
    sj,ej=b.h('upperarm01.R'),b.h('lowerarm01.R');zs=b.h('spine02')[2];cz=lambda x:zs+(ej[2]-zs)*np.clip((np.abs(x)-.15)/(ej[0]-.15),0,1)
    p=P2[use];bd=F[0][:F[2]][[i for i in range(F[2]) if F[3][i] in('sh','sl','und','side')]];d=cKDTree(bd).query(p)[0];prof=np.sqrt(np.clip(d/.13,0,1));neckY=b.h('neck01')[1]+.035
    X=np.stack([p[:,0]*1.02,neckY+p[:,1],cz(p[:,0])-side[use]*prof*o.get('puff',.17)],1)
    X,V=sim(b,X,T,TP,P2,50,lambda f:0.,g=-2.)
    X,V=sim(b,X,T,TP,P2,170,lambda f:min(1,f/110),V0=V,extra=o.get('extra'))
    Tf,TPf,n,P2f,par=subdiv(T,TP,len(X),P2);X1=np.concatenate([X,(X[par[:,0]]+X[par[:,1]])/2]);G=np.array(o.get('slack',[1.07,1.02]))
    X1,_=sim(b,X1,Tf,TPf,P2f*G,150,lambda f:1.,thick=.008,bend=2e-4,it=34,extra=o.get('extra'),more=cons(T,TP,P2*G)[0],damp=.97)
    Af=adj(Tf,len(X1))
    for _ in range(3):X1=X1+.45*(Af@X1-X1)
    r=dict(X=X1,Tf=Tf,TPf=TPf,P2f=P2f,T=T,TP=TP,P2=P2,pv=pv,nc=len(X),nF=nF,nt=len(F[1]))
    np.savez(f_,**r);print(cache,'coarse',len(X),len(T),'t',round(time.time()-t0,1),X1.min(0).round(2),X1.max(0).round(2));return r
# ===================== parts =====================
PARTS={};TILES={}
def part(name,V,N,T,uv,W,pal,tile,near,far,fl=0.,face=0.,two=False,mode='body'):
    V=np.asarray(V,float);PARTS[name]=dict(name=name,V=V,N=N,T=np.asarray(T,int),uv=uv,W=W,pal=np.broadcast_to(np.asarray(pal,float),len(V)).copy(),fl=np.broadcast_to(np.asarray(fl,float),len(V)).copy(),face=np.broadcast_to(np.asarray(face,float),len(V)).copy(),tile=tile,near=near,far=far,mode=mode)
def soup(V,T,U,uv,W,keep=None,N=None):
    if keep is not None:T,U=T[keep],U[keep]
    N=vnorm(V,T) if N is None else N;u,inv=np.unique(np.stack([T.ravel(),U.ravel()],1),axis=0,return_inverse=True);return V[u[:,0]],N[u[:,0]],uv[u[:,1]],inv.reshape(-1,3),W[u[:,0]]
SKIN,TOP,LOWER,ACC,HAIR,SHOE,DECK,_,WHITE=range(9)
def skirtW(b,V,W,lo=1.,x0=.085,hang=.9,shins=False):
    """cloth below the hips follows both thighs, softly blended across the middle"""
    W=W.copy();y=V[:,1];hy=b.JP[RI_['thighR']][1];ky=b.JP[RI_['shinR']][1]
    a=sm(hy+.03,hy-.20,y)*hang;r=sm(-x0,x0,V[:,0]);k=sm(ky+.10,ky-.10,y) if shins else 0*y
    S=np.zeros_like(W);S[:,RI_['hips']]=1-a
    for s,q in(('R',r),('L',1-r)):S[:,RI_['thigh'+s]]=a*q*(1-k);S[:,RI_['shin'+s]]=a*q*k
    t=sm(hy+.12,hy-.02,y)[:,None];return W*(1-t)+S*t
def garment(b,name,g,scale,near,far,pal,keep=None):
    """pattern garment -> low mesh part + tangent normal tile"""
    X,Tf,TPf,P2f,T,TP,P2,pv=(g[k] for k in('X','Tf','TPf','P2f','T','TP','P2','pv'));nF=int(g['nF']);nt=int(g['nt']);nc=int(g['nc'])
    isF=np.zeros(len(P2f),bool);isF[np.unique(TPf[:nt*4])]=True;x0,y0=P2[:,0].min()-.008,-P2[:,1].max()-.008;w=-2*x0;hh=-P2[:,1].min()-y0+.008
    pw,ph=int(w*scale),int(hh*scale);uvf=np.stack([((P2f[:,0]-x0)/w+~isF)/2,(-P2f[:,1]-y0)/hh],1)   # front and back side by side
    TILES[name]=dict(w=pw*2,h=ph);Nf=vnorm(X,Tf);Xl=X[:nc];Nl=vnorm(Xl,T);uvl=uvf[:len(P2)]
    TILES[name]['n']=bakeN(uvl,TP,Xl[T],Nl[T],uvf,TPf,Nf[Tf],pw*2,ph)
    W=b.nearW(Xl,mask=g.get('mask'));Ad=adj(T,nc)
    for _ in range(10):W=.5*W+.5*(Ad@W)
    for s in 'LR':W[:,RI_['farm'+s]]+=W[:,RI_['hand'+s]]+W[:,RI_['fing'+s]];W[:,RI_['hand'+s]]=0;W[:,RI_['fing'+s]]=0
    arm=np.maximum(W[:,RI_['uarmL']]+W[:,RI_['farmL']],W[:,RI_['uarmR']]+W[:,RI_['farmR']])
    pc=np.zeros((nc,2));pc[pv]=P2;sk=skirtW(b,Xl,W,hang=.80);far_=(np.abs(pc[:,0])>g['chest']+.02)&(pc[:,1]>-.60)
    W=np.where(far_[:,None],W,sk);W/=W.sum(1,keepdims=True);fl=np.where(far_,0,sm(.45,.9,-pc[:,1]))
    part(name,Xl[pv],Nl[pv],TP,uvl,W[pv],pal,name,near,far,fl=fl[pv]);return Xl,Nl,W,T,pc
@nb.njit(cache=False)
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
    out=np.zeros((hh,w,attr.shape[2]));cov=np.full((hh,w),-9.);raster(uv.astype(float),T.astype(np.int64),attr.astype(float),w,hh,out,cov);return out,cov>-5
def fill(im,m,n=16):
    im=im.copy();m=m.copy()
    for _ in range(n):
        s=np.zeros_like(im);c=np.zeros(m.shape)
        for d in((0,1),(0,-1),(1,0),(-1,0)):s+=np.roll(im*m[...,None],d,(0,1));c+=np.roll(m,d,(0,1))
        k=(~m)&(c>0);im[k]=s[k]/c[k][:,None];m=m|k
    return im
def blur(a,s):
    r=int(3*s)+1;g=np.exp(-np.arange(-r,r+1)**2/(2*s*s));g/=g.sum()
    for ax in(0,1):a=np.apply_along_axis(lambda v:np.convolve(np.pad(v,r,'edge'),g,'valid'),ax,a)
    return a
def bakeN(uvl,TP,Pl,Nl,uvh,Th,Nh,w,hh):
    """object normals of the fine mesh -> tangent space of the coarse one (green = v down)"""
    e1=Pl[:,1]-Pl[:,0];e2=Pl[:,2]-Pl[:,0];a=uvl[TP[:,1]]-uvl[TP[:,0]];b_=uvl[TP[:,2]]-uvl[TP[:,0]];d=a[:,0]*b_[:,1]-a[:,1]*b_[:,0];d=np.where(np.abs(d)<1e-12,1e-12,d)
    tu=(e1*b_[:,1:2]-e2*a[:,1:2])/d[:,None];tv=(e2*a[:,0:1]-e1*b_[:,0:1])/d[:,None];at=np.concatenate([Nl,np.repeat(tu[:,None],3,1),np.repeat(tv[:,None],3,1)],2)
    L,c1=rast(uvl,TP,at,w,hh);H,c2=rast(uvh,Th,Nh,w,hh);u=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
    n=u(L[...,:3]);H=u(H);t=L[...,3:6];t=u(t-n*(t*n).sum(-1,keepdims=True));v=L[...,6:9];v=v-n*(v*n).sum(-1,keepdims=True);v=u(v-t*(v*t).sum(-1,keepdims=True))
    R=np.stack([(H*t).sum(-1),(H*v).sum(-1),(H*n).sum(-1)],-1);ok=c1&c2;R[~ok]=[0,0,1];R=fill(R,ok,6);return u(R)
def foldshade(n,k=1.6):
    """soft darkening in the valleys of a normal tile"""
    c=np.gradient(n[...,0],axis=1)+np.gradient(n[...,1],axis=0);c=blur(c,1.2)+blur(c,3.5)*3;return np.clip(1+k*c*.5,.74,1.10)
# ===================== jeans first: the kurta and kameez hang over them =====================
def jeans(b,wide,ank,name):
    V,T,U,uv,W=b.proxy('outfit_male_casualsuit03');cc=comps(T,len(V));ids=[k for k in set(cc) if (cc==k).sum()>150]
    lw=[k for k in ids if V[cc==k,1].min()<.3];m=np.isin(cc[T[:,0]],lw);T,U=T[m],U[m]
    for sd,x in(('R',1),('L',-1)):   # loosen the leg around its own axis
        s=V[:,0]*x>0;a,k,f=(b.JP[RI_[n+sd]] for n in('thigh','shin','foot'))
        y=V[:,1];t=np.clip((a[1]-y)/(a[1]-f[1]),0,1.15);c=np.where((y>k[1])[:,None],a+(k-a)*np.clip((a[1]-y)/(a[1]-k[1]),0,1)[:,None],k+(f-k)*((k[1]-y)/(k[1]-f[1]))[:,None])
        q=1+(wide-1)*sm(.05,.45,t)+(ank-wide)*sm(.80,.98,t);d=V-c;d[:,1]=0;V=np.where(s[:,None],V+d*(q-1)[:,None],V)
    return V,T,U,uv,W
JM=jeans(MEN,1.10,1.04,'pants_m');JW=jeans(WOM,1.06,.96,"pants_w");SW=jeans(WOM,1.30,.90,'salwar')
def ex(j):
    N=vnorm(j[0],j[1]);u=np.unique(j[1]);return j[0][u],N[u]
KO=dict(sp=.030,ang=41,neck=.082,sh=.228,drop=.075,sl=.50,cuff=.135,chest=.275,arm=.29,waist=.265,wy=.48,hem=.325,len=.98,slit=.72,nf=.085,nb=.02,extra=ex(JM));KU=pattern(MEN,KO,'kurta')
KA=pattern(WOM,dict(sp=.029,ang=41,neck=.092,sh=.188,drop=.062,sl=.31,cuff=.130,chest=.250,arm=.262,waist=.228,wy=.40,hem=.315,len=.93,slit=.66,nf=.105,nb=.035,extra=ex(SW),slack=[1.05,1.02]),'kameez')
KU['chest']=.275;KA["chest"]=.250
def loops(T):
    e={(t[c],t[(c+1)%3]) for t in T for c in range(3)};nx={a:b for a,b in e if (b,a) not in e};L=[]
    while nx:
        s=next(iter(nx));l=[s];c=nx.pop(s)
        while c!=s and c in nx:l.append(c);c=nx.pop(c)
        L.append(np.array(l))
    return L
# settle the garments: no crumpled cuffs, no body detail showing through
def sleeve(b,g,X,P,o,r0,r1):
    """the simulated sleeve slips off a hanging forearm: below the elbow lay it round the arm by its pattern position"""
    ca,sa=np.cos(np.radians(o['ang'])),np.sin(np.radians(o['ang']));Sh=np.array([o['sh'],-o['drop']]);p=np.abs(P[:,:1])*[1,0]+P*[0,1]-Sh
    e=p@[ca,-sa];f=p@[-sa,-ca];am=np.array([o['chest'],-o['arm']])-Sh;ea,fa=am@[ca,-sa],am@[-sa,-ca];v=np.clip(f/(o['cuff']+(fa-o['cuff'])*(o['sl']-e)/(o['sl']-ea)),0,1)
    fr=np.zeros(len(X),bool);fr[g['Tf'][:int(g['nt'])*4].ravel()]=True;th=np.pi*v*np.where(fr,1,-1);X=X.copy()
    for sd,sg in(('R',1),('L',-1)):
        a,k,h=(b.JP[RI_[n+sd]] for n in('uarm','farm','hand'));la=np.linalg.norm(k-a);w=sm(la-.09,la+.05,e)*(P[:,0]*sg>0)*(np.abs(P[:,0])>o['chest']+.01)*(P[:,1]>-.60)
        c=np.where((e<la)[:,None],a+(k-a)*(e/la)[:,None],k+nz(h-k)*(e-la)[:,None]);ax=nz(h-a);out=np.array([sg,0,0]);out=nz(out-ax*(out@ax));fwd=nz(np.array([0,0,-1])+ax*ax[2]);t=np.clip((e-la)/(o['sl']-la),0,1)
        q=c+(np.cos(th)[:,None]*out+np.sin(th)[:,None]*fwd)*(r0+(r1-r0)*t)[:,None];X=X+(q-X)*w[:,None]
    return b.push(X,.007)
def iron(b,g,d,ej,ov_,slv=None):
    X=g['X'];Tf=g['Tf'];Af=adj(Tf,len(X));fx=np.zeros(len(X),bool);P=np.zeros((len(X),2));P[Tf.ravel()]=g['P2f'][g['TPf'].ravel()]
    k=.10+.5*sm(ej-.09,ej,np.abs(P[:,0])*.76-P[:,1]*.65);tor=sm(g['chest'],g['chest']-.05,np.abs(P[:,0]))
    for i in range(14):
        X=X+(Af@X-X)*k[:,None]
        if i%3==2:X=b.push(X,d)
    q,i=b.tree.query(X);h=((X-b.V[i])*b.N[i]).sum(1);X=X+b.N[i]*(np.maximum(0,.016-h)*tor*(q<.06)*.8)[:,None]
    X=b.push(X,.007,ov_)
    if slv:X=sleeve(b,g,X,P,*slv)
    for _ in range(4):X=X+(Af@X-X)*.35
    for l in [l for l in loops(Tf) if np.abs(P[l][:,0]).mean()>g['chest']+.05]:
        sd='R' if P[l][:,0].mean()>0 else 'L';ax=nz(b.JP[RI_['hand'+sd]]-b.JP[RI_['farm'+sd]]);c=X[l].mean(0);q=X[l]-c;q-=np.outer(q@ax,ax);rr=np.linalg.norm(q,axis=1);X[l]=c+q/rr[:,None]*(rr*.35+rr.mean()*.68)[:,None];X[l]=b.push(X[l],.005);fx[l]=True
        near_=np.linalg.norm(X-c,axis=1)<.12
        for _ in range(16):X=X+((Af@X-X)*.6)*(near_&~fx)[:,None]
    X[~fx]=b.push(X[~fx],.005);g['X']=X
ovr=lambda j:(cKDTree(j[0]),j[0],vnorm(j[0],j[1]))
iron(MEN,KU,.007,.62,ovr(JM),(KO,.056,.047));iron(WOM,KA,.007,.42,ovr(SW))
KXl,KNl,KW,KT,Kpc=garment(MEN,'kurta',KU,170,1250,230,TOP);AXl,ANl,AW_,AT_,Apc=garment(WOM,'kameez',KA,180,1200,230,TOP)
def bone(n):
    w=np.zeros(len(RB)+1);w[RI_[n] if n in RI_ else len(RB)]=1;return w
def tube(name,rings,Wr,pal,tile,near,far,closed=True,capends=False,fl=0.,uvs=(1,1),mode='body'):
    """loft of rings (each n points); normals point away from the ring centres"""
    R=np.array(rings,float);m,n=R.shape[:2];c=1 if closed else 0;im=np.r_[np.arange(n),[0]*c].astype(int);V=R[:,im].reshape(-1,3);q=n+c
    uv=np.stack([np.tile(np.arange(q)/(q-1)*uvs[0],m),np.repeat(np.arange(m)/(m-1)*uvs[1],q)],1);r,i=np.mgrid[0:m-1,0:q-1];a=(r*q+i).ravel();T=np.concatenate([np.stack([a,a+1,a+q],1),np.stack([a+1,a+q+1,a+q],1)])
    key=np.repeat(np.arange(m),q)*n+np.tile(im,m);N=vnorm(R.reshape(-1,3),key[T])[key]
    ctr=np.repeat(R.mean(1),q,0)
    if ((V-ctr)*N).sum()<0:T=T[:,::-1];N=-N
    if isinstance(Wr,str):W=np.tile(bone(Wr),(len(V),1))
    elif len(Wr)==len(V):W=Wr
    elif len(Wr)==n*m:W=np.asarray(Wr)[key]
    else:W=np.tile(np.asarray(Wr)[im],(m,1))
    if capends:
        for e in(0,m-1):
            o=len(V);V=np.r_[V,R[e],R[e].mean(0)[None]];d=nz(R[e].mean(0)-R[1 if e==0 else m-2].mean(0));N=np.r_[N,np.tile(d,(n+1,1))];uv=np.r_[uv,np.full((n+1,2),.5)];W=np.r_[W,W[[e*q]*(n+1)]]
            t=np.array([(o+i,o+(i+1)%n,o+n) for i in range(n)])
            if np.cross(R[e][1]-R[e][0],R[e].mean(0)-R[e][0])@d<0:t=t[:,::-1]
            T=np.r_[T,t]
    part(name,V,N,T,uv,W,pal,tile,near,far,fl=fl,mode=mode)
# ---- kurta collar, kameez piping ----
def smooth(P,n):
    for _ in range(n):P=.5*P+.25*(np.roll(P,1,0)+np.roll(P,-1,0))
    return P
def neckloop(X,pc,T):return [l for l in loops(T) if abs(pc[l][:,0].mean())<.05 and pc[l][:,1].mean()>-.15][0]
def rad(P):
    r=P-P.mean(0);r[:,1]=0;return r/np.linalg.norm(r,axis=1,keepdims=True)
l=neckloop(KXl,Kpc,KT);P=smooth(KXl[l],3);r=rad(P);u=np.array([0,1.,-.10])
tube('collar',[P+r*.006-u*.010,P+r*.003+u*.004,P-r*.006+u*.034,P-r*.011+u*.034,P-r*.012+u*.006],KW[l],TOP,'sw:plain',150,40)
l=neckloop(AXl,Apc,AT_);P=smooth(AXl[l],2);r=rad(P)
tube('piping',[P+r*.010-u*.004,P+r*.004+u*.006,P-r*.004+u*.003],AW_[l],ACC,'sw:plain',100,24)
# ---- shirt, tee ----
def mh(b,name,src,ease,near,far,tile,pal,crop=None):
    V,T,U,uv,W=b.proxy(src);cc=comps(T,len(V));lw=[k for k in set(cc) if V[cc==k,1].min()<.3];m=~np.isin(cc[T[:,0]],lw)
    V=V+vnorm(V,T)*ease
    if b.sex=='f':  # clothes hang from the bust, they are not painted on
        A_=adj(T,len(V))
        for _ in range(10):V=V+(A_@V-V)*.45
        V=b.push(V,.009)
    u=uv if crop is None else (uv-crop[0])/(np.array(crop[1])-crop[0])
    q=soup(V,T,U,u,np.where((W[:,[RI_[k+s] for k in('uarm','farm','hand') for s in 'LR']].sum(1)>.35)[:,None],W,skirtW(b,V,W,hang=.55)),m);part(name,q[0],q[1],q[3],q[2],q[4],pal,tile,near,far)
mh(MEN,'shirt','outfit_male_casualsuit03',.004,1300,230,'suit',TOP)
TC=((0,0),(.95,.40));mh(MEN,'tee_m','outfit_male_casualsuit06',.004,900,190,'tee',TOP,TC);mh(WOM,'tee_w','outfit_male_casualsuit06',.003,900,190,'tee',TOP,TC)
# ---- trousers ----
def pants(b,name,J,cut,near,far,hem=None):
    V,T,U,uv,W=J
    if hem:V=V-vnorm(V,T)*(.020*sm(hem+.02,hem+.12,V[:,1]))[:,None]
    c=V[T].mean(1)[:,1];q=soup(V,T,U,uv,W,c<cut);part(name,q[0],q[1],q[3],q[2],q[4],LOWER,'suit',near,far)
pants(MEN,'jeans',JM,1.12,850,190);pants(MEN,'pyjama',JM,.80,520,120,.63);pants(WOM,'jeans_w',JW,1.02,800,180);pants(WOM,'salwar',SW,.76,520,120,.56)
# ---- head, neck, hands, arms, feet ----
r0=MEN.REST[:NBV];uc=BUV[BU].mean(1);mw=lambda ks,sd='':MEN.W[:NBV][:,[RI_[k] for k in ks]].sum(1)
selv=(r0[:,1]>MEN.h('neck01')[1]-.06)&(np.abs(r0[:,0])<.12);fs=selv[BT].all(1);cc=comps(BT[fs],NBV);fs&=cc[BT[:,0]]==np.bincount(cc[BT[fs][:,0]]).argmax();fs&=~((uc[:,0]<.63)&(uc[:,1]>.2));fh=fs&(uc[:,0]>.63);fnk=fs&~fh
handw=mw(['handL','handR','fingL','fingR']);arw=handw+mw(['farmL','farmR','uarmL','uarmR']);ftw=mw(['footL','footR','shinL','shinR'])
fnk=fnk|((BT<NBV).all(1)&(uc[:,0]<.63)&(uc[:,1]<.25)&(r0[BT][:,:,1].min(1)>MEN.h('neck01')[1]-.16)&(np.abs(r0[BT][:,:,0]).max(1)<.13)&(arw[BT].max(1)<.3))
isl=uc[:,1]>.78;HF=isl&(handw[BT].mean(1)>.4);AF=~isl&(arw[BT].min(1)>.55);FF=(ftw[BT].min(1)>.9)&(MEN.V[:NBV,1][BT].max(1)<.16);xs=r0[BT[:,0],0]<0
SKT={}
def bb(m):
    u=BUV[BU[m]].reshape(-1,2);return u.min(0)-.002,u.max(0)+.002
SKT['face']=bb(fh);SKT['neck']=bb(fnk)
for s,m in(('L',xs),('R',~xs)):SKT['hand'+s]=bb(HF&m);SKT['arm'+s]=bb(AF&m);SKT['foot'+s]=bb(FF&m)
def skinpart(b,name,mask,tile,near,far,face=0):
    q=soup(b.V[:NBV],BT,BU,BUV,b.W[:NBV],mask);b0,b1=SKT[tile];part(name,q[0],q[1],q[3],(q[2]-b0)/(b1-b0),q[4],SKIN,tile,near,far,face=face)
for b in(MEN,WOM):
    x=b.sex;skinpart(b,'head_'+x,fh,'face',980,220,1);p=PARTS['head_'+x];e_=b.V[BM['joints']['eye.R____head']].mean(0);v=p['V']-e_;p['pal'][(v[:,1]>.015)&(v[:,2]>.10)&(np.abs(v[:,0])<.05)]=HAIR   # no skin through a parting at the back
    skinpart(b,'neck_'+x,fnk,'neck',110,24)
    for s,m in(('L',xs),('R',~xs)):
        skinpart(b,'hand%s_%s'%(s,x),HF&m,'hand'+s,240,34);skinpart(b,'foot%s_%s'%(s,x),FF&m,'foot'+s,150,30)
        d=(b.V[:NBV]-b.JP[RI_['farm'+s]])@nz(b.JP[RI_['hand'+s]]-b.JP[RI_['farm'+s]]);skinpart(b,'arm%s_%s'%(s,x),AF&m&(d[BT].min(1)>-.16),'arm'+s,150,36);skinpart(b,'fore%s_%s'%(s,x),AF&m&(d[BT].min(1)>(.075 if x=='m' else .005)),'arm'+s,80,20)
    V,T,U,uv,W=b.proxy('eyes_low-poly');ey=np.array([V[V[:,0]*s>0].mean(0) for s in(-1,1)]);q=soup(V,T,U,uv,np.zeros((len(V),len(RB))),V[T].mean(1)[:,2]<ey[0,2]-.002)
    part('eyes_'+x,q[0],q[1],q[3],q[2],np.tile(bone('head'),(len(q[0]),1)),WHITE,'eye',70,0);b.eye=ey;b.eyeR=np.linalg.norm(V[V[:,0]>0]-ey[1],axis=1).max()
# ---- shoes / sandals ----
for b in(MEN,WOM):
    V,T,U,uv,W=b.proxy('shoes_shoes04');W=np.zeros_like(W);W[V[:,0]<0,RI_['footL']]=1;W[V[:,0]>0,RI_['footR']]=1
    for sg,n in((-1,'footL'),(1,'footR')):   # the collar of the shoe stays inside the trouser leg
        c=b.JP[RI_[n]];k=.20*sm(.055,.10,V[:,1])*(V[:,0]*sg>0);V=V+(c-V)*np.stack([k,0*k,k],1)
    q=soup(V,T,U,uv,W);part('shoes_'+b.sex,q[0],q[1],q[3],q[2],q[4],SHOE,'shoe',360,70);b.shoeY=V[:,1].min()
    for s,x in(('L',-1),('R',1)):
        F=b.V[:NBV][(b.V[:NBV,0]*x>0)&(b.V[:NBV,1]<.05)];th=np.linspace(0,2*np.pi,18,endpoint=False);c=F.mean(0);d=np.stack([np.cos(th),np.sin(th)],1);z=((F-c)[:,[0,2]]@d.T).max(0)
        P=np.array([np.linalg.solve(np.array([d[i],d[(i+1)%18]]),[z[i]+.006,z[(i+1)%18]+.006]) for i in range(18)]);R=lambda y,g=1:np.c_[c[0]+P[:,0]*g,np.full(18,y),c[2]+P[:,1]*g];f=b.floor
        tube('sandal%s_%s'%(s,b.sex),[R(f-.022,.96),R(f-.018),R(f-.002),R(f+.003,.97)],'foot'+s,WHITE,'sw:brown',90,24,capends=True)
        G=b.V[:NBV][(b.V[:NBV,0]*x>0)&(np.abs(b.V[:NBV,2]-(c[2]-.035))<.02)&(b.V[:NBV,1]<.12)];g=G.mean(0);a=np.linspace(-.15,np.pi+.15,12);rr=[((G-g)@np.array([np.cos(t),np.sin(t),0])).max()+.004 for t in a]
        S=np.array([[g[0]+r_*np.cos(t),g[1]+r_*np.sin(t),0] for t,r_ in zip(a,rr)]);tube('strap%s_%s'%(s,b.sex),[S+[0,0,c[2]-.055],S+[0,.004,c[2]-.018]],'foot'+s,WHITE,'sw:brown',44,0,closed=False)
# ===================== sari, dupatta: lofted cloth laid over the body =====================
def grid(m,n):
    r,i=np.mgrid[0:m-1,0:n-1];a=(r*n+i).ravel();return np.concatenate([np.stack([a,a+1,a+n],1),np.stack([a+1,a+n+1,a+n],1)])
def loft2(name,P,Ph,W,pal,near,far,tw,th_,fl=0.,wrap=False):
    """low grid P (m,n,3) and its fine twin Ph -> part with a baked normal tile"""
    m,n=P.shape[:2];M,Nn=Ph.shape[:2];T=grid(m,n);Th=grid(M,Nn);V=P.reshape(-1,3);H=Ph.reshape(-1,3)
    def nrm(V,T,m,n):
        N=vnorm(V,T).reshape(m,n,3)
        if wrap:a=N[:,0]+N[:,-1];a/=np.linalg.norm(a,axis=1,keepdims=True)+1e-9;N[:,0]=N[:,-1]=a
        return N.reshape(-1,3)
    N=nrm(V,T,m,n);NH=nrm(H,Th,M,Nn);q,i=WOM.tree.query(V);out=((V-np.array([0,0,0])-WOM.V[i])*N).sum(1).mean()
    if out<0:T=T[:,::-1];Th=Th[:,::-1];N=-N;NH=-NH
    uv=lambda m,n:np.stack([np.tile(np.linspace(0,1,n),m),np.repeat(np.linspace(0,1,m),n)],1)
    u,uh=uv(m,n),uv(M,Nn);TILES[name]=dict(w=tw,h=th_,n=bakeN(u,T,V[T],N[T],uh,Th,NH[Th],tw,th_))
    part(name,V,N,T,u,W,pal,name,near,far,fl=fl)
def cat(P,n):  # catmull-rom through the rows of P (k,...)
    P=np.asarray(P,float);k=len(P);t=np.linspace(0,k-1,n);i=np.minimum(t.astype(int),k-2);f=(t-i).reshape(-1,*[1]*(P.ndim-1));g=lambda j:P[np.clip(j,0,k-1)]
    a,b,c,d=g(i-1),g(i),g(i+1),g(i+2);return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f**2+(3*b-a-3*c+d)*f**3)
def strip(name,In,Out,over,pal,near,far,d,plm,W0=None,tw=70,th_=300,ns=46,nw=9,flend=None):
    def mk(ns,nw,ridges):
        I,O=cat(In,ns),cat(Out,ns);w=np.linspace(0,1,nw)[None,:,None];P=I[:,None]*(1-w)+O[:,None]*w
        for q in range(14):
            Q=P.copy();Q[1:-1]=.5*P[1:-1]+.25*(P[2:]+P[:-2]);Q[:,1:-1]=.6*Q[:,1:-1]+.2*(Q[:,2:]+Q[:,:-2]);P=Q
            V=WOM.push(WOM.push(P.reshape(-1,3),d),d*.75,over);P=V.reshape(ns,nw,3)
        N=vnorm(P.reshape(-1,3),grid(ns,nw)).reshape(ns,nw,3);_,i=WOM.tree.query(P.reshape(-1,3));s=np.sign(((P.reshape(-1,3)-WOM.V[i])*N.reshape(-1,3)).sum(1).mean())
        x=np.linspace(0,1,nw)[None,:];y=np.linspace(0,1,ns)[:,None];a=plm*(.55+.45*np.cos((y-.5)*5));h=a*np.sin(x*np.pi*2*4.5+y*5+.6*np.sin(y*11))+a*.6*np.sin(x*np.pi*2*2.2-y*9)
        return P+N*s*((h if ridges else h*.35)+a*1.0)[...,None]
    P=mk(ns,nw,0);Ph=mk(ns*4,(nw-1)*6+1,1);V=P.reshape(-1,3)
    W=WOM.nearW(V);tor=np.zeros(len(RB));tor[RI_['chest']]=1
    for s in 'LR':   # it lies on the shoulder, it does not swing with the arm
        for k in('uarm','farm','hand','fing'):c=RI_[k+s];W[:,RI_['clav'+s]]+=W[:,c];W[:,c]=0
    W=skirtW(WOM,V,W,hang=.45);A_=adj(grid(ns,nw),len(V))
    for _ in range(12):W=.4*W+.6*(A_@W)
    y=np.repeat(np.linspace(0,1,ns),nw);loft2(name,P,Ph,W,pal,near,far,tw,th_,fl=flend(y) if flend else 0.);return P
ov=lambda n:(cKDTree(PARTS[n]['V']),PARTS[n]['V'],PARTS[n]['N'])
sY=WOM.JP[RI_['uarmR']][1];print('shoulder y',sY)
# pallu: from the right hip across the front, over the left shoulder, down the back
In=[(.15,1.16,.07),(.175,1.18,-.03),(.11,1.25,-.15),(.0,1.33,-.18),(-.055,1.42,-.12),(-.078,1.475,-.01),(-.06,1.42,.09),(-.03,1.16,.10),(-.02,.92,.15),(-.01,.66,.165)]
Ou=[(.16,.97,.08),(.185,.97,-.05),(.13,.99,-.15),(-.03,1.03,-.18),(-.15,1.17,-.13),(-.168,1.435,-.01),(-.175,1.37,.08),(-.18,1.15,.08),(-.19,.92,.125),(-.205,.66,.14)]
strip('pallu',In,Ou,ov('tee_w'),LOWER,620,130,.016,.0045,flend=lambda y:sm(.72,1,y)*.9,tw=96,th_=300)
In=[(-.07,.84,.145),(-.065,1.15,.10),(-.07,1.42,.08),(-.08,1.475,0),(-.07,1.38,-.12),(0,1.30,-.18),(.07,1.38,-.12),(.08,1.475,0),(.07,1.42,.08),(.065,1.15,.10),(.07,.84,.145)]
Ou=[(-.18,.84,.13),(-.17,1.15,.08),(-.17,1.40,.07),(-.165,1.435,0),(-.145,1.30,-.125),(0,1.18,-.19),(.145,1.30,-.125),(.165,1.435,0),(.17,1.40,.07),(.17,1.15,.08),(.18,.84,.13)]
strip('dupatta',In,Ou,ov('kameez'),ACC,560,110,.018,.005,flend=lambda y:np.maximum(sm(.22,0,y),sm(.78,1,y))*.9,tw=64,th_=300,ns=54,nw=8)
# skirt: a wrapped tube, pleats gathered at the front
TV=WOM.V[:NBV][WOM.W[:NBV][:,[RI_[k+s] for k in('uarm','farm','hand','fing') for s in 'LR']].sum(1)<.3]
def hull(y,phi):
    r=TV[np.abs(TV[:,1]-y)<.028];d=np.stack([-np.sin(phi),-np.cos(phi)],1);c=np.array([0,-.005]);return ((r[:,[0,2]]-c)@d.T).max(0)
def skirt(m,n,fine):
    phi=np.linspace(0,2*np.pi,n)+np.pi;y=np.linspace(1,0,m)**.9*(.985-.035)+.035;hy=.80;hh=hull(hy,phi);P=[]
    H=np.array([hull(max(v,hy),phi) for v in np.linspace(1.0,hy,12)])
    for v in y:
        t=np.clip((hy-v)/(hy-.035),0,1);b=np.array([np.interp(v,np.linspace(hy,1.0,12),H[::-1][:,i]) for i in range(n)]) if v>hy else hh
        e=np.sqrt((.215*np.sin(phi))**2+(.185*np.cos(phi))**2);r=b*(1-t)+np.maximum(e,.0)*t+.013+.012*sm(.985,.90,v)
        p=(phi+np.pi)%(2*np.pi)-np.pi;q=p-.10;w=np.exp(-(q/.42)**2);g=sm(.98,.62,v)
        f=w*(.004+.012*g)*np.sin(q*26)+(1-w)*(.0035+.0075*t)*np.sin(phi*8+1.3*np.sin(phi*2)+v*3)*sm(.95,.45,v)
        r=r+(f if fine else f*.55)+w*.006*g;P.append(np.stack([-np.sin(phi)*r,np.full(n,v),-.005-np.cos(phi)*r],1))
    return np.array(P)
P=skirt(15,73,0);Ph=skirt(90,433,1);V=P.reshape(-1,3);W0=np.zeros((len(V),len(RB)));W0[:,RI_['hips']]=1
loft2('skirt',P,Ph,skirtW(WOM,V,W0,hang=.95,shins=True,x0=.10),LOWER,960,220,360,200,fl=sm(.5,.05,V[:,1])*.45,wrap=True)
R=P[-1];Pb=P[-2]*.30+P[-1]*.70;o=np.c_[R[:,0],0*R[:,0],R[:,2]];o/=np.linalg.norm(o,axis=1,keepdims=True)
tube('skirthem',[Pb[:-1]+o[:-1]*.004,R[:-1]+o[:-1]*.004],skirtW(WOM,np.concatenate([Pb[:-1],R[:-1]]),W0[:144],hang=.95,shins=True,x0=.10),ACC,'sw:plain',140,48,fl=.4)
def lap(m,n,fine):
    hy=WOM.JP[RI_['thighR']][1]-.10;phi=np.linspace(0,2*np.pi,n)+np.pi;p=(phi+np.pi)%(2*np.pi)-np.pi;P=[]
    ra=np.where(np.abs(p)<np.pi/2,np.sqrt((.37*np.sin(p))**2+(.43*np.cos(p))**2)*(1-.05*np.cos(p*2)),np.sqrt((.37*np.sin(p))**2+(.17*np.cos(p))**2));top_=hull(.96,phi)+.012
    for t in np.linspace(0,1,m):
        r_=top_*(1-t)+ra*t;y=hy+.985-hy if 0 else hy+(.985-hy)*np.interp(t,[0,.18,.35,.55,.75,.92,1],[1,.70,.62,.56,.44,.16,.012]);knee=.045*np.exp(-((np.abs(p)-.95)/.38)**2)*sm(.25,.7,t)*sm(1,.8,t);y=y+knee-.05*np.exp(-(p/.45)**2)*sm(.3,.6,t)*sm(1,.85,t)*(1)
        f=(.004+.012*t)*np.sin(p*9+t*5+1.5*np.sin(p*2))*sm(.1,.5,t)+.008*np.sin(t*16+np.abs(p)*4)*sm(.2,.5,t)*np.exp(-(p/.8)**2);r_=r_+f*(1 if fine else .6);P.append(np.stack([-np.sin(phi)*r_,y+(f*.5 if fine else f*.3),-.005-np.cos(phi)*r_],1))
    return np.array(P)
P=lap(13,49,0);W0=np.zeros((13*49,len(RB)));W0[:,RI_['hips']]=1;loft2('lap',P,lap(78,289,1),W0,LOWER,820,190,200,120,wrap=True)
R=P[-1];Pb=P[-2]*.35+P[-1]*.65;tube('laphem',[Pb[:-1]+[0,.004,0],R[:-1]+[0,.003,0]],'hips',ACC,'sw:plain',96,40)
# ===================== hair =====================
def hair(name,src,b,near,far,tail=False,pick=None,tl=None):
    V,T,U,uv,W=b.proxy(src);cc=comps(T,len(V));lo_=np.array([V[cc==k,1].min() for k in range(cc.max()+1)]);m=np.ones(len(T),bool) if pick is None else pick(lo_,np.bincount(cc[T[:,0]],minlength=len(lo_)))[cc[T[:,0]]];T,U=T[m],U[m];hj=b.JP[RI_['head']];top=b.V[:NBV,1].max();c=np.array([0,top-.115,hj[2]-.02])
    w=np.zeros((len(V),len(RB)));k=sm(b.JP[RI_['neck']][1]+.02,b.JP[RI_['head']][1]+.01,V[:,1]);w[:,RI_['head']]=k;w[:,RI_['chest']]=(1-k)
    cc=comps(T,len(V));q=soup(V,T,U,uv,w);N=q[1]
    n2=q[0]-c;n2[:,1]*=np.where(q[0][:,1]<c[1],.15,1);n2/=np.linalg.norm(n2,axis=1,keepdims=True);N=N*np.sign((N*n2).sum(1,keepdims=True)+1e-9);N=N*.5+n2*.5;N/=np.linalg.norm(N,axis=1,keepdims=True)
    part('hair_'+name,q[0]+n2*.003,N,q[3],q[2],q[4],HAIR,'hair_'+(tl or name),near,far,mode='hair',fl=sm(1.5,1.1,q[0][:,1])*.5 if tail else 0.)
hair('short','hair_short01',MEN,900,190);hair('curly','hair_culturalibre_hair_05',MEN,1000,210)
hair('bun','hair_rehmanpolanski_hair_bun_brown',WOM,760,170);hair('slick','hair_ponytail01',WOM,560,120,pick=lambda l,n:(l>1.45)&(n>200),tl='pony');hair('braid','hair_braid01',WOM,520,110,1,pick=lambda l,n:l<1.45);hair('long','hair_long01',WOM,850,190,1);hair('pony','hair_ponytail01',WOM,950,200,1)
# the comb-back ends in an open ring where the ponytail sat: close it with a small knot
q_=np.linspace(0,2*np.pi,10,endpoint=False);s_=PARTS['hair_slick']['V'];z_=s_[np.abs(s_[:,0])<.03][:,2].max()
tube('hair_knot',[np.stack([a*np.cos(q_),1.690+a*1.1*np.sin(q_),np.full(10,z_-.030+d)],1) for a,d in((.034,0),(.032,.014),(.024,.024),(.010,.029))],'head',HAIR,'sw:plain',60,20,capends=True,mode='hair')
# short hair under a cap or turban: only what shows below it
p=PARTS['hair_short'];y=p['V'][p['T']].mean(1);e_=MEN.V[BM['joints']['eye.R____head']].mean(0);m=y[:,1]<e_[1]+.040;PARTS['hair_under']=dict(p,name='hair_under',T=p['T'][m],near=420,far=90)
# ===================== head wear and props =====================
for b in(MEN,WOM):
    hv=b.V[:NBV][b.W[:NBV,RI_['head']]>.9];b.top=hv[:,1].max();s=hv[hv[:,1]>b.top-.13];b.hw=np.abs(s[:,0]).max();b.hz0,b.hz1=s[:,2].min(),s[:,2].max();print(b.sex,'head top',b.top,'half width',b.hw,'z',b.hz0,b.hz1,'eyes',b.eye.round(3).tolist())
hc=np.array([0,0,(MEN.hz0+MEN.hz1)/2]);hl=(MEN.hz1-MEN.hz0)/2;top=MEN.top
def dome(name,prof,pal,tile,near,far,tilt=0.,n=28,off=0.,ridge=None,capends=True,sq=1.):
    """prof: (height below the crown, half width, half length) from the rim up"""
    th=np.linspace(0,2*np.pi,n,endpoint=False);R=[]
    for j,(dy,a,l) in enumerate(prof):
        k=1+(ridge(th,j) if ridge else 0);p=np.stack([np.sin(th)*a*k,np.full(n,-dy),hc[2]+off-np.cos(th)*l*k],1);p[:,1]+=tilt*(p[:,2]-hc[2]);R.append(p+[0,top,0])
    tube(name,R,'head',pal,tile,near,far,capends=capends)
w=MEN.hw;tr=lambda th,j:.030*np.abs(np.cos(th*1.5+j*1.15+.5))-.012+.010*np.cos(th*5-j*1.7)
dome('turban',[(.060,w*1.03,hl*1.04),(.068,w*1.13,hl*1.11),(.050,w*1.21,hl*1.18),(.026,w*1.235,hl*1.20),(.000,w*1.21,hl*1.18),(-.026,w*1.10,hl*1.08),(-.048,w*.90,hl*.88),(-.063,w*.60,hl*.58),(-.069,w*.25,hl*.24)],ACC,'sw:plain',480,130,tilt=-.24,ridge=tr,n=40)
dome('cap',[(.072,w*1.09,hl*1.09),(.060,w*1.11,hl*1.11),(.034,w*1.11,hl*1.10),(.002,w*1.00,hl*1.00),(-.022,w*.76,hl*.76),(-.034,w*.42,hl*.42),(-.037,w*.15,hl*.15)],ACC,'sw:plain',260,90,tilt=.10)
t=np.linspace(-1,1,13);a=t*1.05;ri=np.stack([np.sin(a)*w*1.10,0*a,hc[2]-np.cos(a)*hl*1.10],1);ro=np.stack([np.sin(a)*w*1.18,0*a-.012*np.cos(a*1.4)-.004,hc[2]-np.cos(a)*hl*1.10-.078*np.cos(a*1.45)**.6],1);y=top-.064
tube('capbrim',[ri+[0,y-.012,0],ro+[0,y-.012,0],ro+[0,y-.018,.002],ri+[0,y-.022,0]],'head',ACC,'sw:plain',90,24,closed=False)
hs=[(.170,w*1.16,hl*1.10),(.150,w*1.27,hl*1.20),(.105,w*1.33,hl*1.27),(.055,w*1.32,hl*1.29),(.012,w*1.20,hl*1.19),(-.018,w*.96,hl*.96),(-.036,w*.58,hl*.60),(-.042,w*.2,hl*.2)]
th=np.linspace(0,2*np.pi,36,endpoint=False);R=[]
for j,(dy,a,l) in enumerate(hs):
    f=np.clip(np.cos(th),0,1)**.7;d=dy-(max(0,dy-.052))*f;p=np.stack([np.sin(th)*a,-d,hc[2]-np.cos(th)*l],1);R.append(p+[0,top,0])
tube('helmet',R,'head',DECK,'sw:gloss',520,130,capends=False)
ph=np.linspace(-.115,.115,5)
def srow(j,back):
    dy,a_,l=hs[j];dy=dy if back else min(dy,.052);t_=ph*w*1.3/max(a_,.02);k=1 if back else -1;return np.stack([np.sin(t_)*a_*1.022,np.full(5,top-dy+.003),hc[2]+k*np.cos(t_)*l*1.022],1)
tube('helmetstripe',[srow(j,0) for j in(3,4,5,6,7)]+[srow(j,1)[:] for j in(7,6,5,4,3,2,1)],'head',WHITE,'sw:white',80,30,closed=False)
a=np.linspace(-1.25,1.25,14);ri=np.stack([np.sin(a)*w*1.30,0*a,hc[2]-np.cos(a)*hl*1.26],1);ro=np.stack([np.sin(a)*w*1.36,0*a+.004,hc[2]-np.cos(a)*hl*1.26-.05*np.cos(a*1.2)],1);y=top-.052
tube('helmetpeak',[ri+[0,y+.010,0],ro+[0,y+.004,0],ro+[0,y-.004,0],ri+[0,y-.006,0]],'head',DECK,'sw:gloss',90,30,closed=False)
def rod(name,pts,r,bn,pal,tile,near,far,n=6):
    pts=np.array(pts,float);R=[]
    for i,p in enumerate(pts):
        d=nz(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]);u=nz(np.cross(d,[.31,.2,.93]));v=np.cross(d,u);q=np.linspace(0,2*np.pi,n,endpoint=False);R.append(p+r*(np.cos(q)[:,None]*u+np.sin(q)[:,None]*v))
    tube(name,R,bn,pal,tile,near,far,capends=True)
jaw=MEN.eye[1][1]-.085
for s,x in(('L',-1),('R',1)):rod('strap'+s,[(x*w*1.10,top-.12,hc[2]+.005),(x*w*.98,jaw+.03,hc[2]-.02),(x*w*.45,jaw-.030,hc[2]-.045),(0,jaw-.040,hc[2]-.05)],.006,'head',WHITE,'sw:black',40,0,5)
def boxy(name,c,h,bn,pal,tile,near,far,p=4.,rings=5,n=20,ax=1):
    """rounded box: super-ellipse lofted along y"""
    q=np.linspace(0,2*np.pi,n,endpoint=False);f=lambda t:np.sign(t)*np.abs(t)**(2/p);R=[]
    for v in np.linspace(-1,1,rings):
        k=(1-abs(v)**p*.62)**(1/2) if rings>3 else 1;R.append(np.stack([c[0]+f(np.cos(q))*h[0]*k,np.full(n,c[1]+v*h[1]),c[2]+f(np.sin(q))*h[2]*k],1))
    tube(name,R,bn,pal,tile,near,far,capends=True)
# phone and cup sit in the right hand (bind pose: arm hanging, fingers down)
hp=MEN.JP[RI_['handR']];fp=MEN.JP[RI_['fingR']];palm=nz(MEN.V[ix['wrist.R']]*0+np.array([-1,0,0.]));print('hand',hp,fp)
def slab(name,c,ax,h,bn,pal,tile,near,far):
    ax=np.array(ax,float);S=np.array([[-1,-1],[1,-1],[1,1],[-1,1]]);R=[c+S[:,:1]*h[0]*g*ax[0]+S[:,1:]*h[1]*g*ax[1]+ax[2]*z for z,g in((-h[2],.97),(-h[2]*.6,1),(h[2]*.6,1),(h[2],.97))];tube(name,R,bn,pal,tile,near,far,capends=True)
d=nz(fp-hp);nrm_=np.array([-1.,0,0]);nrm_=nz(nrm_-d*(nrm_@d));lat=np.cross(d,nrm_);pc=fp+d*.055+nrm_*.040
slab('phone',pc,[lat,d,nrm_],(.038,.078,.0045),'handR',WHITE,'sw:black',24,0);slab('screen',pc+nrm_*.0052,[lat,d,nrm_],(.034,.072,.0006),'handR',WHITE,'sw:screen',12,0)
cc_=fp+nrm_*.045+d*.012;q=np.linspace(0,2*np.pi,12,endpoint=False);cr=lambda o,r:cc_-lat*o+r*(np.cos(q)[:,None]*d+np.sin(q)[:,None]*nrm_)
tube('cup',[cr(.045,.026),cr(-.045,.034),cr(-.045,.030),cr(-.030,.028)],'handR',WHITE,'sw:white',60,0,capends=True)
# stick, shoulder bag, bangles, glasses, cane stool, rider backpack
rod('stick',[hp+[0,-.055,-.10],hp+[0,-.055,.03],hp+[.0,-.07,.055],hp+[.0,-.13,.045],hp+[.01,-.50,.0],[hp[0]+.02,.0,hp[2]-.03]],.0115,'handR',WHITE,'sw:brown',90,40)
boxy('bag',(.245,.98,-.005),(.055,.135,.15),'hips',ACC,'sw:plain',150,50);
def strap_(b,name,P,d,near):
    P=np.array(P,float);q=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];P=np.stack([np.interp(np.linspace(0,q[-1],30),q,P[:,c]) for c in range(3)],1)
    for _ in range(4):P=b.push(P,d+.011);P[1:-1]=P[1:-1]*.4+(P[2:]+P[:-2])*.3
    P=b.push(P,d+.006);rod(name,P,.009,'chest',WHITE,'sw:black',near,46,4)
strap_(MEN,'bagstrap',[(.215,1.10,-.09),(.12,1.36,-.165),(-.09,1.60,-.085),(-.135,1.60,.0),(-.09,1.52,.12),(.10,1.30,.155),(.215,1.10,.08)],.012,170)
for s,x in(('L',-1),('R',1)):
    p=WOM.JP[RI_['hand'+s]];e=WOM.JP[RI_['farm'+s]];d=nz(p-e)
    for k in(0,1):
        c=p-d*(.022+.013*k);u=nz(np.cross(d,[0,0,1.]));v=np.cross(d,u);G=WOM.V[:NBV][(WOM.V[:NBV,0]*x>.15)&(np.abs((WOM.V[:NBV]-c)@d)<.012)];c=c+(G.mean(0)-c)-d*((G.mean(0)-c)@d);q=np.linspace(0,2*np.pi,14,endpoint=False);D=np.cos(q)[:,None]*u+np.sin(q)[:,None]*v;r=((G-c)@D.T).max(0)[:,None]
        tube('bangle%s%d'%(s,k),[c+D*(r+.001)-d*.004,c+D*(r+.006),c+D*(r+.001)+d*.004],'farm'+s,WHITE,'sw:gold',40,0)
ey=MEN.eye
for i,x in enumerate((-1,1)):
    c=ey[i]+[x*.002,-.003,-.026];q=np.linspace(0,2*np.pi,16,endpoint=False);el=lambda g,z:c+np.stack([np.cos(q)*.026*g,np.sin(q)*.021*g,z+np.abs(np.cos(q)*.026*g+x*.0)*.10],1)
    tube('rim%d'%i,[el(.90,0),el(1.03,-.0025),el(1.08,.001)],'head',WHITE,'sw:black',64,0);rod('temple%d'%i,[c+[x*.027,.006,.002],[x*(w+.003),ey[i][1]+.004,hc[2]-.03],[x*(w+.004),ey[i][1]-.002,hc[2]+.01]],.0022,'head',WHITE,'sw:black',20,0,4)
rod('bridge',[ey[0]+[.028,.002,-.027],[0,ey[0][1]+.006,ey[0][2]-.031],ey[1]+[-.028,.002,-.027]],.002,'head',WHITE,'sw:black',16,0,4)
q=np.linspace(0,2*np.pi,20,endpoint=False);ci=lambda y,r:np.stack([np.cos(q)*r,np.full(20,y),np.sin(q)*r+.03],1)
tube('stool',[ci(0,.185),ci(.03,.190),ci(.05,.172),ci(.23,.150),ci(.42,.172),ci(.445,.192)],'static',WHITE,'sw:cane',160,60);tube('stooltop',[ci(.445,.196),ci(.465,.200),ci(.485,.188),ci(.492,.12)],'static',WHITE,'sw:red',120,40,capends=True)
boxy('pack',(0,1.335,.185),(.155,.215,.085),'chest',ACC,'sw:plain',260,90,p=3.2,rings=7);boxy('packpocket',(0,1.235,.262),(.115,.085,.035),'chest',WHITE,'sw:orange',120,40,p=3.2)
tube('packstripe',[np.stack([np.linspace(-.075,.075,6),np.full(6,1.375+dy),np.full(6,.2715-.0)],1) for dy in(.012,-.012)],'chest',WHITE,'sw:white',10,10,closed=False)
for s,x in(('L',-1),('R',1)):
    pts=MEN.push(cat([(x*.09,1.50,.12),(x*.105,1.605,.03),(x*.12,1.56,-.10),(x*.135,1.38,-.16),(x*.18,1.20,-.09),(x*.15,1.16,.10)],12),.022);rod('packstrap'+s,pts,.013,'chest',WHITE,'sw:black',80,24,5)
for n in('phone','screen','cup','stick','bag','bagstrap'):
    p=PARTS[n];bn='handR' if n in('phone','screen','cup','stick') else 'hips' if n=='bag' else 'chest';V=WOM.JP[RI_[bn]]+(p['V']-MEN.JP[RI_[bn]])*[.93 if bn=='handR' else .86,.93,.93 if bn!='chest' else 1.]
    if n=='stick':V[:,1]*=1
    if n=='bagstrap':strap_(WOM,'bagstrap_w',[(.195,1.00,-.075),(.165,1.20,-.115),(.135,1.36,-.085),(.125,1.44,-.02),(.135,1.36,.075),(.165,1.20,.105),(.195,1.00,.075)],.020,150);continue
    part(n+'_w',V,p['N'],p['T'],p['uv'],p['W'],p['pal'],p['tile'],p['near'],p['far'],mode=p['mode'])
p=PARTS['tee_w'];m=p['V'][p['T']].mean(1)[:,1]>.94;part('blouse',p['V']-p['N']*(.016*sm(1.03,.965,p['V'][:,1]))[:,None],p['N'],p['T'][m],p['uv'],p['W'],TOP,'tee',520,110)
# ===================== who wears what =====================
LR=lambda n,x:[n+'L_'+x,n+'R_'+x]
FEET=lambda x:LR('foot',x)+LR('sandal',x)+LR('strap',x)
BASE=lambda x:['head_'+x,'neck_'+x,'eyes_'+x]+LR('hand',x)
ARCH=dict(
 shirt=BASE('m')+['shirt','jeans','shoes_m'],
 tee=BASE('m')+LR('arm','m')+['tee_m','jeans','shoes_m'],
 kurta=BASE('m')+LR('fore','m')+['kurta','collar','pyjama']+FEET('m'),
 teew=BASE('f')+LR('arm','f')+['tee_w','jeans_w','shoes_f'],
 salwar=BASE('f')+LR('fore','f')+['kameez','piping','salwar','dupatta','bangleL0','bangleL1','bangleR0','bangleR1']+FEET('f'),
 sari=BASE('f')+LR('arm','f')+['blouse','skirt','skirthem','pallu','bangleL0','bangleL1','bangleR0','bangleR1']+FEET('f'))
HAIRS=dict(short=['hair_short'],under=['hair_under'],curly=['hair_curly'],bun=['hair_bun'],braid=['hair_slick','hair_knot','hair_braid'],long=['hair_long'],pony=['hair_pony'])
PROPS=dict(turban=['turban'],cap=['cap','capbrim'],helmet=['helmet','helmetstripe','helmetpeak','strapL','strapR'],phone=['phone','screen'],cup=['cup'],stick=['stick'],bag=['bag','bagstrap'],phone_w=['phone_w','screen_w'],cup_w=['cup_w'],stick_w=['stick_w'],bag_w=['bag_w','bagstrap_w'],glasses=['rim0','rim1','temple0','temple1','bridge'],stool=['stool','stooltop'],pack=['pack','packpocket','packstripe','packstrapL','packstrapR'])
for p in PARTS.values():
    if p['W'].shape[1]==len(RB):p['W']=np.c_[p['W'],np.zeros(len(p['W']))]
# ===================== atlas (all colours are grey multipliers, stored /2) =====================
AWD=1024;rgb=lambda f:np.asarray(Image.open(TX+f).convert('RGBA')).astype(float)/255
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,None)**(1/2.4)-.055)
rs=lambda a,w,h:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('u1')).resize((w,h),Image.LANCZOS)).astype(float)/255
def crop(a,b0,b1):
    H,W=a.shape[:2];return a[max(0,int(b0[1]*H)):int(np.ceil(b1[1]*H)),max(0,int(b0[0]*W)):int(np.ceil(b1[0]*W))]
flatN=lambda w,h:np.tile(np.array([0,0,1.]),(h,w,1))
def tile(name,w,h,col,n=None,a=None):TILES[name]=dict(w=w,h=h,c=np.clip(col,0,1),n=flatN(w,h) if n is None else n,a=np.ones((h,w)) if a is None else a)
noise=lambda w,h,s,seed:(lambda r:r/r.std())(blur(np.random.RandomState(seed).randn(h,w),s))
# --- skin ---
def skinmix(sex,age,k=.55):
    f=lambda r:lin(rgb(f'skin_{age}_{r}_{sex}_bare.jpg')[...,:3]);return f('asian')*k+f('african')*(1-k)
SKN={('m','young'):skinmix('male','young'),('f','young'):skinmix('female','young'),('m','old'):skinmix('male','old'),('f','middleage'):skinmix('female','middleage')}
b0,b1=SKT['face'];FW,FH=200,343
def refc(a):
    c=crop(a,b0,b1);return np.median(c.reshape(-1,3),0)
def facetile(b,age,beard=0,must=0,stub=0,grey=0,bindi=0,line=0,seed=1):
    a=SKN[(b.sex,age)];c=rs(crop(a,b0,b1)/refc(a)/2.4,FW*2,FH*2)*2.4;w,h=FW*2,FH*2
    u=(BUV-b0)/(b1-b0);P,cv=rast(u,BU[fh],b.V[:NBV][BT[fh]],w,h);X,Y,Z=P[...,0],P[...,1],P[...,2];e=b.eye[1];k=(b.eye[1][0]-b.eye[0][0])/.066
    ax=np.abs(X)/k;y=(Y-e[1])/k;z=(Z-e[2])/k;n1=noise(w,h,1.0,seed);n2=noise(w,h,5,seed+1);front=sm(.075,.055,ax)*(z<.05)
    D=np.minimum(*[np.linalg.norm(P-b.eye[i],axis=-1) for i in(0,1)])-b.eyeR      # lid edge
    lash=sm(.0013,.0004,np.abs(D))*(z<.03)*(ax>.012)*np.where(y>.001,.80,.25)*sm(.0125,.0085,np.abs(y))
    by=.0190+.0060*np.sin(np.clip((ax-.010)/.050,0,1)*2.2);bw=(.0046 if b.sex=='m' else .0031)*(1-.45*sm(.03,.056,ax))
    brow=np.exp(-((y-by)/bw)**2)*sm(.010,.017,ax)*sm(.060,.050,ax)*(z<.02)*(.80+.10*n1)
    # mouth: centre from the geometry (deepest line between the lips, about .062 below the eyes)
    my=-.0625 if b.sex=='m' else -.060;lip=np.hypot(ax/.0255,(y-my)/.0095);lipm=sm(1.15,.75,lip)*(z<.0)*cv
    top=np.interp(z,[-.04,-.02,.02,.06,.09],[-.040,-.044,-.050,-.030,.0]);bot=np.interp(z,[-.04,0,.05,.09],[-.112,-.112,-.098,-.085])
    be=sm(-.008,.006,top-y+n1*.0014+n2*.001)*sm(-.014,.008,y-bot+n2*.002)*sm(1.0,1.3,lip)*sm(.10,.085,z);mu=np.exp(-((y-(my+.0165-.10*ax*ax/.03))/.0052)**2)*sm(.034,.026,ax)*(z<.0)*sm(.0,.004,ax)
    ink=np.array([.055,.045,.040]) if not grey else np.array([.62,.60,.58]);hairm=np.clip(np.maximum(be*beard,mu*must)*(.84+.10*n1),0,1);sh=np.clip(np.maximum(be,mu)*stub,0,1)*(1+.12*n1)
    # calm the photo: keep large shapes, drop pores
    f=np.stack([blur(c[...,i],1.4) for i in range(3)],-1);f=f*(1-line*.5*np.clip(blur(f.mean(-1),6)-f.mean(-1),0,.3)[...,None]*2)
    f=np.clip(f,.45,1.5);f=f*(1-.07*sm(.010,.0,np.abs(D-.004))*(z<.03)*(ax>.012))[...,None]
    f=f*(1-lipm[...,None]*(1-np.array([.86,.62,.62] if b.sex=='m' else [.88,.50,.54])))
    f=f*(1-sh[...,None]*np.array([.42,.36,.30]));f=f*(1-hairm[...,None])+ink*1.3*hairm[...,None];f=f*(1-brow[...,None])+np.array([.10,.08,.07])*brow[...,None];f=f*(1-lash[...,None]*.92)
    if bindi:
        r=np.hypot(X/k,(y-.0275)/1.0);m=sm(.0062,.0046,r)*(z<0);f=f*(1-m[...,None])+np.array([1.25,.06,.12])*m[...,None]
    f=fill(f,cv,10);f[~(blur(cv.astype(float),4)>.02)]=1.;return rs(f/2,FW,FH)
tile('face0',FW,FH,facetile(MEN,'young',stub=.45));tile('face1',FW,FH,facetile(MEN,'young',beard=.93,must=.95,seed=4));tile('face2',FW,FH,facetile(MEN,'old',must=.9,grey=1,stub=.15,line=1,seed=7))
tile('face3',FW,FH,facetile(WOM,'young',bindi=1,seed=9));tile('face4',FW,FH,facetile(WOM,'young',seed=9))
a=SKN[('m','young')];rf=refc(a)
def sktile(n,w,h):
    q=rs(np.clip(crop(a,*SKT[n])/rf/2,0,1),w,h);m=q.mean((0,1));tile(n,w,h,np.clip((q-m)*.8+np.array([.47,.45,.44]),.2,.7))
sktile('neck',120,40)
for s in 'LR':sktile('hand'+s,110,92);sktile('arm'+s,60,40);sktile('foot'+s,56,56)
e=lin(rgb('eyes_darkbrown.png')[...,:3]);tile('eye',56,56,np.clip(rs(e,56,56)*.42,0,.40))
# --- cloth ---
def cloth(name,k,seed,extra=None,weave=.012):
    t=TILES[name];w,h,n=t['w'],t['h'],t['n'];c=.5*foldshade(n,k)*(1+weave*noise(w,h,.7,seed)+.012*noise(w,h,9,seed+1));c=c[...,None]*np.ones(3)
    if extra is not None:c=extra(c,w,h)
    t['c']=np.clip(c,0,1);t['a']=np.ones((h,w))
def placket(c,w,h):
    g=KU;x0=g['P2'][:,0].min()-.008;y0=-g['P2'][:,1].max()-.008;W=-2*x0;H=-g['P2'][:,1].min()-y0+.008;u,v=np.meshgrid((np.arange(w)+.5)/w*2,(np.arange(h)+.5)/h);x=u*W+x0;y=v*H+y0;f=(u<1)&(y>.09)&(y<.36)
    ln=np.exp(-((np.abs(x)-.017)/.0025)**2)*f;c=c*(1-.28*ln[...,None])
    for q in(.125,.19,.255,.32):c=c*(1-.55*(sm(.0085,.006,np.hypot(x,y-q))*(u<1))[...,None])
    hem=np.exp(-((y-(g['P2'][:,1].min()*-1-.045))/.003)**2);return c*(1-.14*hem[...,None])
cloth('kurta',1.7,11,placket);cloth('kameez',1.7,13);cloth('pallu',1.5,15);cloth('dupatta',1.5,17);cloth('skirt',1.5,19);cloth('lap',1.5,20)
def pal_border(n,w0):
    t=TILES[n];w,h=t['w'],t['h'];x=(np.arange(w)+.5)/w;m=np.maximum(sm(w0,w0*.7,x),sm(1-w0,1-w0*.7,x))[None,:,None]*np.ones((h,1,1));t['c']=t['c']*(1+.32*m)
pal_border('pallu',.10);pal_border('dupatta',.10)
def mhtile(name,src,w,h,cr,seed):
    n=rgb(src+'_normal.jpg')[...,:3]*2-1;g=lin(rgb(src+'_dye.jpg')[...,:3]).mean(-1);H=g.shape[0];S_=n.shape[0]
    blk=(np.abs(n+1).sum(-1)<.35);n[blk]=[0,0,1];n=n*[1,-1,1];n=(rs((crop(n,*cr)+1)/2,w,h))*2-1;n/=np.linalg.norm(n,axis=-1,keepdims=True);TILES[name]=dict(w=w,h=h,n=n);return rs(crop(np.repeat(g[...,None],3,2),*cr),w,h)[...,0]
g=mhtile('suit','outfit_male_casualsuit03',296,296,((0,0),(1,1)),1)
def suit(c,w,h):   # jeans keep a trace of their wash, the shirt loses its stripes
    v,u=np.mgrid[0:h,0:w];v=v/h;u=u/w;j=((v<.59)&(u>.06)&(u<.83)&~((u>.78)&(v>.2)))[...,None];q=blur(g,1.5);return c*np.where(j,(.80+.28*np.clip(q,0,1))[...,None],1)
cloth('suit',2.0,21,suit);mhtile('tee','outfit_male_casualsuit06',250,105,TC,1);cloth('tee',2.0,23)
s_=lin(rgb('outfit_shoes04.jpg')[...,:3]).mean(-1);s_=s_/np.median(s_[s_>.004]);q=rs(np.repeat(np.clip(s_/4,0,1)[...,None],3,2),120,120)*4;tile('shoe',120,120,np.clip(.42*np.clip(q,.35,1.7)**.35,0,.62))
# --- hair ---
for n,f in(('short','hair_short01'),('curly','hair_culturalibre_hair_05'),('bun','hair_rehmanpolanski_hair_bun_brown'),('braid','hair_braid01'),('long','hair_long01'),('pony','hair_ponytail01')):
    p=f+('.jpg' if n=='curly' else '.png');im=rgb(p);al=im[...,3];l=im[...,:3].mean(-1);sz=152
    if n=='braid' or n=='curly':al=np.ones_like(l)
    mu=l[al>.6].mean() if (al>.6).any() else l.mean();c=np.clip(.42*(np.clip(l/mu,.35,1.35 if n=='pony' else 2.4)**1.25),.1,1.);c=fill(c[...,None],al>.3,20)[...,0]
    sz=24 if n=='curly' else sz;c=rs(np.repeat(c[...,None],3,2),sz,sz);tile('hair_'+n,sz,sz,c,a=rs(np.repeat(al[...,None],3,2),sz,sz)[...,0]**.8)
# --- swatches (true colours) ---
for n,c in dict(plain=(.5,.5,.5),gloss=(.5,.5,.5),white=(.46,.45,.43),black=(.012,.013,.015),brown=(.11,.055,.025),gold=(.42,.25,.06),red=(.32,.05,.035),orange=(.45,.10,.012),screen=(.62,.78,.88)).items():tile('sw:'+n,8,8,np.tile(np.array(c,float),(8,8,1)))
u,v=np.meshgrid(np.arange(64),np.arange(32));tile('sw:cane',64,32,np.array([.34,.21,.09])*(.72+.28*np.abs(np.sin(u*np.pi/8+v*np.pi/8))*np.abs(np.sin(u*np.pi/8-v*np.pi/8)))[...,None])
# --- packing: first free place on a 4 px grid ---
ca=np.full((AWD,AWD,3),.5);al=np.ones((AWD,AWD));no=flatN(AWD,AWD);GQ=AWD//4;oc=np.zeros((GQ+1,GQ+1),int);used=np.zeros((GQ,GQ),bool)
for n in ['face%d'%i for i in range(5)]+sorted([k for k in TILES if not k.startswith('face')],key=lambda k:-TILES[k]['h']):
    t=TILES[n];gw,gh=-(-(t['w']+4)//4),-(-(t['h']+4)//4);I=np.pad(used.cumsum(0).cumsum(1),((1,0),(1,0)));free=(I[gh:,gw:]-I[:-gh,gw:]-I[gh:,:-gw]+I[:-gh,:-gw])==0;q=np.argwhere(free)
    if not len(q):raise SystemExit('atlas full at '+n)
    gy,gx=q[0];used[gy:gy+gh,gx:gx+gw]=True;x,y=t['x'],t['y']=int(gx*4+2),int(gy*4+2)
    q=(slice(y-2,y+t['h']+2),slice(x-2,x+t['w']+2));ca[q]=np.pad(t['c'],((2,2),(2,2),(0,0)),'edge');al[q]=np.pad(t['a'],2,'edge');no[q]=np.pad(t['n'],((2,2),(2,2),(0,0)),'edge')
print('atlas filled',used.mean().round(2))
im=np.dstack([srgb(ca),al]);Image.fromarray((np.clip(im,0,1)*255).round().astype('u1')).save(OUT+'/img/crowd_atlas.webp',quality=78,alpha_quality=70,method=6)
n_=no*[1,-1,1];n_[...,:2]*=1.25;n_/=np.linalg.norm(n_,axis=-1,keepdims=True);Image.fromarray(((n_*.5+.5)*255).round().astype('u1')).save(OUT+'/img/crowd_normal.webp',quality=88,method=6)
for f in('crowd_atlas','crowd_normal'):print(f,os.path.getsize(OUT+'/img/%s.webp'%f)//1024,'KB')
for p in PARTS.values():
    t=TILES['face3' if p['name']=='head_f' else 'face0' if p['name']=='head_m' else p['tile']];p['uv']=(np.clip(p['uv'],0,1)*[t['w']-1,t['h']-1]+.5+[t['x'],t['y']])/AWD
# ===================== ambient occlusion per outfit =====================
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
D=np.random.RandomState(0).randn(72,3);D/=np.linalg.norm(D,axis=1,keepdims=True)
def ao(RI,V,N,far=.5):
    acc=np.zeros(len(V));ws=np.zeros(len(V));O=V+N*.005
    for d in D:
        c=N@d;m=np.where(c>.05)[0];loc,ri,_=RI.intersects_location(O[m]+d*.003,np.tile(d,(len(m),1)),multiple_hits=False);vis=np.ones(len(m));L=np.linalg.norm(loc-O[m][ri],axis=1);vis[ri]=np.clip(L/far,0,1)**.7;w=c[m]*(.72+.28*d[1]);acc[m]+=vis*w;ws[m]+=w
    return acc/(ws+1e-9)
for a_,h_ in(('shirt','short'),('kurta','curly'),('tee','short'),('sari','bun'),('salwar','braid'),('teew','pony'),('salwar','long')):
    L=[PARTS[n] for n in ARCH[a_]+HAIRS[h_]];o=0;Ts=[]
    for p in L:Ts.append(p['T']+o);o+=len(p['V'])
    RI=RayMeshIntersector(trimesh.Trimesh(np.concatenate([p['V'] for p in L]),np.concatenate(Ts),process=False))
    for p in L:
        if 'ao' not in p:p['ao']=ao(RI,p['V'],p['N'])*(1 if p['mode']=='body' else .75)+(0 if p['mode']=='body' else .25)
for p in PARTS.values():
    if 'ao' not in p:
        RI=RayMeshIntersector(trimesh.Trimesh(p['V'],p['T'],process=False));p['ao']=.35+.65*ao(RI,p['V'],p['N'])
# ===================== decimation: the far level indexes the same vertices =====================
q=[dict(name=p['name'],V=p['V'].round(6).ravel().tolist(),T=p['T'].ravel().tolist(),A=np.c_[p['N']*(.5 if p['mode']=='body' else .1),p['uv']*4,p['ao']*.25].round(5).ravel().tolist(),near=min(p['near'],len(p['T'])),far=p['far']) for p in PARTS.values()]
json.dump(q,open(WK+'dec.json','w'))
open(WK+'simp.mjs','w').write("""import fs from 'fs';const [,,mod,w]=process.argv;const {MeshoptSimplifier:M}=await import(mod);await M.ready;const o={};
for(const p of JSON.parse(fs.readFileSync(w+'dec.json'))){const V=new Float32Array(p.V),A=new Float32Array(p.A);let I=new Uint32Array(p.T);
if(p.near*3<I.length)I=M.simplifyWithAttributes(I,V,3,A,6,[.5,.5,.5,1,1,.4],null,p.near*3,1,[])[0];let F=new Uint32Array(0);
if(p.far){F=p.far*3<I.length?M.simplifyWithAttributes(I,V,3,A,6,[.2,.2,.2,.25,.25,.1],null,p.far*3,1,['Permissive'])[0]:I;if(F.length>p.far*3*1.25)F=M.simplifySloppy(I,V,3,null,p.far*3,1)[0]}
o[p.name]=[[...I],[...F]];console.log(p.name,p.T.length/3,I.length/3,F.length/3)}fs.writeFileSync(w+'dec_out.json',JSON.stringify(o));""")
r=subprocess.run(['node',WK+'simp.mjs',NM_DIR+'/node_modules/meshoptimizer/meshopt_simplifier.js',WK],capture_output=True,text=True);print(r.stdout.replace('\n','; '),r.stderr[-600:])
rj=json.load(open(WK+'dec_out.json'));V_=[];meta={};o=0;IX=[];io=0
for p in PARTS.values():
    N_,F_=(np.array(t,int).reshape(-1,3) for t in rj[p['name']]);u,inv=np.unique(N_,return_inverse=True);N_=inv.reshape(-1,3);rm=-np.ones(len(p['V']),int);rm[u]=np.arange(len(u));F_=rm[F_]
    # cache-friendly vertex order = order of first use
    f=N_.ravel();_,fi=np.unique(f,return_index=True);od=np.argsort(fi);rk=np.empty(len(od),int);rk[od]=np.arange(len(od));u=u[od];N_=rk[N_];F_=rk[F_] if len(F_) else F_
    w=p['W'][u];si=np.argsort(-w,1)[:,:4];sv=np.take_along_axis(w,si,1);sv/=sv.sum(1,keepdims=True);wq=np.round(sv*63).astype(int);wq[:,0]+=63-wq.sum(1);si[wq==0]=0
    V_.append(dict(P=p['V'][u],N=p['N'][u],uv=p['uv'][u],si=si,wq=wq,ao=np.clip(.08+1.06*p['ao'][u],0,1)**.9,pal=p['pal'][u],fl=p['fl'][u],face=p['face'][u]))
    meta[p['name']]=[o,len(u),io,len(N_)*3,len(F_)*3];IX+=[N_.ravel(),F_.ravel()];io+=len(N_)*3+len(F_)*3;o+=len(u)
cat_=lambda k:np.concatenate([v[k] for v in V_]);NVt=o;blob=b''
def put(a):   # structure of arrays, zigzag deltas, 7 bits per byte: small and gzip friendly
    global blob;a=np.asarray(a).astype(int);a=a.reshape(len(a),-1);z=np.concatenate([np.diff(c,prepend=0) for c in a.T]);z=np.where(z>=0,z*2,-z*2-1);o=bytearray()
    for v in z.tolist():
        while v>127:o.append(v&127|128);v>>=7
        o.append(v)
    blob+=bytes(o)
P=cat_('P');lo=np.array([-.7,-.1,-.7]);sc=2.1;put(np.round((P-lo)/sc*8191));put(np.round(cat_('N')*100));put(np.round(cat_('uv')*4095));put(cat_('si'));put(cat_('wq'))
put(np.stack([np.round(cat_('ao')*100),cat_('pal'),np.round(cat_('fl')*100),cat_('face')],1));put(np.concatenate(IX))
print('verts',NVt,'indices',io,'blob',len(blob)//1024,'KB, gz',len(gzip.compress(base64.b64encode(blob),9))//1024,'KB')
for a_ in ARCH:print(a_,'near',sum(meta[n][3] for n in ARCH[a_])//3,'far',sum(meta[n][4] for n in ARCH[a_])//3)
FT=[[round((TILES['face%d'%i][k]-TILES['face%d'%(0 if i<3 else 3)][k])/AWD,6) for k in 'xy'] for i in range(5)]
data=dict(bones=RB+['static'],n=NVt,ni=io,parts=meta,arch=ARCH,props=PROPS,hairs=HAIRS,face=FT,jp={b.sex:np.r_[b.JP,[[0,0,0]]].round(4).ravel().tolist() for b in(MEN,WOM)},sole=dict(shoe_m=round(-MEN.shoeY,4),shoe_f=round(-WOM.shoeY,4),sandal_m=round(.022-MEN.floor,4),sandal_f=round(.022-WOM.floor,4)),b64=base64.b64encode(blob).decode())
json.dump(data,open(WK+'crowd.json','w'),separators=(',',':'))
J_=OUT+'/crowd.js';src=open(J_).read().split('\n');k=[i for i,l in enumerate(src) if l.startswith('var D=')][0];src[k]='var D='+json.dumps(data,separators=(',',':'))+';';open(J_,'w').write('\n'.join(src))
print('crowd.js',os.path.getsize(J_)//1024,'KB, gz',len(gzip.compress(open(J_,'rb').read(),9))//1024,'KB')
