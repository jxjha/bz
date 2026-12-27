#!/usr/bin/env python3
"""Tileable river ripple normals (own work): spectrum-shaped noise -> normal map."""
import numpy as np, pathlib
from PIL import Image
N=512; r=np.random.default_rng(7)
fx=np.fft.fftfreq(N)*N; X,Y=np.meshgrid(fx,fx); k=np.hypot(X,Y); k[0,0]=1
d=np.maximum(np.abs(X*.86+Y*.5)/k,.12)            # wind-aligned crests
amp=np.exp(-(8/k)**2)*k**-2.1*np.exp(-(k/120)**2)*d**1.5; amp[0,0]=0
h=np.fft.ifft2(np.fft.fft2(r.normal(size=(N,N)))*amp).real; h/=h.std()
gx=(np.roll(h,-1,1)-np.roll(h,1,1)); gy=(np.roll(h,-1,0)-np.roll(h,1,0))
s=np.stack([gx,gy],-1); s/=s.std()*3.2; s=np.clip(s,-1,1)
im=np.dstack([s[...,0]*.5+.5,s[...,1]*.5+.5,(h/6+.5).clip(0,1)])
Image.fromarray((im*255).astype(np.uint8)).save(pathlib.Path(__file__).resolve().parent.parent/'demo/look/img/water_n.webp',quality=90)
